import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createVideo } from './newVideoClient.js';
import { fetchPersons } from '../voice-settings/personsClient.js';

const STATUS_OPTIONS = ['pending', 'script_ready', 'audio_ready', 'thumbnail_ready', 'video_ready', 'posted'];

export default function NewVideoForm() {
  const [reference, setReference] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [script, setScript] = useState('');
  const [personRef, setPersonRef] = useState('');
  const [youtubeAccountRef, setYoutubeAccountRef] = useState('');
  const [status, setStatus] = useState('pending');
  const [posted, setPosted] = useState(false);

  const [persons, setPersons] = useState([]);
  const [personsError, setPersonsError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPersons()
      .then(setPersons)
      .catch((err) => setPersonsError(err.message ?? 'Failed to load persons'));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createVideo({
        reference,
        title,
        description,
        script,
        person_ref: personRef || null,
        youtube_account_ref: youtubeAccountRef || null,
        status,
        posted,
      });
      navigate('/long-videos');
    } catch (err) {
      setError(err.message ?? 'Failed to create video');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="new-video-form" onSubmit={handleSubmit}>
      <div className="field-label">
        <span>New Video</span>
      </div>

      {error && <div className="alert">{error}</div>}

      <label className="field">
        <span className="field__label">Reference</span>
        <input
          className="text-input"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="REF-1001"
          required
        />
      </label>

      <label className="field">
        <span className="field__label">Title</span>
        <input
          className="text-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Video title"
        />
      </label>

      <label className="field">
        <span className="field__label">Description</span>
        <textarea
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Video description"
        />
      </label>

      <label className="field">
        <span className="field__label">Script</span>
        <textarea
          className="textarea"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Video script"
        />
      </label>

      <label className="field">
        <span className="field__label">Person</span>
        <select className="text-input" value={personRef} onChange={(e) => setPersonRef(e.target.value)}>
          <option value="">— none —</option>
          {persons.map((person) => (
            <option key={person.id} value={person.reference}>
              {person.name ?? person.reference}
            </option>
          ))}
        </select>
        {personsError && <span className="alert">{personsError}</span>}
      </label>

      <label className="field">
        <span className="field__label">YouTube Account Ref</span>
        <input
          className="text-input"
          value={youtubeAccountRef}
          onChange={(e) => setYoutubeAccountRef(e.target.value)}
          placeholder="Optional"
        />
      </label>

      <label className="field">
        <span className="field__label">Status</span>
        <select className="text-input" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <label className="field field--row">
        <input type="checkbox" checked={posted} onChange={(e) => setPosted(e.target.checked)} />
        <span className="field__label">Posted</span>
      </label>

      <button type="submit" className="btn-record" disabled={submitting}>
        {submitting ? 'Creating...' : 'Create Video'}
      </button>
    </form>
  );
}
