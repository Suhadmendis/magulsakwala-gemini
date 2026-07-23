import { useState } from 'react';
import ThumbnailVideoList from '../../features/view-thumbnail/ThumbnailVideoList.jsx';
import ThumbnailPreview from '../../features/view-thumbnail/ThumbnailPreview.jsx';
import ThumbnailEditor from '../../features/view-thumbnail/ThumbnailEditor.jsx';
import { DEFAULT_LAYOUT } from '../../features/create-thumbnail/ThumbnailCanvas.jsx';
import AppTopBar from '../../shared/AppTopBar.jsx';

const DEFAULT_FIELDS = {
  title: '',
  subtitle: 'Whats in store for you',
  sign: 'leo',
  background: '',
  layout: DEFAULT_LAYOUT,
};

export default function ThumbnailViewScreen() {
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [fields, setFields] = useState(DEFAULT_FIELDS);

  function handleSelectVideo(video) {
    setSelectedVideo(video);
    setFields({ ...DEFAULT_FIELDS, title: video?.title ?? '' });
  }

  function handleFieldChange(key, value) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  function handleLayoutChange(part, patch) {
    setFields((prev) => ({ ...prev, layout: { ...prev.layout, [part]: patch } }));
  }

  function handleResetLayout() {
    setFields((prev) => ({ ...prev, layout: DEFAULT_LAYOUT }));
  }

  return (
    <div className="dashboard-shell">
      <AppTopBar active="thumbnail" />
      <div className="thumbnail-screen">
        <div className="thumbnail-screen__left">
          <ThumbnailEditor
            video={selectedVideo}
            fields={fields}
            onFieldChange={handleFieldChange}
            onLayoutChange={handleLayoutChange}
            onResetLayout={handleResetLayout}
          />
        </div>
        <div className="thumbnail-screen__right">
          <div className="thumbnail-screen__right-top">
            <ThumbnailVideoList selectedReference={selectedVideo?.reference} onSelect={handleSelectVideo} />
          </div>
          <div className="thumbnail-screen__right-bottom">
            <ThumbnailPreview video={selectedVideo} fields={fields} onLayoutChange={handleLayoutChange} />
          </div>
        </div>
      </div>
    </div>
  );
}
