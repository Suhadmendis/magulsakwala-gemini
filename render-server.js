import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFile } from 'node:child_process';
import { generateThumbnail } from './src/features/create-thumbnail/generateThumbnail.js';
import { generateVideo } from './src/features/create-video/generateVideo.js';
import { renderCaption } from './src/features/create-video/renderCaption.js';
import { getDuration, overlayCaptions } from './src/features/create-video/overlayCaptions.js';
import { computeSlideDurations, SHORT_MAX_DURATION_SECONDS } from './src/shared/slideDuration.js';

const DEFAULT_CUSTOM_BACKGROUND = 'alexander1848-night-sky-9059825_1920.jpg';

const SCRIPT_SECTIONS = ['hook', 'intro', 'script', 'ending', 'comment_cta'];

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.RENDER_SERVER_PORT || 8787;
const PHP_API_URL = process.env.SCRIPTS_API_URL || 'http://localhost:8000';

const THUMBNAIL_DIR = path.join(__dirname, 'src/features/create-thumbnail/output');
const AUDIO_DIR = path.join(__dirname, 'src/features/generate-audio/output');
const VIDEO_DIR = path.join(__dirname, 'src/features/create-video/output');
const DAILY_AUDIO_DIR = path.join(__dirname, 'daily-uploads-audio');
const SHORT_IMAGES_DIR = path.join(__dirname, 'short_images');

const AUDIO_EXTENSIONS = new Set(['.wav', '.mp3', '.m4a', '.aac', '.ogg']);
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function pickRandomAudioFile() {
  const files = fs
    .readdirSync(DAILY_AUDIO_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && AUDIO_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name);

  if (files.length === 0) return null;
  return path.join(DAILY_AUDIO_DIR, files[Math.floor(Math.random() * files.length)]);
}

function listImageFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name);
}

// Prefers the business-category subfolder (e.g. short_images/marriage); falls
// back to the flat short_images/ root if that category has no images yet.
function pickRandomImageFilename(category) {
  if (category) {
    const categoryDir = path.join(SHORT_IMAGES_DIR, path.basename(category));
    const categoryFiles = listImageFiles(categoryDir);
    if (categoryFiles.length > 0) {
      return `${path.basename(category)}/${categoryFiles[Math.floor(Math.random() * categoryFiles.length)]}`;
    }
  }

  const files = listImageFiles(SHORT_IMAGES_DIR);
  if (files.length === 0) return null;
  return files[Math.floor(Math.random() * files.length)];
}

const BLACK_BACKGROUND_PATH = path.join(SHORT_IMAGES_DIR, '__black-background.png');

function ensureBlackBackgroundImage() {
  if (fs.existsSync(BLACK_BACKGROUND_PATH)) return BLACK_BACKGROUND_PATH;
  fs.mkdirSync(SHORT_IMAGES_DIR, { recursive: true });
  return new Promise((resolve, reject) => {
    execFile(
      'ffmpeg',
      ['-y', '-f', 'lavfi', '-i', `color=c=black:s=${SHORT_WIDTH}x${SHORT_HEIGHT}`, '-frames:v', '1', BLACK_BACKGROUND_PATH],
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(`ffmpeg failed to render black background: ${stderr ? stderr.slice(-2000) : error.message}`));
          return;
        }
        resolve(BLACK_BACKGROUND_PATH);
      }
    );
  });
}

const PYTHON_BIN = path.join(__dirname, '_ref/sinhala-vits/.venv/bin/python3');
const YOUTUBE_UPLOAD_SCRIPT = path.join(__dirname, 'scripts/youtube-upload/upload_youtube.py');

function safeReference(reference) {
  return reference.replace(/[^A-Za-z0-9_-]/g, '_');
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function registerFile(endpoint, reference, filename) {
  const response = await fetch(`${PHP_API_URL}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, filename }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Failed to register file (${response.status})`);
  }
  return response.json();
}

async function handleGenerateThumbnail(body) {
  const { reference, title, subtitle, sign, highlight, highlightColor, badgeImage, background, layout } = body;
  if (!reference) throw Object.assign(new Error('Missing reference'), { status: 400 });

  const filename = `${safeReference(reference)}__thumbnail.png`;
  const outputPath = path.join(THUMBNAIL_DIR, filename);

  await generateThumbnail({ title, subtitle, sign, highlight, highlightColor, badgeImage, background, layout, outputPath });
  await registerFile('save_thumbnail.php', reference, filename);

  return { thumbnail_file_name: filename };
}

