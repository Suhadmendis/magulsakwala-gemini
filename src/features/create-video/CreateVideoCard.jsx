import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { generateVideo, videoFileUrl } from './videoClient.js';

const CreateVideoCard = forwardRef(function CreateVideoCard({ proceedVideo, onStatusChange }, ref) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [savedFileName, setSavedFileName] = useState(null);

  useEffect(() => {
    setSavedFileName(null);
    setError(null);
  }, [proceedVideo]);

  async function handleGenerate() {
    if (!proceedVideo?.reference || loading) return;
    setLoading(true);
    setError(null);
    onStatusChange?.('active');

    try {
      const { video_file_name } = await generateVideo(proceedVideo.reference);
      setSavedFileName(video_file_name);
      onStatusChange?.('done');
    } catch (err) {
      setError(err.message ?? 'Failed to generate video');
      onStatusChange?.('error');
    } finally {
      setLoading(false);
    }
  }

  useImperativeHandle(ref, () => ({ generate: handleGenerate }));

  return (
    <div className="video-panel">
      <div className="video-panel__controls">
        <button
          className={`btn-record${loading ? ' btn-record--busy' : ''}`}
          onClick={handleGenerate}
          disabled={loading || !proceedVideo?.reference}
        >
          <span className="btn-record__dot" />
          {loading ? 'Rendering' : 'Create Video'}
        </button>
      </div>

      {error && <div className="alert">{error}</div>}

      {savedFileName ? (
        <video className="video-panel__player" src={videoFileUrl(savedFileName)} controls />
      ) : (
        <div className="tile-placeholder">
          <span className="tile-placeholder__label">Create Video</span>
          <span className="tile-placeholder__tag">
            {proceedVideo?.reference ? 'Ready' : 'Proceed a script first'}
          </span>
        </div>
      )}
    </div>
  );
});

export default CreateVideoCard;
