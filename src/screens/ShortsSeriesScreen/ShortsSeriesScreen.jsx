import { useNavigate } from 'react-router-dom';

const SERIES = [{ id: 'graha-rahas', label: 'Graha Rahas' }];

export default function ShortsSeriesScreen() {
  const navigate = useNavigate();

  return (
    <div className="shorts-series-shell">
      <ul className="shorts-series-list">
        {SERIES.map((series) => (
          <li key={series.id}>
            <button
              type="button"
              className="shorts-series-item"
              onClick={() => navigate(`/shorts/${series.id}`)}
            >
              {series.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
