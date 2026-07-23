import { useEffect, useState } from 'react';
import { updateVideo } from './allVideosClient.js';
import { fetchPersons } from '../voice-settings/personsClient.js';

const STATUS_OPTIONS = ['pending', 'script_ready', 'audio_ready', 'thumbnail_ready', 'video_ready', 'posted'];

const EMPTY_FORM = {
  reference: '',
  title: '',
  description: '',
  script: '',
  hook: '',
  intro: '',
  ending: '',
  comment_cta: '',
  person_ref: '',
  youtube_account_ref: '',
  status: 'pending',
  posted: false,
};

function toForm(video) {
  return {
    reference: video.reference ?? '',
    title: video.title ?? '',
    description: video.description ?? '',
    script: video.script ?? '',
    hook: video.hook ?? '',
    intro: video.intro ?? '',
    ending: video.ending ?? '',
    comment_cta: video.comment_cta ?? '',
    person_ref: video.person_ref ?? '',
    youtube_account_ref: video.youtube_account_ref ?? '',
    status: video.status ?? 'pending',
    posted: !!video.posted,
  };
}

export default function VideoEditForm({ video, onSaved }) {
  const [form, setForm] = useState(video ? toForm(video) : EMPTY_FORM);
  const [persons, setPersons] = useState([]);
  const [personsError, setPersonsError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchPersons()
      .then(setPersons)
      .catch((err) => setPersonsError(err.message ?? 'Failed to load persons'));
  }, []);

  useEffect(() => {
    setForm(video ? toForm(video) : EMPTY_FORM);
    setSaved(false);
    setError(null);
  }, [video]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSaved(false);
    try {
      await updateVideo({
        ...form,
        person_ref: form.person_ref || null,
        youtube_account_ref: form.youtube_account_ref || null,
      });
      setSaved(true);
      onSaved?.();
    } catch (err) {
      setError(err.message ?? 'Failed to save video');
    } finally {
      setSubmitting(false);
    }
  }

  if (!video) {
    return <div className="script-empty">Select a video from the list to load its content.</div>;
  }

  return (
    <form className="new-video-form" onSubmit={handleSubmit}>
      <div className="field-label">
        <span>Editing {form.reference}</span>
      </div>

      {error && <div className="alert">{error}</div>}
      {saved && <div className="alert alert--success">Saved.</div>}

      <label className="field">
        <span className="field__label">Title</span>
        <input
          className="text-input"
          value={form.title}
          onChange={(e) => updateField('title', e.target.value)}
          placeholder="Video title"
        />
      </label>

      <label className="field">
        <span className="field__label">Description</span>
        <textarea
          className="textarea"
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
          placeholder="Video description"
        />
      </label>

      <label className="field">
        <span className="field__label">Script</span>
        <textarea
          className="textarea"
          value={form.script}
          onChange={(e) => updateField('script', e.target.value)}
          placeholder="Video script"
        />
      </label>

      <label className="field">
        <span className="field__label">Hook</span>
        <textarea
          className="textarea"
          value={form.hook}
          onChange={(e) => updateField('hook', e.target.value)}
        />
      </label>

      <label className="field">
        <span className="field__label">Intro</span>
        <textarea
          className="textarea"
          value={form.intro}
          onChange={(e) => updateField('intro', e.target.value)}
        />
      </label>

      <label className="field">
        <span className="field__label">Ending</span>
        <textarea
          className="textarea"
          value={form.ending}
          onChange={(e) => updateField('ending', e.target.value)}
        />
      </label>

      <label className="field">
        <span className="field__label">Comment CTA</span>
        <textarea
          className="textarea"
          value={form.comment_cta}
          onChange={(e) => updateField('comment_cta', e.target.value)}
        />
      </label>

      <label className="field">
        <span className="field__label">Person</span>
        <select
          className="text-input"
          value={form.person_ref}
          onChange={(e) => updateField('person_ref', e.target.value)}
        >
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
          value={form.youtube_account_ref}
          onChange={(e) => updateField('youtube_account_ref', e.target.value)}
          placeholder="Optional"
        />
      </label>

      <label className="field">
        <span className="field__label">Status</span>
        <select className="text-input" value={form.status} onChange={(e) => updateField('status', e.target.value)}>
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <label className="field field--row">
        <input type="checkbox" checked={form.posted} onChange={(e) => updateField('posted', e.target.checked)} />
        <span className="field__label">Posted</span>
      </label>

      <button type="submit" className="btn-record" disabled={submitting}>
        {submitting ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}
