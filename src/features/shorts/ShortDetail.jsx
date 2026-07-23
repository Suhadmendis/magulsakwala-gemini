import { Fragment, useEffect, useState } from 'react';
import { fetchTransitByDate, fetchLagnaMapping, updateShortContent } from './shortsClient.js';
import { buildChartPayload } from './buildChartPayload.js';

export default function ShortDetail({ short, onSaved }) {
  const [transit, setTransit] = useState(null);
  const [lagnaMapping, setLagnaMapping] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [transitModalOpen, setTransitModalOpen] = useState(false);
  const [contentDraft, setContentDraft] = useState('');
  const [saveState, setSaveState] = useState('idle');

  useEffect(() => {
    setContentDraft(short?.content ?? '');
    setSaveState('idle');
  }, [short?.id]);

  useEffect(() => {
    if (!short?.date || !short?.lagna) {
      setTransit(null);
      setLagnaMapping(null);
      setError(null);
      return;
    }
    setTransit(null);
    setLagnaMapping(null);
    setError(null);
    Promise.all([fetchTransitByDate(short.date), fetchLagnaMapping(short.lagna)])
      .then(([transitRows, mappingRows]) => {
        setTransit(transitRows);
        setLagnaMapping(mappingRows);
      })
      .catch((err) => setError(err.message ?? 'Failed to load chart data'));
  }, [short?.date, short?.lagna]);

  if (!short) {
    return <div className="script-empty">Select a short to view details.</div>;
  }

  const chartPayload = transit && lagnaMapping ? buildChartPayload(short, transit, lagnaMapping) : null;

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(chartPayload, null, 2)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const handleSaveContent = () => {
    setSaveState('saving');
    updateShortContent(short.id, contentDraft)
      .then((updated) => {
        setSaveState('saved');
        onSaved?.({ ...short, content: contentDraft, status: updated.status });
        setTimeout(() => setSaveState('idle'), 1500);
      })
      .catch((err) => {
        setSaveState('idle');
        setError(err.message ?? 'Failed to save content');
      });
  };

  const transitTable = transit && transit.length > 0 && (
    <div className="transit-table">
      <span className="transit-table__cell transit-table__cell--head">Planet</span>
      <span className="transit-table__cell transit-table__cell--head">Rashi</span>
      <span className="transit-table__cell transit-table__cell--head">Nakshatra</span>
      <span className="transit-table__cell transit-table__cell--head">Pada</span>
      <span className="transit-table__cell transit-table__cell--head">Degree</span>
      {transit.map((row) => (
        <Fragment key={row.id}>
          <span className="transit-table__cell">{row.planet}</span>
          <span className="transit-table__cell">{row.rashi}</span>
          <span className="transit-table__cell">{row.nakshatra}</span>
          <span className="transit-table__cell">{row.pada}</span>
          <span className="transit-table__cell">{row.degree_in_sign}°</span>
        </Fragment>
      ))}
    </div>
  );

  return (
    <div className="short-detail">
      <div className="detail-toolbar">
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

          <div className="detail-card detail-card--compact">
            <span className="detail-card__label">Chart JSON</span>
            <div className="detail-card__body detail-card__body--actions">
              {!short.date && <span className="detail-card__hint">No date set</span>}
              {short.date && !error && !chartPayload && <span className="detail-card__hint">Loading...</span>}
              {chartPayload && (
                <>
                  <button type="button" className="chart-json-card__copy" onClick={() => setJsonModalOpen(true)}>
                    View
                  </button>
                  <button type="button" className="chart-json-card__copy" onClick={handleCopy}>
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="detail-card detail-card--compact">
            <span className="detail-card__label">Transit</span>
            <div className="detail-card__body detail-card__body--actions">
              {!short.date && <span className="detail-card__hint">No date set</span>}
              {short.date && !error && !transit && <span className="detail-card__hint">Loading...</span>}
              {transit && (
                <button type="button" className="chart-json-card__copy" onClick={() => setTransitModalOpen(true)}>
                  View
                </button>
              )}
            </div>
          </div>

          <div className="detail-card detail-card--content">
            <span className="detail-card__label">Content</span>
            <textarea
              className="short-content__textarea short-content__textarea--card"
              value={contentDraft}
              onChange={(e) => setContentDraft(e.target.value)}
              placeholder="Write the content for this short..."
            />
          </div>
        </div>

        <button
          type="button"
          className="detail-toolbar__save"
          onClick={handleSaveContent}
          disabled={saveState === 'saving'}
        >
          {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'Saved' : 'Save'}
        </button>
      </div>

      {error && <div className="alert">{error}</div>}

      {jsonModalOpen && chartPayload && (
        <div className="modal-overlay" onClick={() => setJsonModalOpen(false)}>
          <div className="modal modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2 className="modal__title">Chart JSON</h2>
              <button className="modal__close" onClick={() => setJsonModalOpen(false)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="modal__body">
              <div className="chart-json-card">
                <div className="chart-json-card__header">
                  <span>Chart JSON</span>
                  <div className="chart-json-card__header-right">
                    <span className="chart-json-card__badge">{transit.length} planets</span>
                    <button type="button" className="chart-json-card__copy" onClick={handleCopy}>
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <textarea
                  className="short-chart__textarea"
                  readOnly
                  value={JSON.stringify(chartPayload, null, 2)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {transitModalOpen && transit && (
        <div className="modal-overlay" onClick={() => setTransitModalOpen(false)}>
          <div className="modal modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2 className="modal__title">Transit ({short.date})</h2>
              <button className="modal__close" onClick={() => setTransitModalOpen(false)} aria-label="Close">
                ×
              </button>
            </div>
            <div className="modal__body">
              {transit.length === 0 && <div className="script-empty">No transit data for this date.</div>}
              {transitTable}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
