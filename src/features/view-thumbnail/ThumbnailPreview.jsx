import ThumbnailCanvas from '../create-thumbnail/ThumbnailCanvas.jsx';

export default function ThumbnailPreview({ video, fields, onLayoutChange }) {
  if (!video) return <div className="script-empty">Select a video above to preview its thumbnail.</div>;

  return (
    <div className="thumbnail-preview-canvas">
      <ThumbnailCanvas
        title={fields.title}
        subtitle={fields.subtitle}
        sign={fields.sign}
        background={fields.background}
        layout={fields.layout}
        editable
        onLayoutChange={onLayoutChange}
      />
      <span className="thumbnail-preview-canvas__hint">Drag title, subtitle, badge or background to reposition</span>
    </div>
  );
}
