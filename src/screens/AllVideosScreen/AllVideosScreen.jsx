import { useState } from 'react';
import AllVideosList from '../../features/all-videos/AllVideosList.jsx';
import VideoEditForm from '../../features/all-videos/VideoEditForm.jsx';
import AppTopBar from '../../shared/AppTopBar.jsx';

export default function AllVideosScreen() {
  const [selectedVideo, setSelectedVideo] = useState(null);

  return (
    <div className="dashboard-shell">
      <AppTopBar active="videos" />
      <div className="new-video">
        <div className="new-video__form">
          <AllVideosList selectedReference={selectedVideo?.reference} onSelect={setSelectedVideo} />
        </div>
        <div className="new-video__preview">
          <VideoEditForm video={selectedVideo} />
        </div>
      </div>
    </div>
  );
}
