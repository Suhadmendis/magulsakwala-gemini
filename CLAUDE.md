# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — boots all four dev processes at once (PHP backend, render server, ML server, Vite) via `scripts/dev-all.sh`; logs go to `.dev-logs/*.log`, opens the browser once Vite is ready, Ctrl-C tears everything down together
- `npm run dev` — start Vite dev server
- `npm run build` — production build
- `npm run preview` — preview production build
- `npm run render-server` — start the local Node render server (thumbnail/video generation, see below)
- `npm run ml-server` — start the Flask ML server (`machine-learning/server.py`, default `http://localhost:8788`) backing the ML Insights / Comment Intelligence panels; uses `machine-learning/venv`, needs its own `machine-learning/.env` (DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASS) and a reachable local MySQL
- `npm run thumbnail` / `npm run video` — one-off CLI invocations of the same generators, bypassing the UI
- `npm run php-server` — start the PHP backend (`php -S localhost:8000 -t server`) with `server/php.ini` applied (raises `upload_max_filesize`/`post_max_size` to 100M — the PHP default of 2M rejects longer TTS WAV uploads in `save_audio.php` with a 400)

No test suite or linter configured.

**When user say "run project" / "run it" / "start the app"** (or similar, no process named): run `npm start` in background — boots all four (PHP, render server, ML server, Vite). Don't run just `npm run dev` alone. If user name specific process ("run the render server"), start only that one instead.

## Setup

Requires in `.env` (see `.env.example`):
- `VITE_GOOGLE_API_KEY` — Google Gemini API key. Loaded via Vite's `import.meta.env`, exposed client-side (no backend/proxy).
- `VITE_SCRIPTS_API_URL` — base URL of the PHP backend, started via `npm run php-server` (or `php -S localhost:8000 -t server`).
- `VITE_RENDER_SERVER_URL` — base URL of the Node render server (`npm run render-server`, default `http://localhost:8787`).

Full local dev requires four processes running: `npm run dev` (Vite), the PHP backend, `npm run render-server`, and `npm run ml-server`. `npm start` runs all four together.

## Architecture

Client-side React app, a PHP/MySQL backend in `server/`, and a small Node "render server" (`render-server.js`) for operations PHP can't do (headless Chrome, ffmpeg). Text-to-speech via Gemini's `gemini-2.5-flash-preview-tts` model, using `@google/genai`. Routing via `react-router-dom`.

### Server backend (`server/`)

- `server/db.php` — `db_connect()` opens a PDO MySQL connection using creds from `server/config.php` (gitignored, real creds — copy from `server/config.example.php`). Also has `ensure_*_table()` functions that create tables if missing.
- Tables: `yt_videos` (columns include `id`, `reference`, `title`, `description`, `script`, `thumbnail`, `audio_file_name`, `video_file_name`, `status`, `posted`), `yt_persons`, `yt_voice_settings`, `video_jobs`.
- Generated-file filename convention: `<reference>__<kind>` (e.g. `REF-1001__thumbnail.png`, `REF-1001__audio.wav`, `REF-1001__video.mp4`).
- Endpoints: `server/videos.php`, `server/persons.php`, `server/scripts.php`, `server/save_audio.php` (multipart upload + DB update), `server/save_thumbnail.php` / `server/save_video.php` (JSON `{reference, filename}` — file is already on disk, written there by the render server; endpoint verifies it exists and updates the DB row), `server/delete_assets.php` (JSON `{reference}` — deletes any existing thumbnail/audio/video files for that reference and resets `status`/`thumbnail`/`audio_file_name`/`video_file_name`/`posted`/`posted_at`; called by `FetchScriptsCard` right before "Proceed" hands the video off, so a re-run starts clean).
- `yt_videos.status` moves through checkpoints as the pipeline progresses: `draft` → `audio_generated` (`save_audio.php`) → `thumbnail_generated` (`save_thumbnail.php`) → `video_generated` (`save_video.php`) → `posted` (`scripts/youtube-upload/mark_posted.php`, after a successful YouTube upload).
- DB is remote/live (not local) — treat writes as production, confirm before running ad-hoc UPDATE/INSERT against it.

### Render server (`render-server.js`)

Plain Node `http` server (no framework) run locally via `npm run render-server`. Wraps `generateThumbnail()` and `generateVideo()` (Puppeteer + ffmpeg — can't run on the PHP host) behind HTTP so the browser UI can trigger them:
- `POST /generate-thumbnail` `{reference, title, subtitle, sign, background}` — renders `src/features/create-thumbnail/ThumbnailPage.jsx` via Puppeteer (requires `npm run dev` running, since it screenshots the live Vite page), saves the PNG, registers it via `save_thumbnail.php`.
- `POST /generate-video` `{reference}` — combines that reference's saved thumbnail PNG and audio WAV via ffmpeg into an MP4, registers it via `save_video.php`. 409s if audio/thumbnail aren't generated yet.
- `POST /upload-youtube` `{reference, privacy}` — 409s if the video isn't rendered yet; spawns `scripts/youtube-upload/upload_youtube.py` (via the Python venv at `_ref/sinhala-vits/.venv`, since that's where `google-api-python-client`/`google-auth-oauthlib` are installed) with the already-cached `token.pickle` OAuth token, parses the video ID out of its stdout, and returns it. The Python script itself updates `yt_videos.status` to `posted` on success (see `scripts/youtube-upload/mark_posted.php`) — the render server doesn't touch the DB directly for this one.
- `GET /thumbnail-file/:filename`, `GET /video-file/:filename` — stream a generated file back for `<img>`/`<video>` preview in the UI.

