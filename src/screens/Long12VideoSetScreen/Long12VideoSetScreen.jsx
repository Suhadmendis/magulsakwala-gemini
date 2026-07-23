import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LagnaPalette from '../../features/lagna-videos/LagnaPalette.jsx';
import { LAGNAS } from '../../features/lagna-videos/lagnas.js';
import { fetchLagnaVideos, updateLagnaVideo } from '../../features/lagna-videos/lagnaVideosClient.js';
import ThumbnailSection from '../../features/lagna-videos/ThumbnailSection.jsx';
import AudioSection from '../../features/lagna-videos/AudioSection.jsx';
import VideoPreview from '../../features/lagna-videos/VideoPreview.jsx';

const NARRATION_WORDS_PER_MINUTE = 130;

function wordCount(text) {
  const trimmed = (text ?? '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function formatDuration(words) {
  const totalSeconds = Math.round((words / NARRATION_WORDS_PER_MINUTE) * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

function isContentReady(video) {
  return Boolean(video.description?.trim()) && wordCount(video.script) > 0;
}

function VideoCard({ video, onSaved }) {
  const [description, setDescription] = useState(video.description ?? '');
  const [script, setScript] = useState(video.script ?? '');
  const [hashtags, setHashtags] = useState(video.hashtags ?? '');
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState(null);

  const thumbnailRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    setDescription(video.description ?? '');
    setScript(video.script ?? '');
    setHashtags(video.hashtags ?? '');
  }, [video.id]);

  const persistContent = () =>
    updateLagnaVideo(video.reference, { description, script, hashtags, status: 'draft' }).then(() =>
      onSaved({ id: video.id, description, script, hashtags, status: 'draft' })
    );

  const handleSave = () => {
    setSaving(true);
    persistContent().finally(() => setSaving(false));
  };

  const handleGenerateAssets = () => {
    setGenerating(true);
    setGenerateError(null);
    persistContent()
      .then(() => thumbnailRef.current?.generate())
      .then(() => updateLagnaVideo(video.reference, { status: 'ready' }))
      .then(() => onSaved({ id: video.id, status: 'ready' }))
      .catch((err) => setGenerateError(err.message))
      .finally(() => setGenerating(false));
  };

  const contentReady = isContentReady({ ...video, description, script });
  const isReady = video.status === 'ready';
  const words = wordCount(script);

  return (
    <div className="long12-item">
      <div className="long12-row">
        <div className="long12-row__title">{video.title}</div>
        <textarea
          className="long12-row__description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description..."
        />
        <div className={`long12-row__ready${isReady ? ' long12-row__ready--yes' : ''}`}>
          {isReady ? 'Ready' : video.status}
        </div>
      </div>
      <textarea
        className="long12-row__content"
        value={script}
        onChange={(e) => setScript(e.target.value)}
        placeholder="Content..."
      />
      <textarea
        className="long12-row__hashtags"
        value={hashtags}
        onChange={(e) => setHashtags(e.target.value)}
        placeholder="#hashtags..."
      />
      <div className="long12-row__footer">
        <span className="long12-row__stats">
          {words} words, {formatDuration(words)} predicted duration
        </span>
        <button type="button" className="long12-row__save" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {!isReady && (
        <div className="long12-generate-row">
          <button
            type="button"
            className="long12-generate-assets"
            onClick={handleGenerateAssets}
            disabled={!contentReady || generating}
          >
            {generating ? 'Generating Assets...' : 'Generate Assets'}
          </button>
        </div>
      )}
      {generateError && <div className="script-empty">{generateError}</div>}

      <AudioSection ref={audioRef} video={video} script={script} onSaved={onSaved} />

      <div className="long12-media-grid">
        <div className="long12-media-panel">
          <h3 className="long12-media-panel__header">Thumbnail</h3>
          <ThumbnailSection ref={thumbnailRef} video={video} onSaved={onSaved} />
        </div>
        <div className="long12-media-panel">
          <h3 className="long12-media-panel__header">Video</h3>
          <VideoPreview video={video} />
        </div>
      </div>
    </div>
  );
}

export default function Long12VideoSetScreen() {
  const navigate = useNavigate();
  const [selectedLagna, setSelectedLagna] = useState(LAGNAS[0]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchLagnaVideos(selectedLagna)
      .then((rows) => {
        if (!cancelled) setVideos(rows);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedLagna]);

  const handleSaved = (updated) => {
    setVideos((prev) => prev.map((v) => (v.id === updated.id ? { ...v, ...updated } : v)));
  };

  return (
    <div className="dashboard-shell">
      <div className="long12-screen">
        <div className="gallery-screen__header">
          <button type="button" className="gallery-back" onClick={() => navigate('/')}>
            ← Back
          </button>
          <h1>Long 12 Video Set</h1>
        </div>

        <LagnaPalette selected={selectedLagna} onSelect={setSelectedLagna} />

        {loading && <div className="script-empty">Loading...</div>}
        {error && <div className="script-empty">{error}</div>}
        {!loading && !error && videos.length === 0 && (
          <div className="script-empty">No videos yet for {selectedLagna}.</div>
        )}
        {!loading && !error && videos.length > 0 && (
          <div className="long12-list">
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} onSaved={handleSaved} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
