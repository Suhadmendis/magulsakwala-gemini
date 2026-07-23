import { useEffect, useState } from 'react';
import { fetchAllVideos } from '../all-videos/allVideosClient.js';

export default function ThumbnailVideoList({ selectedReference, onSelect }) {
  const [videos, setVideos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAllVideos()
      .then(setVideos)
      .catch((err) => setError(err.message ?? 'Failed to load videos'));
  }, []);

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Videos</span>
        {videos && <span className="field-label__count">{videos.length} videos</span>}
      </div>

      {error && <div className="alert">{error}</div>}

      {!error && !videos && <div className="script-empty">Loading...</div>}

      {videos && videos.length === 0 && <div className="script-empty">No videos yet.</div>}

      {videos && videos.length > 0 && (
        <div className="script-list">
          {videos.map((video) => (
            <div
              key={video.id}
              className={`script-row${video.reference === selectedReference ? ' script-row--selected' : ''}`}
            >
              <span className="script-row__topic">{video.reference}</span>
              <span className="script-row__topic">{video.title}</span>
              <button className="script-row__proceed" onClick={() => onSelect(video)}>
                Preview Thumbnail
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
