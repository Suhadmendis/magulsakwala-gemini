import { useEffect, useState } from 'react';
import { fetchPersons } from './personsClient.js';

export default function SpeakerSettings({ settings, onChange, onClose }) {
  const [persons, setPersons] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPersons()
      .then(setPersons)
      .catch((err) => setError(err.message ?? 'Failed to load persons'));
  }, []);

  function selectPerson(person) {
    onChange({
      ...settings,
      voice: person.voice,
      style: person.style,
      pace: person.pace,
      accent: person.accent,
    });
  }

  function isSelected(person) {
    return (
      settings.voice === person.voice &&
      settings.style === person.style &&
      settings.pace === person.pace &&
      settings.accent === person.accent
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2 className="modal__title">Speaker settings</h2>
          <button className="modal__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="modal__body">
          <div className="field-label">
            <span>Persons</span>
            {persons && <span className="field-label__count">{persons.length}</span>}
          </div>

          {error && <div className="alert">{error}</div>}
          {!error && !persons && <div className="script-empty">Loading...</div>}
          {persons && persons.length === 0 && <div className="script-empty">No persons yet.</div>}

          {persons && persons.length > 0 && (
            <div className="voice-grid">
              {persons.map((person) => (
                <div
                  key={person.id}
                  className={`voice-card${isSelected(person) ? ' voice-card--active' : ''}`}
                  onClick={() => selectPerson(person)}
                >
                  <span className="voice-card__name">{person.name}</span>
                  <span className="voice-card__tag">
                    {person.voice} · {person.style} · {person.pace} · {person.accent}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
