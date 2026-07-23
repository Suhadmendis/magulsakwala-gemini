import { useEffect, useState } from 'react';
import { fetchChannels, fetchChannelVideos } from './channelsClient.js';
import ResearchNote from '../../shared/ResearchNote.jsx';

const ROW_GRID = {
  display: 'grid',
  gridTemplateColumns: '1fr 48px 2fr 1.4fr 1fr 1fr 1fr 1fr 170px',
  gap: '0.75rem',
  alignItems: 'center',
};

export default function ChannelList() {
  const [channels, setChannels] = useState(null);
  const [error, setError] = useState(null);
  const [activeChannel, setActiveChannel] = useState(null);
  const [videos, setVideos] = useState(null);
  const [videosError, setVideosError] = useState(null);
  const [publishedSort, setPublishedSort] = useState('asc');
  const [hoverIdx, setHoverIdx] = useState(null);
  const [dateChannel, setDateChannel] = useState(null);
  const [dateVideos, setDateVideos] = useState(null);
  const [dateVideosError, setDateVideosError] = useState(null);

  useEffect(() => {
    fetchChannels()
      .then(setChannels)
      .catch((err) => setError(err.message ?? 'Failed to load channels'));
  }, []);

  const openVideos = (channel) => {
    setActiveChannel(channel);
    setVideos(null);
    setVideosError(null);
    setHoverIdx(null);
    fetchChannelVideos(channel.reference)
      .then(setVideos)
      .catch((err) => setVideosError(err.message ?? 'Failed to load videos'));
  };

  const closeVideos = () => {
    setActiveChannel(null);
    setVideos(null);
    setVideosError(null);
    setHoverIdx(null);
  };

  const togglePublishedSort = () => {
    setPublishedSort((dir) => (dir === 'desc' ? 'asc' : 'desc'));
  };

  const openUploadDates = (channel) => {
    setDateChannel(channel);
    setDateVideos(null);
    setDateVideosError(null);
    fetchChannelVideos(channel.reference)
      .then(setDateVideos)
      .catch((err) => setDateVideosError(err.message ?? 'Failed to load videos'));
  };

  const closeUploadDates = () => {
    setDateChannel(null);
    setDateVideos(null);
    setDateVideosError(null);
  };

  const dailyUploadCounts = (() => {
    if (!dateVideos || dateVideos.length === 0) return [];
    const dates = dateVideos
      .map((v) => (v.published_at ? new Date(v.published_at) : null))
      .filter(Boolean);
    if (dates.length === 0) return [];

    const counts = {};
    dates.forEach((d) => {
      const key = d.toISOString().slice(0, 10);
      counts[key] = (counts[key] ?? 0) + 1;
    });

    const minDate = new Date(Math.min(...dates.map((d) => d.getTime())));
    const cur = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());
    const today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const days = [];
    while (cur <= end) {
      const key = cur.toISOString().slice(0, 10);
      days.push({ date: key, count: counts[key] ?? 0 });
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  })();

  const uploadTimeline = (() => {
    const items = [];
    let gapDays = 0;
    dailyUploadCounts.forEach((day) => {
      if (day.count > 0) {
        if (gapDays > 0) {
          items.push({ type: 'gap', days: gapDays });
          gapDays = 0;
        }
        items.push({ type: 'day', date: day.date, count: day.count });
      } else {
        gapDays += 1;
      }
    });
    if (gapDays > 0) items.push({ type: 'gap', days: gapDays });
    return items;
  })();

  const sortedVideos = videos
    ? [...videos].sort((a, b) => {
        const aTime = a.published_at ? new Date(a.published_at).getTime() : 0;
        const bTime = b.published_at ? new Date(b.published_at).getTime() : 0;
        return publishedSort === 'desc' ? bTime - aTime : aTime - bTime;
      })
    : null;

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Channels</span>
        {channels && <span className="field-label__count">{channels.length} channels</span>}
      </div>

      <ResearchNote question="Which channels are in the tracked dataset, and how big is each one?">
        <p>
          Raw inventory of every channel this project pulls data from — every other tool
          (ML Insights, Comment Intelligence, Horoscope Demand, etc.) draws on the videos and
          comments belonging to the channels listed here.
        </p>
        <dl className="research-note__list">
          <dt>Subscribers / Views / Videos</dt>
          <dd>Totals as reported by the YouTube API at last sync — not live.</dd>
          <dt>Hidden</dt>
          <dd>Whether the channel has chosen to hide its subscriber count publicly.</dd>
        </dl>
      </ResearchNote>

      {error && <div className="alert">{error}</div>}

      {!error && !channels && <div className="script-empty">Loading...</div>}

      {channels && channels.length === 0 && <div className="script-empty">No channels yet.</div>}

      {channels && channels.length > 0 && (
        <div className="script-list">
          <div className="script-row" style={{ ...ROW_GRID, background: 'transparent', border: 'none' }}>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Ref</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Thumb</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Channel</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Handle</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Subscribers</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Views</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Videos</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }}>Hidden</span>
            <span className="script-row__topic" style={{ fontWeight: 600 }} />
          </div>
          {channels.map((channel) => (
            <div className="script-row" style={ROW_GRID} key={channel.id}>
              <span className="script-row__status">{channel.reference ?? '-'}</span>
              {channel.thumbnail_url ? (
                <img
                  src={channel.thumbnail_url}
                  alt=""
                  width={32}
                  height={32}
                  style={{ borderRadius: '50%' }}
                />
              ) : (
                <span className="script-row__status">-</span>
              )}
              <span className="script-row__topic">{channel.title ?? channel.handle}</span>
              <span className="script-row__status">{channel.handle ?? '-'}</span>
              <span className="script-row__status">{channel.subscriber_count ?? '-'}</span>
              <span className="script-row__status">{channel.view_count ?? '-'}</span>
              <span className="script-row__status">{channel.video_count ?? '-'}</span>
              <span className="script-row__status">
                {channel.hidden_subscriber_count === null
                  ? '-'
                  : channel.hidden_subscriber_count
                  ? 'Yes'
                  : 'No'}
              </span>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button type="button" className="chart-json-card__copy" onClick={() => openUploadDates(channel)}>
                  Upload Date
                </button>
                <button type="button" className="chart-json-card__copy" onClick={() => openVideos(channel)}>
                  Views
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeChannel && (
        <div className="modal-overlay" onClick={closeVideos}>
          <div className="modal modal--large" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2 className="modal__title">
                {activeChannel.title ?? activeChannel.handle} — Videos
              </h2>
              <button className="modal__close" onClick={closeVideos} aria-label="Close">
                ×
              </button>
            </div>
            <div className="modal__body">
              {videosError && <div className="alert">{videosError}</div>}
              {!videosError && !videos && <div className="script-empty">Loading...</div>}
              {videos && videos.length === 0 && (
                <div className="script-empty">No videos recorded for this channel.</div>
              )}
              {videos && videos.length > 0 && (() => {
                const maxLogViews = Math.max(
                  ...sortedVideos.map((v) => Math.log10((v.view_count || 0) + 1)),
                  1
                );
                const hovered = hoverIdx !== null ? sortedVideos[hoverIdx] : null;
                return (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                      <span
                        className="script-row__status"
                        style={{ cursor: 'pointer', userSelect: 'none' }}
                        onClick={togglePublishedSort}
                      >
                        {publishedSort === 'asc' ? 'Oldest → Newest' : 'Newest → Oldest'} {publishedSort === 'desc' ? '▼' : '▲'}
                      </span>
                    </div>

                    {(() => {
                      const barWidth = 4;
                      const barGap = 1;
                      const contentWidth = sortedVideos.length * (barWidth + barGap);
                      const tickInterval = Math.max(1, Math.ceil(sortedVideos.length / 40));

                      return (
                        <div style={{ position: 'relative', overflowX: 'auto', paddingTop: '3.5rem' }}>
                          {hovered && (
                            <div
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: `${hoverIdx * (barWidth + barGap)}px`,
                                transform: 'translateX(-50%)',
                                background: 'var(--ink-raised)',
                                border: '1px solid var(--line)',
                                borderRadius: '8px',
                                padding: '0.5rem 0.75rem',
                                width: '260px',
                                whiteSpace: 'normal',
                                boxShadow: '0 12px 24px -8px rgba(0, 0, 0, 0.6)',
                                zIndex: 1,
                                pointerEvents: 'none',
                              }}
                            >
                              <div style={{ color: '#f2ede6', fontSize: '0.8rem', fontWeight: 600 }}>
                                Video {hoverIdx + 1}: {hovered.title ?? 'Untitled'}
                              </div>
                              <div style={{ color: 'var(--muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
                                {(hovered.view_count ?? 0).toLocaleString()} views
                                {hovered.published_at ? ` · ${hovered.published_at.slice(0, 10)}` : ''}
                              </div>
                            </div>
                          )}

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'flex-end',
                              gap: `${barGap}px`,
                              height: '260px',
                              width: `${contentWidth}px`,
                              borderBottom: '1px solid var(--line)',
                            }}
                          >
                            {sortedVideos.map((video, i) => {
                              const logViews = Math.log10((video.view_count || 0) + 1);
                              const heightPct = Math.max((logViews / maxLogViews) * 100, 3);
                              return (
                                <div
                                  key={video.id}
                                  onMouseEnter={() => setHoverIdx(i)}
                                  onMouseLeave={() => setHoverIdx(null)}
                                  style={{
                                    flex: `0 0 ${barWidth}px`,
                                    height: `${heightPct}%`,
                                    background: hoverIdx === i ? 'var(--copper)' : 'var(--copper-dim)',
                                    borderRadius: '2px 2px 0 0',
                                    cursor: 'pointer',
                                    transition: 'background 0.15s',
                                  }}
                                />
                              );
                            })}
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              gap: `${barGap}px`,
                              width: `${contentWidth}px`,
                              marginTop: '0.4rem',
                            }}
                          >
                            {sortedVideos.map((_, i) => (
                              <span
                                key={i}
                                style={{
                                  flex: `0 0 ${barWidth}px`,
                                  textAlign: 'center',
                                  fontSize: '0.6rem',
                                  color: 'var(--muted)',
                                }}
                              >
                                {i % tickInterval === 0 ? i + 1 : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {dateChannel && (
        <div className="modal-overlay" onClick={closeUploadDates}>
          <div className="modal modal--large" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2 className="modal__title">
                {dateChannel.title ?? dateChannel.handle} — Upload Dates
              </h2>
              <button className="modal__close" onClick={closeUploadDates} aria-label="Close">
                ×
              </button>
            </div>
            <div className="modal__body">
              {dateVideosError && <div className="alert">{dateVideosError}</div>}
              {!dateVideosError && !dateVideos && <div className="script-empty">Loading...</div>}
              {dateVideos && dateVideos.length === 0 && (
                <div className="script-empty">No videos recorded for this channel.</div>
              )}
              {dateVideos && dateVideos.length > 0 && (
                <div style={{ maxHeight: '480px', overflowY: 'auto' }}>
                  {uploadTimeline.map((item, i) =>
                    item.type === 'gap' ? (
                      <div
                        key={`gap-${i}`}
                        style={{
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          padding: '0.4rem 0.6rem',
                          borderBottom: '1px solid var(--line)',
                        }}
                      >
                        <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontStyle: 'italic' }}>
                          — {item.days} day{item.days > 1 ? 's' : ''} no upload —
                        </span>
                      </div>
                    ) : (
                      <div
                        key={item.date}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.4rem 0.6rem',
                          borderBottom: '1px solid var(--line)',
                          background: 'var(--ink-raised)',
                        }}
                      >
                        <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{item.date}</span>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--copper)' }}>
                          {item.count} upload{item.count > 1 ? 's' : ''}
                        </span>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
