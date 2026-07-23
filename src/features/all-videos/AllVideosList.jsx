import { useEffect, useState } from 'react';
import { fetchAllVideos } from './allVideosClient.js';

export default function AllVideosList({ selectedReference, onSelect }) {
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
        <span>All Videos</span>
        {videos && <span className="field-label__count">{videos.length} videos</span>}
      </div>

      {error && <div className="alert">{error}</div>}

      {!error && !videos && <div className="script-empty">Loading...</div>}

      {videos && videos.length === 0 && <div className="script-empty">No videos yet.</div>}

      {videos && videos.length > 0 && (
        <div className="script-list">
          {videos.map((video) => (
            <button
              type="button"
              key={video.id}
              className={`script-row script-row--clickable${
                video.reference === selectedReference ? ' script-row--selected' : ''
              }`}
              onClick={() => onSelect(video)}
            >
              <span className="script-row__topic">{video.reference}</span>
              <span className="script-row__topic">{video.title}</span>
              <span className="script-row__status">{video.status}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
