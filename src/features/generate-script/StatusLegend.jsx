const STATUS_INFO = [
  { status: 'pending', meaning: 'New topic, not reviewed yet. No action available.' },
  { status: 'reviewed', meaning: 'Approved for script generation. Generate button active.' },
  { status: 'drafted', meaning: 'Script/video generated from this topic (video sits in yt_videos as draft).' },
  { status: 'posted', meaning: "Linked video went live on YouTube." },
  { status: 'returned', meaning: 'Sent back for rework — not ready for script generation.' },
  { status: 'transferred', meaning: 'Handed off to a different reference/person, not consumed here.' },
];

export default function StatusLegend() {
  return (
    <div className="script-panel status-legend">
      <div className="field-label">
        <span>Status guide</span>
      </div>
      <div className="script-list">
        {STATUS_INFO.map(({ status, meaning }) => (
          <div key={status} className="script-row">
            <span className="script-row__status">{status}</span>
            <span className="script-row__topic">{meaning}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