Requires `ffmpeg` on `PATH` for video generation, and a valid (non-expired) `scripts/youtube-upload/token.pickle` for YouTube upload — if it's expired and needs re-consent, `upload_youtube.py` opens a local-server OAuth flow that expects a browser, which won't work headless from the render server; refresh it by running the script manually first.

### Folder structure (scaling convention)

```
src/
  app/            # router shell only — App.jsx defines <Routes>, no business logic
  screens/        # one folder per routed page, PascalCase, suffixed "Screen"
    <ScreenName>Screen/
      <ScreenName>Screen.jsx
  features/       # self-contained capabilities, kebab-case, may be used by multiple screens
    <feature-name>/
      ...
  main.jsx        # entry point, mounts <App />
```

Rules:
- **New screen (new route/page)** → add a folder under `src/screens/<Name>Screen/`, register it as a `<Route>` in `src/app/App.jsx`. A screen composes features and owns page-level layout/state; it should not contain API calls or reusable business logic directly.
- **New feature (capability)** → add a folder under `src/features/<feature-name>/`. A feature owns its own components, data/API logic, and constants, and exports what screens need (e.g. a component + a function). Features should not import from `screens/`.
- Shared code used by 3+ features (not yet needed) would go in `src/shared/` — don't create it speculatively; wait until real duplication shows up.
- Keep API/network calls inside the feature that owns them (e.g. Gemini calls live in `features/tts-generation`, not in screens or components).

### Current features

- `features/fetch-scripts/` — `FetchScriptsCard.jsx` lists `yt_videos` rows; "Proceed" hands the selected video to the other feature panels via `HomeScreen`'s `proceedVideo` state.
- `features/generate-audio/` — `ttsClient.js` (Gemini API call + prompt building), `pcmToWav.js` (raw PCM → WAV Blob, since `<audio>` can't play raw PCM), `audioClient.js` (uploads the generated WAV to `save_audio.php`), `GenerateAudioPanel.jsx`.
- `features/voice-settings/` — `SpeakerSettings.jsx` (modal for voice/style/pace/accent selection), `voices.js` (static list of Gemini's 30 prebuilt voices + style/pace/accent option lists).
- `features/create-thumbnail/` — `ThumbnailCanvas.jsx` (the visual design, reused for both live preview and the Puppeteer screenshot target), `ThumbnailPage.jsx` (route `/thumbnail`, reads title/subtitle/sign/background from query params — this is what Puppeteer screenshots), `generateThumbnail.js` (Puppeteer screenshot → PNG), `thumbnailClient.js` (calls the render server), `CreateThumbnailCard.jsx`.
- `features/create-video/` — `generateVideo.js` (ffmpeg: still image + audio → MP4), `videoClient.js` (calls the render server), `CreateVideoCard.jsx`.
- `features/upload-youtube/` — `youtubeClient.js` only (calls the render server's `/upload-youtube`). No UI component: `HomeScreen` calls it directly once the video step finishes, as an internal pipeline step rather than a dashboard tile. The actual YouTube API/OAuth work lives outside `src/` in `scripts/youtube-upload/` (see below).

### YouTube upload (`scripts/youtube-upload/`)

Standalone Python, not part of the npm/vite build. `upload_youtube.py` mirrors the OAuth/upload flow from `_ref/sinhala-vits/youtube_uploader.py` (`google-auth-oauthlib` + `googleapiclient`, resumable `MediaFileUpload`), but resolves title/description/video path from this project's own `yt_videos` table via two small CLI-only PHP helpers (`get_video.php`, `mark_posted.php` — not web endpoints, `server/` doesn't serve this directory). Credentials (`client_secret.json`, `token.pickle`) are gitignored and copied from the `_ref` project's existing OAuth grant. Can be run by hand:
```
./_ref/sinhala-vits/.venv/bin/python3 scripts/youtube-upload/upload_youtube.py REF-1004 --privacy private
```
or triggered from the UI via the render server's `/upload-youtube` (see above), which shells out to the same script.

### Current screens

- `screens/HomeScreen/` — mounted at `/`. Dashboard of the four feature cards (fetch scripts → generate audio → create thumbnail → create video); once video generation finishes, `HomeScreen` calls `uploadToYoutube` directly (no dashboard tile for it) as the pipeline's final step. `PipelineStatus.jsx` is an animated step indicator in the top bar tracking audio/thumbnail/video/upload completion for the currently proceeded video.
- `screens/TtsGeneratorScreen/` — mounted at `/generate-audio`, a standalone version of the audio panel without the dashboard/pipeline.
- `screens/NewVideoScreen/` — mounted at `/new-video`, reached via the top bar's "Post" button.

### Notes on the TTS prompt

Voice/style/pace/accent aren't separate API parameters — only `voice` maps to a real config field (`voiceConfig.prebuiltVoiceConfig.voiceName`). Style/pace/accent/audio-profile get folded into the text prompt itself (see `buildPrompt` in `ttsClient.js`), since the model takes style direction from natural language rather than structured fields.
