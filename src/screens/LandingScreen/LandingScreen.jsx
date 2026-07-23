import { useNavigate } from 'react-router-dom';

export default function LandingScreen() {
  const navigate = useNavigate();

  return (
    <div className="landing-shell">
      <div className="landing-grid">
        <button
          type="button"
          className="landing-choice landing-choice--shorts"
          onClick={() => navigate('/shorts')}
        >
          <span className="landing-choice__label">Shorts</span>
        </button>
        <button
          type="button"
          className="landing-choice landing-choice--long"
          onClick={() => navigate('/long-videos')}
        >
          <span className="landing-choice__label">Long Videos</span>
        </button>
        <button
          type="button"
          className="landing-choice landing-choice--researcher"
          onClick={() => navigate('/youtube-researcher')}
        >
          <span className="landing-choice__label">YouTube Researcher</span>
        </button>
        <button
          type="button"
          className="landing-choice landing-choice--gallery"
          onClick={() => navigate('/gallery')}
        >
          <span className="landing-choice__label">Gallery</span>
        </button>
        <button
          type="button"
          className="landing-choice landing-choice--long12"
          onClick={() => navigate('/long-12-video-set')}
        >
          <span className="landing-choice__label">Long 12 Video Set</span>
        </button>
      </div>
    </div>
  );
}
