import { useNavigate } from 'react-router-dom';

const SECTIONS = [
  { key: 'feed-content', label: 'Feed Content', path: '/short-videos' },
  { key: 'video-production', label: 'Video Production', path: '/video-production' },
];

export default function SectionTabs({ active }) {
  const navigate = useNavigate();

  return (
    <div className="section-tabs">
      {SECTIONS.map((section) => (
        <button
          key={section.key}
          type="button"
          className={`section-tabs__tab${active === section.key ? ' section-tabs__tab--active' : ''}`}
          disabled={!section.path}
          onClick={() => section.path && navigate(section.path)}
        >
          {section.label}
        </button>
      ))}
    </div>
  );
}