function concatAudioFiles(inputPaths, outputPath) {
  return new Promise((resolve, reject) => {
    const args = ['-y'];
    for (const inputPath of inputPaths) {
      args.push('-i', inputPath);
    }
    const filterInputs = inputPaths.map((_, i) => `[${i}:a]`).join('');
    args.push(
      '-filter_complex',
      `${filterInputs}concat=n=${inputPaths.length}:v=0:a=1[out]`,
      '-map',
      '[out]',
      outputPath
    );

    execFile('ffmpeg', args, (error, stdout, stderr) => {
      if (error) {
        const tail = stderr ? stderr.slice(-2000) : error.message;
        reject(new Error(`ffmpeg concat failed: ${tail}`));
        return;
      }
      resolve();
    });
  });
}

// Script gen now produces up to 5 separate sections (hook/intro/script/ending/
// comment_cta), each generated + saved as its own audio file (see
// GenerateAudioPanel.jsx) since pushing the full script through TTS in one
// request fails past a certain size. Splice together whichever of the 5
// exist, in order, before muxing into the final video.
async function resolveAudioPath(ref) {
  const mergedPath = path.join(AUDIO_DIR, `${ref}__audio.wav`);
  const segmentPaths = SCRIPT_SECTIONS.map((section) => path.join(AUDIO_DIR, `${ref}__audio_${section}.wav`)).filter(
    (segmentPath) => fs.existsSync(segmentPath)
  );

  if (segmentPaths.length === 1) return segmentPaths[0];
  if (segmentPaths.length > 1) {
    await concatAudioFiles(segmentPaths, mergedPath);
    return mergedPath;
  }

  return fs.existsSync(mergedPath) ? mergedPath : null;
}

async function handleGenerateVideo(body) {
  const { reference } = body;
  if (!reference) throw Object.assign(new Error('Missing reference'), { status: 400 });

  const ref = safeReference(reference);
  const audioPath = await resolveAudioPath(ref);
  const thumbnailPath = path.join(THUMBNAIL_DIR, `${ref}__thumbnail.png`);

  if (!audioPath) {
    throw Object.assign(new Error('Generate audio before creating the video'), { status: 409 });
  }
  if (!fs.existsSync(thumbnailPath)) {
    throw Object.assign(new Error('Generate the thumbnail before creating the video'), { status: 409 });
  }

  const filename = `${ref}__video.mp4`;
  const outputPath = path.join(VIDEO_DIR, filename);

  await generateVideo(thumbnailPath, audioPath, { outputPath });
  await registerFile('save_video.php', reference, filename);

  return { video_file_name: filename };
}

const SHORT_WIDTH = 1080;
const SHORT_HEIGHT = 1920;

function handlePickRandomImage(category) {
  const filename = pickRandomImageFilename(category);
  if (!filename) {
    throw Object.assign(
      new Error(`No image files found in ${SHORT_IMAGES_DIR}${category ? '/' + category : ''}`),
      { status: 409 }
    );
  }
  return { filename };
}

async function resolveBackgroundImagePath(imageFilename) {
  const requested = imageFilename || DEFAULT_CUSTOM_BACKGROUND;
  const imageSegments = requested.split('/').filter(Boolean).map((segment) => path.basename(segment));
  const imagePath = path.join(SHORT_IMAGES_DIR, ...imageSegments);
  if (fs.existsSync(imagePath)) return imagePath;
  if (imageFilename) throw Object.assign(new Error('Image not found'), { status: 404 });
  return ensureBlackBackgroundImage();
}

