import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
  { id: 'transits', label: 'Transits', path: '/short-videos' },
  { id: 'daily-uploads', label: 'Daily uploads', path: '/shorts/graha-rahas/daily-uploads' },
  { id: 'custom-uploads', label: 'Custom uploads', path: '/shorts/graha-rahas/custom-uploads' },
];

export default function GrahaRahasScreen() {
  const navigate = useNavigate();

  return (
    <div className="shorts-series-shell">
      <ul className="shorts-series-list">
        {CATEGORIES.map((category) => (
          <li key={category.id}>
            <button
              type="button"
              className="shorts-series-item"
              onClick={() => navigate(category.path)}
            >
              {category.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
