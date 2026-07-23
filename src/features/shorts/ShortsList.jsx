export default function ShortsList({
  allShorts,
  visibleShorts,
  error,
  dates,
  selectedDate,
  onPrevDate,
  onNextDate,
  selectedId,
  onSelect,
}) {
  const dateIndex = dates.indexOf(selectedDate);

  return (
    <div className="script-panel">
      {dates.length > 0 && (
        <div className="date-nav">
          <button
            type="button"
            className="date-nav__arrow"
            disabled={dateIndex <= 0}
            onClick={onPrevDate}
          >
            ◁
          </button>
          <span className="date-nav__value">{selectedDate}</span>
          <button
            type="button"
            className="date-nav__arrow"
            disabled={dateIndex === -1 || dateIndex >= dates.length - 1}
            onClick={onNextDate}
          >
            ▷
          </button>
        </div>
      )}

      <div className="field-label">
        <span>Shorts</span>
        {allShorts && <span className="field-label__count">{visibleShorts.length} shorts</span>}
      </div>

      {error && <div className="alert">{error}</div>}

      {!error && !allShorts && <div className="script-empty">Loading...</div>}

      {allShorts && allShorts.length > 0 && visibleShorts.length === 0 && (
        <div className="script-empty">No shorts for this date.</div>
      )}

      {allShorts && allShorts.length === 0 && <div className="script-empty">No shorts yet.</div>}

      {visibleShorts.length > 0 && (
        <div className="script-list">
          {visibleShorts.map((short) => (
            <button
              type="button"
              key={short.id}
              className={`script-row script-row--clickable${
                short.id === selectedId ? ' script-row--selected' : ''
              }`}
              onClick={() => onSelect(short)}
            >
              <span className="script-row__topic">{short.lagna}</span>
              <span className="script-row__status">{short.status}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
