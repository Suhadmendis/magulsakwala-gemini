import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import ThumbnailCanvas from './ThumbnailCanvas.jsx';
import { generateThumbnail } from './thumbnailClient.js';

const ZODIAC_KEYS = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

const SAMPLE = {
  title: 'Leo Season Begins',
  subtitle: 'Whats in store for you',
  sign: 'leo',
  background: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=1280',
};

const CreateThumbnailCard = forwardRef(function CreateThumbnailCard({ proceedVideo, onStatusChange }, ref) {
  const [subtitle, setSubtitle] = useState(SAMPLE.subtitle);
  const [sign, setSign] = useState(SAMPLE.sign);
  const [background, setBackground] = useState(SAMPLE.background);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [savedFileName, setSavedFileName] = useState(null);

  const title = proceedVideo?.title ?? SAMPLE.title;

  useEffect(() => {
    setSavedFileName(null);
  }, [proceedVideo]);

  async function handleGenerate() {
    if (!proceedVideo?.reference || loading) return;
    setLoading(true);
    setError(null);
    onStatusChange?.('active');

    try {
      const { thumbnail_file_name } = await generateThumbnail(proceedVideo.reference, {
        title,
        subtitle,
        sign,
        background,
      });
      setSavedFileName(thumbnail_file_name);
      onStatusChange?.('done');
    } catch (err) {
      setError(err.message ?? 'Failed to generate thumbnail');
      onStatusChange?.('error');
    } finally {
      setLoading(false);
    }
  }

  useImperativeHandle(ref, () => ({ generate: handleGenerate }));

  return (
    <div className="thumb-panel">
      <div className="thumb-panel__controls">
        <input
          className="text-input"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Subtitle"
        />
        <select className="text-input thumb-panel__select" value={sign} onChange={(e) => setSign(e.target.value)}>
          <option value="">No sign</option>
          {ZODIAC_KEYS.map((key) => (
            <option key={key} value={key}>
              {key[0].toUpperCase() + key.slice(1)}
            </option>
          ))}
        </select>
        <button
          className={`btn-record${loading ? ' btn-record--busy' : ''}`}
          onClick={handleGenerate}
          disabled={loading || !proceedVideo?.reference}
        >
          <span className="btn-record__dot" />
          {loading ? 'Generating' : 'Generate'}
        </button>
      </div>

      {error && <div className="alert">{error}</div>}
      {savedFileName && <div className="field-label__count">Saved as {savedFileName}</div>}

      <div className="thumb-panel__canvas">
        <ThumbnailCanvas title={title} subtitle={subtitle} sign={sign} background={background} />
        <span className="thumb-panel__tag">Preview</span>
      </div>
    </div>
  );
});

export default CreateThumbnailCard;