async function handleGenerateVideoRaw(body) {
  const { slides, imageFilename, captionStyle, captionPosition } = body;

  const audioPath = pickRandomAudioFile();
  if (!audioPath) {
    throw Object.assign(
      new Error(`No audio files found in ${DAILY_AUDIO_DIR}`),
      { status: 409 }
    );
  }

  const imagePath = await resolveBackgroundImagePath(imageFilename);

  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const stamp = Date.now();
  const filename = `daily-upload-${stamp}__video.mp4`;
  const outputPath = path.join(VIDEO_DIR, filename);

  const cleanup = [];

  const slideTexts = (slides ?? []).map((text) => text?.trim()).filter(Boolean);

  const { durations: slideDurations, total: targetDuration } = computeSlideDurations(slideTexts);

  const videoOptions = {
    width: SHORT_WIDTH,
    height: SHORT_HEIGHT,
    maxDurationSeconds: slideTexts.length === 0 ? SHORT_MAX_DURATION_SECONDS : targetDuration,
    darken: 0.5,
  };

  try {
    if (slideTexts.length === 0) {
      await generateVideo(imagePath, audioPath, { ...videoOptions, outputPath });
      return { video_file_name: filename };
    }

    const basePath = path.join(VIDEO_DIR, `daily-upload-${stamp}__base.mp4`);
    cleanup.push(basePath);
    await generateVideo(imagePath, audioPath, { ...videoOptions, outputPath: basePath });

    // Base video may fall short of targetDuration if the background audio itself is
    // shorter; scale each slide's segment to the actually achieved duration so
    // captions still cover the whole video and stay in the same proportions.
    const duration = await getDuration(basePath);
    const fitScale = duration / targetDuration;

    const captions = [];
    let cursor = 0;
    for (let i = 0; i < slideTexts.length; i += 1) {
      const captionPath = path.join(VIDEO_DIR, `daily-upload-${stamp}__caption-${i}.png`);
      cleanup.push(captionPath);
      await renderCaption(slideTexts[i], captionPath, {
        width: SHORT_WIDTH,
        height: 960,
        fontSize: captionStyle?.fontSize,
        fontFamily: captionStyle?.fontFamily,
      });
      const start = cursor;
      const end = i === slideTexts.length - 1 ? duration : start + slideDurations[i] * fitScale;
      cursor = end;
      captions.push({ path: captionPath, start, end });
    }

    await overlayCaptions(basePath, captions, outputPath, { position: captionPosition });
    return { video_file_name: filename };
  } finally {
    for (const filePath of cleanup) fs.rmSync(filePath, { force: true });
  }
}

const PREVIEW_DIR = path.join(__dirname, 'src/features/create-video/preview-output');

function compositeCaptionPreview(imagePath, captionPath, outputPath) {
  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-i', imagePath,
      '-i', captionPath,
      '-filter_complex',
      `[0:v]scale=${SHORT_WIDTH}:${SHORT_HEIGHT}:force_original_aspect_ratio=decrease,pad=${SHORT_WIDTH}:${SHORT_HEIGHT}:(ow-iw)/2:(oh-ih)/2,colorchannelmixer=rr=0.9:gg=0.9:bb=0.9[bg];[bg][1:v]overlay=(W-w)/2:(H-h)/2[out]`,
      '-map', '[out]',
      '-frames:v', '1',
      outputPath,
    ];
    execFile('ffmpeg', args, (error, stdout, stderr) => {
      if (error) {
        const tail = stderr ? stderr.slice(-2000) : error.message;
        reject(new Error(`ffmpeg preview composite failed: ${tail}`));
        return;
      }
      resolve(outputPath);
    });
  });
}

async function handleGenerateCaptionPreview(body) {
  const { text, imageFilename, captionStyle } = body;

  const imagePath = await resolveBackgroundImagePath(imageFilename);

  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  const stamp = Date.now();
  const captionPath = path.join(PREVIEW_DIR, `caption-${stamp}.png`);
  const outputFilename = `preview-${stamp}.png`;
  const outputPath = path.join(PREVIEW_DIR, outputFilename);

  try {
    await renderCaption(text || '', captionPath, {
      width: SHORT_WIDTH,
      height: 960,
      fontSize: captionStyle?.fontSize,
      fontFamily: captionStyle?.fontFamily,
    });
    await compositeCaptionPreview(imagePath, captionPath, outputPath);
    return { preview_file: outputFilename };
  } finally {
    fs.rmSync(captionPath, { force: true });
  }
}

function runYoutubeUpload(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(PYTHON_BIN, [YOUTUBE_UPLOAD_SCRIPT, ...args], { cwd: __dirname });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr.trim() || stdout.trim() || `youtube upload exited with code ${code}`));
    });
  });
}

function parseVideoId(stdout) {
  const match = stdout.match(/Video ID:\s*(\S+)/);
  if (!match) {
    throw new Error('Upload finished but no video ID was returned');
  }
  return match[1];
}

async function handleUploadYoutube(body) {
  const { reference, privacy = 'private' } = body;
  if (!reference) throw Object.assign(new Error('Missing reference'), { status: 400 });

  const ref = safeReference(reference);
  const videoPath = path.join(VIDEO_DIR, `${ref}__video.mp4`);
  if (!fs.existsSync(videoPath)) {
    throw Object.assign(new Error('Generate the video before uploading to YouTube'), { status: 409 });
  }

  const stdout = await runYoutubeUpload([reference, '--privacy', privacy]);
  return { youtube_video_id: parseVideoId(stdout) };
}

