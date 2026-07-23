"""
Manual, one-off YouTube upload for a single yt_videos row.
Not wired into the app UI or render server on purpose - run by hand:

    ./_ref/sinhala-vits/.venv/bin/python3 scripts/youtube-upload/upload_youtube.py REF-1004

Mirrors the OAuth/upload flow from _ref/sinhala-vits/youtube_uploader.py, but
pulls title/description/video path from this project's own yt_videos table
via the get_video.php / mark_posted.php CLI helpers instead of a FastAPI route.
"""
import argparse
import json
import os
import pickle
import subprocess
import sys
from pathlib import Path

from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent.parent
VIDEO_OUTPUT_DIR = PROJECT_ROOT / "src" / "features" / "create-video" / "output"

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
CLIENT_SECRET = SCRIPT_DIR / "client_secret.json"
TOKEN_FILE = SCRIPT_DIR / "token.pickle"


def get_video_row(reference: str) -> dict:
    result = subprocess.run(
        ["php", str(SCRIPT_DIR / "get_video.php"), reference],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        sys.exit(f"Failed to look up {reference}: {result.stderr.strip()}")
    return json.loads(result.stdout)


def mark_posted(reference: str, youtube_video_id: str) -> None:
    result = subprocess.run(
        ["php", str(SCRIPT_DIR / "mark_posted.php"), reference, youtube_video_id],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        print(f"Warning: failed to update DB status: {result.stderr.strip()}", file=sys.stderr)
    else:
        print(result.stdout.strip())


def get_service():
    creds = None

    if TOKEN_FILE.exists():
        with open(TOKEN_FILE, "rb") as f:
            creds = pickle.load(f)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRET), SCOPES)
            creds = flow.run_local_server(port=0)

        with open(TOKEN_FILE, "wb") as f:
            pickle.dump(creds, f)

    return build("youtube", "v3", credentials=creds)


def upload(video_path: Path, title: str, description: str, privacy: str, publish_at: str = None) -> str:
    youtube = get_service()

    status = {"privacyStatus": "private" if publish_at else privacy}
    if publish_at:
        status["publishAt"] = publish_at

    body = {
        "snippet": {
            "title": title,
            "description": description,
            "categoryId": "22",
        },
        "status": status,
    }

    media = MediaFileUpload(str(video_path), chunksize=-1, resumable=True)

    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Uploaded {int(status.progress() * 100)}%")

    print("Upload complete!")
    print("Video ID:", response["id"])
    return response["id"]


def main():
    parser = argparse.ArgumentParser(description="Upload a generated video to YouTube for a given reference.")
    parser.add_argument("reference", nargs="?", help="yt_videos.reference, e.g. REF-1004")
    parser.add_argument("--video-path", help="Direct path to a video file, skips the yt_videos DB lookup")
    parser.add_argument("--privacy", default="private", choices=["private", "unlisted", "public"])
    parser.add_argument("--title", help="Override the DB title")
    parser.add_argument("--description", help="Override the DB description")
    parser.add_argument("--publish-at", help="ISO 8601 UTC datetime to schedule the upload; forces privacy to private")
    parser.add_argument("--no-mark-posted", action="store_true", help="Skip updating status/posted in the DB after upload")
    args = parser.parse_args()

    if args.video_path:
        video_path = Path(args.video_path)
        if not video_path.exists():
            sys.exit(f"Video file not found: {video_path}")

        title = args.title or video_path.stem
        description = args.description or ""

        print(f"Uploading {video_path.name} as \"{title}\" ({args.privacy})...")
        upload(video_path, title, description, args.privacy, args.publish_at)
        return

    if not args.reference:
        sys.exit("reference is required unless --video-path is given")

    row = get_video_row(args.reference)

    if not row.get("video_file_name"):
        sys.exit(f"{args.reference}: no video_file_name on record, generate the video first")

    video_path = VIDEO_OUTPUT_DIR / row["video_file_name"]
    if not video_path.exists():
        sys.exit(f"Video file not found: {video_path}")

    title = args.title or row.get("title") or args.reference
    description = args.description or row.get("description") or ""

    print(f"Uploading {video_path.name} as \"{title}\" ({args.privacy})...")
    video_id = upload(video_path, title, description, args.privacy, args.publish_at)

    if not args.no_mark_posted:
        mark_posted(args.reference, video_id)


if __name__ == "__main__":
    main()
