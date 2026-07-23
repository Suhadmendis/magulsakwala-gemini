import { videoFileUrl } from '../create-video/videoClient.js';

export default function VideoPreview({ video }) {
  return (
    <div className="long12-media-body">
      {video.video_file_name ? (
        <video
          className="long12-media-preview"
          src={`${videoFileUrl(video.video_file_name)}?t=${encodeURIComponent(video.updated_at ?? '')}`}
          controls
        />
      ) : (
        <div className="long12-media-preview long12-media-preview--empty">No video yet.</div>
      )}
    </div>
  );
}
