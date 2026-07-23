import { useEffect, useMemo, useRef, useState } from 'react';
import ShortsList from '../../features/shorts/ShortsList.jsx';
import ShortDetail from '../../features/shorts/ShortDetail.jsx';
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

export default function ShortVideosScreen() {
  const [shorts, setShorts] = useState(null);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const cardRefs = useRef({});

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

  function handleSelect(short) {
    setSelectedId(short.id);
    cardRefs.current[short.id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSaved(updated) {
    setShorts((current) => (current ?? []).map((s) => (s.id === updated.id ? { ...s, ...updated } : s)));
  }

  return (
    <div className="dashboard-shell">
      <SectionTabs active="feed-content" />
      <div className="short-videos">
        <div className="short-videos__sidebar">
          <ShortsList
            allShorts={shorts}
            visibleShorts={visibleShorts}
            error={error}
            dates={dates}
            selectedDate={selectedDate}
            onPrevDate={() => setSelectedDate(dates[dateIndex - 1])}
            onNextDate={() => setSelectedDate(dates[dateIndex + 1])}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        </div>
        <div className="short-videos__detail">
          {visibleShorts.map((short) => (
            <div key={short.id} ref={(el) => (cardRefs.current[short.id] = el)}>
              <ShortDetail short={short} onSaved={handleSaved} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
