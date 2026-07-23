import { useNavigate } from 'react-router-dom';

const NAV_ITEMS = [
  { key: 'home', label: 'Home', path: '/long-videos' },
  { key: 'post', label: 'Post', path: '/new-video' },
  { key: 'topics', label: 'Topics', path: '/generate-script' },
  { key: 'videos', label: 'All Videos', path: '/videos' },
  { key: 'thumbnail', label: 'Thumbnail', path: '/thumbnail-view' },
];

export default function AppTopBar({ active, children }) {
  const navigate = useNavigate();

  return (
    <div className="dashboard-topbar">
      {children}
      <div className="app-topbar__nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`btn-post${active === item.key ? ' btn-post--active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
