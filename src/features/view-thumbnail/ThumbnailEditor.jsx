import { useEffect, useState } from 'react';
import { DEFAULT_LAYOUT } from '../create-thumbnail/ThumbnailCanvas.jsx';
import { generateThumbnail } from '../create-thumbnail/thumbnailClient.js';
import { fetchThumbnailBackgrounds } from './thumbnailBgClient.js';

const ZODIAC_KEYS = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

export default function ThumbnailEditor({ video, fields, onFieldChange, onLayoutChange, onResetLayout, onSaved }) {
  const [backgrounds, setBackgrounds] = useState(null);
  const [backgroundsError, setBackgroundsError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedFileName, setSavedFileName] = useState(null);

  useEffect(() => {
    fetchThumbnailBackgrounds()
      .then(setBackgrounds)
      .catch((err) => setBackgroundsError(err.message ?? 'Failed to load backgrounds'));
  }, []);

  useEffect(() => {
    if (backgrounds && backgrounds.length > 0 && !fields.background) {
      onFieldChange('background', backgrounds[0].url);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backgrounds]);

  useEffect(() => {
    setSavedFileName(null);
    setSaveError(null);
  }, [video?.reference]);

  if (!video) {
    return <div className="script-empty">Select a video on the right to edit its thumbnail.</div>;
  }

  const layout = {
    background: { ...DEFAULT_LAYOUT.background, ...fields.layout?.background },
    title: { ...DEFAULT_LAYOUT.title, ...fields.layout?.title },
    subtitle: { ...DEFAULT_LAYOUT.subtitle, ...fields.layout?.subtitle },
    badge: { ...DEFAULT_LAYOUT.badge, ...fields.layout?.badge },
  };

  async function handleSave() {
    if (!video?.reference || saving) return;
    setSaving(true);
    setSaveError(null);

    try {
      const { thumbnail_file_name } = await generateThumbnail(video.reference, { ...fields, layout });
      setSavedFileName(thumbnail_file_name);
      onSaved?.(thumbnail_file_name);
    } catch (err) {
      setSaveError(err.message ?? 'Failed to save thumbnail');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="thumb-panel">
      <div className="field-label">
        <span>Edit thumbnail</span>
        <span className="field-label__count">{video.reference}</span>
      </div>

      <div className="thumb-editor__fields">
        <input
          className="text-input"
          value={fields.title}
          onChange={(e) => onFieldChange('title', e.target.value)}
          placeholder="Title"
        />
        <input
          className="text-input"
          value={fields.subtitle}
          onChange={(e) => onFieldChange('subtitle', e.target.value)}
          placeholder="Subtitle"
        />
        <select
          className="text-input"
          value={fields.sign}
          onChange={(e) => onFieldChange('sign', e.target.value)}
        >
          <option value="">No sign</option>
          {ZODIAC_KEYS.map((key) => (
            <option key={key} value={key}>
              {key[0].toUpperCase() + key.slice(1)}
            </option>
          ))}
        </select>

        {backgroundsError && <div className="alert">{backgroundsError}</div>}
        {!backgroundsError && backgrounds && backgrounds.length === 0 && (
          <div className="script-empty">No backgrounds in the library yet.</div>
        )}
        {!backgroundsError && backgrounds && backgrounds.length > 0 && (
          <select
            className="text-input"
            value={fields.background}
            onChange={(e) => onFieldChange('background', e.target.value)}
          >
            {backgrounds.map((bg) => (
              <option key={bg.id} value={bg.url}>
                {bg.reference}
              </option>
            ))}
          </select>
        )}

        <div className="field-label">
          <span>Layout</span>
          <button type="button" className="thumb-editor__reset" onClick={onResetLayout}>
            Reset
          </button>
        </div>

        <label className="thumb-editor__slider">
          <span>Background zoom</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={layout.background.scale}
            onChange={(e) => onLayoutChange('background', { ...layout.background, scale: Number(e.target.value) })}
          />
        </label>

        <label className="thumb-editor__slider">
          <span>Title size</span>
          <input
            type="range"
            min="40"
            max="140"
            step="1"
            value={layout.title.fontSize}
            onChange={(e) => onLayoutChange('title', { ...layout.title, fontSize: Number(e.target.value) })}
          />
        </label>

        <label className="thumb-editor__slider">
          <span>Subtitle size</span>
          <input
            type="range"
            min="16"
            max="60"
            step="1"
            value={layout.subtitle.fontSize}
            onChange={(e) => onLayoutChange('subtitle', { ...layout.subtitle, fontSize: Number(e.target.value) })}
          />
        </label>

        <label className="thumb-editor__slider">
          <span>Badge size</span>
          <input
            type="range"
            min="60"
            max="220"
            step="1"
            value={layout.badge.size}
            onChange={(e) => onLayoutChange('badge', { ...layout.badge, size: Number(e.target.value) })}
          />
        </label>

        <div className="script-empty">Drag title, subtitle, badge or background on the preview to reposition.</div>

        <button
          className={`btn-record${saving ? ' btn-record--busy' : ''}`}
          onClick={handleSave}
          disabled={saving}
        >
          <span className="btn-record__dot" />
          {saving ? 'Saving' : 'Save thumbnail'}
        </button>
      </div>

      {saveError && <div className="alert">{saveError}</div>}
      {savedFileName && !saveError && (
        <div className="alert alert--success">Saved as {savedFileName}</div>
      )}
    </div>
  );
}
