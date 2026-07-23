import { forwardRef, useImperativeHandle, useState } from 'react';
import { LAGNA_TO_ZODIAC_KEY, LAGNA_COLORS } from './lagnas.js';
import { updateLagnaVideo } from './lagnaVideosClient.js';
import ThumbnailCanvas from '../create-thumbnail/ThumbnailCanvas.jsx';
import { generateThumbnail, thumbnailFileUrl } from '../create-thumbnail/thumbnailClient.js';

const DEFAULT_BACKGROUND = '/gallery/thumbnail-bg/imagefsdfs.png';
const DEFAULT_HIGHLIGHT_COLOR = '#e8895a';

const ThumbnailSection = forwardRef(function ThumbnailSection({ video, onSaved }, ref) {
  const sign = LAGNA_TO_ZODIAC_KEY[video.lagna] ?? '';
  const badgeImage = sign ? `/gallery/lagna/${sign}/1.png` : '';
  const highlightColor = LAGNA_COLORS[video.lagna] ?? DEFAULT_HIGHLIGHT_COLOR;

  const [subtitle, setSubtitle] = useState('');
  const [background, setBackground] = useState(DEFAULT_BACKGROUND);
  const [layout, setLayout] = useState(null);
  const [error, setError] = useState(null);

  const handleLayoutChange = (part, value) => {
    setLayout((prev) => ({ ...prev, [part]: value }));
  };

  function generate() {
    setError(null);
    return generateThumbnail(video.reference, {
      title: video.title,
      highlight: video.lagna,
      highlightColor,
      badgeImage,
      subtitle,
      sign,
      background,
      layout,
    })
      .then(({ thumbnail_file_name }) => {
        return updateLagnaVideo(video.reference, { thumbnail: thumbnail_file_name }).then(({ updated_at }) =>
          onSaved({ id: video.id, thumbnail: thumbnail_file_name, updated_at })
        );
      })
      .catch((err) => {
        setError(err.message);
        throw err;
      });
  }

  useImperativeHandle(ref, () => ({ generate }));

  return (
    <div className="long12-thumb">
      <div className="long12-thumb__controls">
        <input
          className="text-input"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Subtitle"
        />
        <input
          className="text-input"
          value={background}
          onChange={(e) => setBackground(e.target.value)}
          placeholder="Background image URL"
        />
      </div>

      {error && <div className="script-empty">{error}</div>}

      <div className="long12-thumb__preview">
        <ThumbnailCanvas
          title={video.title}
          highlight={video.lagna}
          highlightColor={highlightColor}
          badgeImage={badgeImage}
          subtitle={subtitle}
          sign={sign}
          background={background}
          layout={layout}
          editable
          onLayoutChange={handleLayoutChange}
        />
      </div>
      <div className="long12-thumb__hint">Drag the title, subtitle, badge, or background to reposition.</div>

      {video.thumbnail && (
        <div className="long12-thumb__saved">
          <span>Saved: {video.thumbnail}</span>
          <img
            src={`${thumbnailFileUrl(video.thumbnail)}?t=${encodeURIComponent(video.updated_at ?? '')}`}
            alt="Saved thumbnail"
          />
        </div>
      )}
    </div>
  );
});

export default ThumbnailSection;
