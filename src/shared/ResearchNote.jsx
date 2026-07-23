import { useState } from 'react';

export default function ResearchNote({ question, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="research-note">
      <button type="button" className="research-note__toggle" onClick={() => setOpen((v) => !v)}>
        <span className="research-note__question">
          <span className="research-note__question-label">This report answers</span>
          {question}
        </span>
        <span className="research-note__chevron">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="research-note__body">{children}</div>}
    </div>
  );
}
