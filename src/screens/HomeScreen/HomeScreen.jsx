import { useEffect, useRef, useState } from 'react';
import FetchScriptsCard from '../../features/fetch-scripts/FetchScriptsCard.jsx';
import GenerateAudioPanel from '../../features/generate-audio/GenerateAudioPanel.jsx';
import CreateThumbnailCard from '../../features/create-thumbnail/CreateThumbnailCard.jsx';
import CreateVideoCard from '../../features/create-video/CreateVideoCard.jsx';
import AppTopBar from '../../shared/AppTopBar.jsx';
import PipelineStatus from './PipelineStatus.jsx';

const STEP_DELAY_MS = 3000;

export default function HomeScreen() {
  const [proceedVideo, setProceedVideo] = useState(null);
  const [pipeline, setPipeline] = useState({
    audio: 'pending',
    thumbnail: 'pending',
    video: 'pending',
    upload: 'pending',
  });
  const thumbnailCardRef = useRef(null);
  const pendingTimers = useRef([]);

  useEffect(() => {
    return () => pendingTimers.current.forEach(clearTimeout);
  }, []);

  function scheduleStep(fn) {
    const timer = setTimeout(fn, STEP_DELAY_MS);
    pendingTimers.current.push(timer);
  }

  function handleProceed(video) {
    pendingTimers.current.forEach(clearTimeout);
    pendingTimers.current = [];
    setPipeline({ audio: 'pending', thumbnail: 'pending', video: 'pending', upload: 'pending' });
    setProceedVideo(video);
    scheduleStep(() => thumbnailCardRef.current?.generate());
  }

  function handleAudioStatusChange(audioStatus) {
    setPipeline((prev) => ({ ...prev, audio: audioStatus }));
  }

  function handleThumbnailStatusChange(thumbnailStatus) {
    setPipeline((prev) => ({ ...prev, thumbnail: thumbnailStatus }));
  }

  function handleVideoStatusChange(videoStatus) {
    setPipeline((prev) => ({ ...prev, video: videoStatus }));
  }

  return (
    <div className="dashboard-shell">
      <AppTopBar active="home">
        <PipelineStatus status={pipeline} />
      </AppTopBar>
      <div className="dashboard">
        <div className="dashboard__tile">
          <FetchScriptsCard onProceed={handleProceed} />
        </div>
        <div className="dashboard__tile dashboard__tile--active">
          <GenerateAudioPanel proceedVideo={proceedVideo} onStatusChange={handleAudioStatusChange} />
        </div>
        <div className="dashboard__tile">
          <CreateThumbnailCard
            ref={thumbnailCardRef}
            proceedVideo={proceedVideo}
            onStatusChange={handleThumbnailStatusChange}
          />
        </div>
        <div className="dashboard__tile">
          <CreateVideoCard proceedVideo={proceedVideo} onStatusChange={handleVideoStatusChange} />
        </div>
      </div>
    </div>
  );
}