async function markShortTopicPosted(topicId) {
  const response = await fetch(`${PHP_API_URL}/short_topics.php`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: topicId, status: 'posted' }),
  });
  if (!response.ok) {
    console.error(`Failed to mark short_topics id ${topicId} as posted (${response.status})`);
  }
}

function toPublishAtIso(postingDate, postingTime) {
  if (!postingDate || !postingTime) return null;
  const date = new Date(`${postingDate}T${postingTime}`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

async function handleUploadYoutubeRaw(body) {
  const { videoFilename, title, description, topicId, postingDate, postingTime } = body;
  if (!videoFilename) throw Object.assign(new Error('Missing videoFilename'), { status: 400 });
  if (!title) throw Object.assign(new Error('Missing title'), { status: 400 });

  const videoPath = path.join(VIDEO_DIR, path.basename(videoFilename));
  if (!fs.existsSync(videoPath)) {
    throw Object.assign(new Error('Video file not found, generate it first'), { status: 409 });
  }

  const publishAt = toPublishAtIso(postingDate, postingTime);

  const args = ['--video-path', videoPath, '--title', title, '--privacy', 'private'];
  if (description) args.push('--description', description);
  if (publishAt) args.push('--publish-at', publishAt);

  const stdout = await runYoutubeUpload(args);
  const youtubeVideoId = parseVideoId(stdout);

  if (topicId) await markShortTopicPosted(topicId);

  return { youtube_video_id: youtubeVideoId, publish_at: publishAt };
}

function serveFile(req, res, dir, filename, contentType) {
  // path.basename per segment (not the whole string) so a single category
  // subfolder like "marriage/foo.jpg" resolves, while ".." traversal cannot.
  const segments = filename.split('/').filter(Boolean).map((segment) => path.basename(segment));
  const target = path.join(dir, ...segments);
  if (!fs.existsSync(target)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  const { size } = fs.statSync(target);
  const range = req.headers.range;

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    const start = match ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? parseInt(match[2], 10) : size - 1;

    res.writeHead(206, {
      'Content-Type': contentType,
      'Content-Length': end - start + 1,
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(target, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (req.method === 'POST' && url.pathname === '/generate-thumbnail') {
      const body = await readJsonBody(req);
      const result = await handleGenerateThumbnail(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/generate-video') {
      const body = await readJsonBody(req);
      const result = await handleGenerateVideo(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/generate-video-raw') {
      const body = await readJsonBody(req);
      const result = await handleGenerateVideoRaw(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/generate-caption-preview') {
      const body = await readJsonBody(req);
      const result = await handleGenerateCaptionPreview(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/pick-random-image') {
      const category = url.searchParams.get('category') || undefined;
      const result = handlePickRandomImage(category);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/upload-youtube') {
      const body = await readJsonBody(req);
      const result = await handleUploadYoutube(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/upload-youtube-raw') {
      const body = await readJsonBody(req);
      const result = await handleUploadYoutubeRaw(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'GET' && url.pathname.startsWith('/thumbnail-file/')) {
      serveFile(req, res, THUMBNAIL_DIR, url.pathname.slice('/thumbnail-file/'.length), 'image/png');
      return;
    }

    if (req.method === 'GET' && url.pathname.startsWith('/video-file/')) {
      serveFile(req, res, VIDEO_DIR, url.pathname.slice('/video-file/'.length), 'video/mp4');
      return;
    }

    if (req.method === 'GET' && url.pathname.startsWith('/preview-file/')) {
      serveFile(req, res, PREVIEW_DIR, url.pathname.slice('/preview-file/'.length), 'image/png');
      return;
    }

    if (req.method === 'GET' && url.pathname.startsWith('/short-image-file/')) {
      const filename = decodeURIComponent(url.pathname.slice('/short-image-file/'.length));
      const ext = path.extname(filename).toLowerCase();
      const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      serveFile(req, res, SHORT_IMAGES_DIR, filename, contentType);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  } catch (err) {
    console.error(err);
    res.writeHead(err.status || 500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message || 'Internal error' }));
  }
});

server.listen(PORT, () => {
  console.log(`Render server listening on http://localhost:${PORT}`);
});
