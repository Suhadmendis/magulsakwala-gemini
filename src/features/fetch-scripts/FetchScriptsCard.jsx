import { useEffect, useState } from 'react';
import { fetchVideos, deleteAssets } from './scriptsClient.js';

const POLL_INTERVAL_MS = 4000;

export default function FetchScriptsCard({ onProceed }) {
  const [videos, setVideos] = useState(null);
  const [error, setError] = useState(null);
  const [proceedingRef, setProceedingRef] = useState(null);

  useEffect(() => {
    function load() {
      fetchVideos()
        .then(setVideos)
        .catch((err) => setError(err.message ?? 'Failed to load videos'));
    }

    load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  async function handleProceedClick(video) {
    setProceedingRef(video.reference);
    try {
      await deleteAssets(video.reference);
    } catch (err) {
      console.error('Failed to delete existing assets before proceeding:', err);
    } finally {
      setProceedingRef(null);
    }
    onProceed?.(video);
  }

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Fetch Scripts</span>
        {videos && <span className="field-label__count">{videos.length} videos</span>}
      </div>

      {error && <div className="alert">{error}</div>}

      {!error && !videos && <div className="script-empty">Loading...</div>}

      {videos && videos.length === 0 && <div className="script-empty">No videos yet.</div>}

      {videos && videos.length > 0 && (
        <div className="script-list">
          {videos.map((video) => (
            <div key={video.id} className="script-row">
              <span className="script-row__topic">{video.reference}</span>
              <span className="script-row__topic">{video.title}</span>
              <span className="script-row__status">{video.status}</span>
              {video.status === 'posted' ? (
                <span className="script-row__posted">Posted</span>
              ) : (
                <button
                  className="script-row__proceed"
                  onClick={() => handleProceedClick(video)}
                  disabled={proceedingRef === video.reference}
                >
                  {proceedingRef === video.reference ? 'Clearing...' : 'Proceed'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
