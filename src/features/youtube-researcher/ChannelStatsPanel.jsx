import { useState } from 'react';
import { fetchChannelStats } from './youtubeClient.js';

export default function ChannelStatsPanel() {
  const [handle, setHandle] = useState('');
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!handle.trim()) return;
    setLoading(true);
    setError(null);
    setStats(null);
    try {
      setStats(await fetchChannelStats(handle.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Channel Stats</span>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="text"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="@handle"
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Loading...' : 'Search'}
        </button>
      </form>

      {error && <div className="alert">{error}</div>}

      {stats && (
        <div className="script-list" style={{ marginTop: '1rem' }}>
          <div className="script-row">
            <span className="script-row__topic">Channel</span>
            <span className="script-row__status">{stats.title}</span>
          </div>
          <div className="script-row">
            <span className="script-row__topic">Subscribers</span>
            <span className="script-row__status">{stats.subscriberCount}</span>
          </div>
          <div className="script-row">
            <span className="script-row__topic">Views</span>
            <span className="script-row__status">{stats.viewCount}</span>
          </div>
          <div className="script-row">
            <span className="script-row__topic">Videos</span>
            <span className="script-row__status">{stats.videoCount}</span>
          </div>
        </div>
      )}
    </div>
  );
}
