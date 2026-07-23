import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingScreen from '../screens/LandingScreen/LandingScreen.jsx';
import HomeScreen from '../screens/HomeScreen/HomeScreen.jsx';
import TtsGeneratorScreen from '../screens/TtsGeneratorScreen/TtsGeneratorScreen.jsx';
import ThumbnailPage from '../features/create-thumbnail/ThumbnailPage.jsx';
import NewVideoScreen from '../screens/NewVideoScreen/NewVideoScreen.jsx';
import GenerateScriptScreen from '../screens/GenerateScriptScreen/GenerateScriptScreen.jsx';
import AllVideosScreen from '../screens/AllVideosScreen/AllVideosScreen.jsx';
import ThumbnailViewScreen from '../screens/ThumbnailViewScreen/ThumbnailViewScreen.jsx';
import ShortVideosScreen from '../screens/ShortVideosScreen/ShortVideosScreen.jsx';
import ShortsSeriesScreen from '../screens/ShortsSeriesScreen/ShortsSeriesScreen.jsx';
import GrahaRahasScreen from '../screens/GrahaRahasScreen/GrahaRahasScreen.jsx';
import DailyUploadsScreen from '../screens/DailyUploadsScreen/DailyUploadsScreen.jsx';
import CustomUploadsScreen from '../screens/CustomUploadsScreen/CustomUploadsScreen.jsx';
import GalleryScreen from '../screens/GalleryScreen/GalleryScreen.jsx';
import VideoProductionScreen from '../screens/VideoProductionScreen/VideoProductionScreen.jsx';
import YoutubeResearcherScreen from '../screens/YoutubeResearcherScreen/YoutubeResearcherScreen.jsx';
import Long12VideoSetScreen from '../screens/Long12VideoSetScreen/Long12VideoSetScreen.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingScreen />} />
        <Route path="/long-videos" element={<HomeScreen />} />
        <Route path="/shorts" element={<ShortsSeriesScreen />} />
        <Route path="/shorts/graha-rahas" element={<GrahaRahasScreen />} />
        <Route path="/shorts/graha-rahas/daily-uploads" element={<DailyUploadsScreen />} />
        <Route path="/shorts/graha-rahas/custom-uploads" element={<CustomUploadsScreen />} />
        <Route path="/short-videos" element={<ShortVideosScreen />} />
        <Route path="/video-production" element={<VideoProductionScreen />} />
        <Route path="/youtube-researcher" element={<YoutubeResearcherScreen />} />
        <Route path="/gallery" element={<GalleryScreen />} />
        <Route path="/long-12-video-set" element={<Long12VideoSetScreen />} />
        <Route path="/generate-audio" element={<TtsGeneratorScreen />} />
        <Route path="/thumbnail" element={<ThumbnailPage />} />
        <Route path="/new-video" element={<NewVideoScreen />} />
        <Route path="/generate-script" element={<GenerateScriptScreen />} />
        <Route path="/videos" element={<AllVideosScreen />} />
        <Route path="/thumbnail-view" element={<ThumbnailViewScreen />} />
      </Routes>
    </BrowserRouter>
  );
}
