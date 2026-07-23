import { useEffect, useMemo, useState } from 'react';
import { fetchShorts } from '../../features/shorts/shortsClient.js';
import SectionTabs from '../../shared/SectionTabs.jsx';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function defaultDate(shorts) {
  const dates = [...new Set((shorts ?? []).map((short) => short.date).filter(Boolean))].sort();
  if (dates.length === 0) return null;

  const today = todayIso();
  if (dates.includes(today)) return today;

  const past = dates.filter((date) => date < today);
  return past.length > 0 ? past[past.length - 1] : dates[0];
}

export default function VideoProductionScreen() {
  const [shorts, setShorts] = useState(null);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    fetchShorts()
      .then((data) => {
        setShorts(data);
        setSelectedDate((current) => current ?? defaultDate(data));
      })
      .catch((err) => setError(err.message ?? 'Failed to load shorts'));
  }, []);

  const dates = useMemo(
    () => [...new Set((shorts ?? []).map((short) => short.date).filter(Boolean))].sort(),
    [shorts]
  );

  const visibleShorts = useMemo(
    () => (shorts ?? []).filter((short) => short.date === selectedDate),
    [shorts, selectedDate]
  );

  const dateIndex = dates.indexOf(selectedDate);

  return (
    <div className="dashboard-shell">
      <SectionTabs active="video-production" />
      <div className="video-production-datebar">
        <div className="date-nav date-nav--lg">
          <button
            type="button"
            className="date-nav__arrow"
            disabled={dateIndex <= 0}
            onClick={() => setSelectedDate(dates[dateIndex - 1])}
          >
            ◁
          </button>
          <span className="date-nav__value">{selectedDate ?? '—'}</span>
          <button
            type="button"
            className="date-nav__arrow"
            disabled={dateIndex === -1 || dateIndex >= dates.length - 1}
            onClick={() => setSelectedDate(dates[dateIndex + 1])}
          >
            ▷
          </button>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}
      {!error && !shorts && <div className="script-empty">Loading...</div>}
      {shorts && visibleShorts.length === 0 && (
        <div className="script-empty">No videos for this date.</div>
      )}

      <div className="short-videos__detail">
        {visibleShorts.map((short) => (
          <div key={short.id} className="detail-toolbar">
            <div className="detail-cards">
              <div className="detail-card detail-card--info">
                <span className="detail-card__label">Info</span>
                <div className="detail-card__body">
                  <div className="detail-card__row">
                    <span className="detail-card__key">Lagna</span>
                    <span>{short.lagna}</span>
                  </div>
                  <div className="detail-card__row">
                    <span className="detail-card__key">Date</span>
                    <span>{short.date ?? '—'}</span>
                  </div>
                  <div className="detail-card__row">
                    <span className="detail-card__key">Status</span>
                    <span>{short.status}</span>
                  </div>
                </div>
              </div>

              <div className="detail-card" />
              <div className="detail-card" />
              <div className="detail-card" />
              <div className="detail-card" />
              <div className="detail-card" />
              <div className="detail-card" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
