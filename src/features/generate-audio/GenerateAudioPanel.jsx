import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { generateSpeech, formatTime } from './ttsClient.js';
import { saveAudio } from './audioClient.js';
import { getWaveformPeaks } from './waveform.js';
import SpeakerSettings from '../voice-settings/SpeakerSettings.jsx';
import { VOICES } from '../voice-settings/voices.js';

const BARS_PER_SECTION = 8;
const IDLE_BARS = Array.from({ length: BARS_PER_SECTION });

const SECTIONS = [
  { key: 'hook', label: 'Hook', rows: 2 },
  { key: 'intro', label: 'Intro', rows: 2 },
  { key: 'script', label: 'Body', rows: 6 },
  { key: 'ending', label: 'Ending', rows: 2 },
  { key: 'comment_cta', label: 'Comment CTA', rows: 2 },
];

const GenerateAudioPanel = forwardRef(function GenerateAudioPanel({ proceedVideo, onStatusChange }, ref) {
  const [texts, setTexts] = useState({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState({
    voice: 'Charon',
    audioProfile: '',
    style: 'Calm',
    pace: 'Slow',
    accent: 'Indian',
  });
  const [audioUrl, setAudioUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sectionStatus, setSectionStatus] = useState({});
  const [sectionPeaks, setSectionPeaks] = useState({});
  const [sectionProgress, setSectionProgress] = useState({});
  const [error, setError] = useState(null);
  const [savedFileName, setSavedFileName] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  const selectedVoice = VOICES.find((v) => v.name === settings.voice);

  useEffect(() => {
    if (!proceedVideo) return;
    setTexts(Object.fromEntries(SECTIONS.map(({ key }) => [key, proceedVideo[key] ?? ''])));
    setSectionStatus({});
    setSectionPeaks({});
    setSectionProgress({});
    setSettings((prev) => ({
      ...prev,
      voice: proceedVideo.voice ?? prev.voice,
      style: proceedVideo.style ?? prev.style,
      pace: proceedVideo.pace ?? prev.pace,
      accent: proceedVideo.accent ?? prev.accent,
    }));
    onStatusChange?.('active');
  }, [proceedVideo]);

  async function handleGenerate() {
    const activeSections = SECTIONS.filter(({ key }) => texts[key]?.trim());
    if (!activeSections.length || loading) return;

    setLoading(true);
    setError(null);
    setSaveError(null);
    setSavedFileName(null);
    setIsPlaying(false);
    setSectionStatus(Object.fromEntries(activeSections.map(({ key }) => [key, 'pending'])));
    setSectionPeaks({});
    setSectionProgress({});
    onStatusChange?.('active');

    let currentKey = null;
    try {
      for (let i = 0; i < activeSections.length; i += 1) {
        const { key } = activeSections[i];
        currentKey = key;
        const isLast = i === activeSections.length - 1;

        setSectionStatus((prev) => ({ ...prev, [key]: 'active' }));

        const blob = await generateSpeech(texts[key], settings, (done, total) => {
          setSectionProgress((prev) => ({ ...prev, [key]: { done, total } }));
        });
        setAudioUrl(URL.createObjectURL(blob));
        const peaks = await getWaveformPeaks(blob, BARS_PER_SECTION);
        setSectionPeaks((prev) => ({ ...prev, [key]: peaks }));

        if (proceedVideo?.reference) {
          try {
            const { audio_file_name } = await saveAudio(proceedVideo.reference, blob, key, isLast);
            setSavedFileName(audio_file_name);
          } catch (err) {
            setSaveError(err.message ?? 'Failed to save audio');
          }
        }

        setSectionStatus((prev) => ({ ...prev, [key]: 'done' }));
      }

      onStatusChange?.('done');
    } catch (err) {
      setError(err.message ?? 'Failed to generate speech');
      if (currentKey) setSectionStatus((prev) => ({ ...prev, [currentKey]: 'error' }));
      onStatusChange?.('error');
    } finally {
      setLoading(false);
    }
  }

  useImperativeHandle(ref, () => ({ generate: handleGenerate }));

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
  }

  function handleSeek(e) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Number(e.target.value);
    setCurrentTime(audio.currentTime);
  }

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const hasAnyText = Boolean(texts.hook?.trim());

  return (
    <div className="console">
      <header className="console__header">
        <div className="brand">
          <span className="brand__mark" />
          Gemini Voice Studio
        </div>
      </header>

      <div className="panel">
        {SECTIONS.map(({ key, label, rows }) => (
          <div key={key}>
            <div className="field-label">
              <span>{label}</span>
              <span className="field-label__count">
                {sectionStatus[key] === 'active' && sectionProgress[key]
                  ? `chunk ${sectionProgress[key].done}/${sectionProgress[key].total} · `
                  : sectionStatus[key]
                    ? `${sectionStatus[key]} · `
                    : ''}
                {(texts[key] ?? '').length} chars
              </span>
            </div>
            <textarea
              className="textarea"
              value={texts[key] ?? ''}
              onChange={(e) => setTexts((prev) => ({ ...prev, [key]: e.target.value }))}
              placeholder={`${label}...`}
              rows={rows}
            />
          </div>
        ))}

        <div className="control-row">
          <button className="voice-trigger" onClick={() => setSettingsOpen(true)}>
            <span>
              <span className="voice-trigger__label">Voice</span>
              <span className="voice-trigger__value">{settings.voice}</span>{' '}
              <span className="voice-trigger__tag">{selectedVoice?.tag}</span>
            </span>
            <span className="voice-trigger__chevron">⌄</span>
          </button>

          <button
            className={`btn-record${loading ? ' btn-record--busy' : ''}`}
            onClick={handleGenerate}
            disabled={loading || !hasAnyText}
          >
            <span className="btn-record__dot" />
            {loading ? 'Generating' : 'Generate'}
          </button>
        </div>

        {error && <div className="alert">{error}</div>}
      </div>

      <div className="panel">
        <div className="monitor__label field-label">
          <span>Monitor</span>
          {audioUrl && <span className="field-label__count">{formatTime(duration)}</span>}
        </div>

        {savedFileName && <div className="field-label__count">Saved as {savedFileName}</div>}
        {saveError && <div className="alert">{saveError}</div>}

        <div className="bars-groups">
          {SECTIONS.map(({ key, label }) => {
            const status = sectionStatus[key]; // undefined | 'pending' | 'active' | 'done' | 'error'
            const peaks = sectionPeaks[key];
            const visualState = status === 'active' ? 'busy' : status === 'done' ? 'ready' : status === 'error' ? 'error' : 'idle';

            return (
              <div className={`bars bars--segment bars--${visualState}`} key={key} title={label}>
                {(peaks ?? IDLE_BARS).map((peak, i) => (
                  <span
                    key={i}
                    className="bars__bar"
                    style={
                      visualState === 'ready' && peaks
                        ? { height: `${Math.round(peak * 100)}%` }
                        : { animationDelay: `${(i % 12) * 0.08}s` }
                    }
                  />
                ))}
              </div>
            );
          })}
        </div>

        {audioUrl && (
          <div className="transport">
            <button className="transport__play" onClick={togglePlayback} aria-label={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? '❚❚' : '▶'}
            </button>
            <span className="transport__time">{formatTime(currentTime)}</span>
            <input
              className="transport__seek"
              type="range"
              min={0}
              max={duration || 0}
              step={0.01}
              value={currentTime}
              onChange={handleSeek}
            />
            <a className="btn-download" href={audioUrl} download={savedFileName ?? 'speech.wav'}>
              ⭳ Download
            </a>
            <audio
              ref={audioRef}
              src={audioUrl}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onLoadedMetadata={(e) => setDuration(e.target.duration)}
              onTimeUpdate={(e) => setCurrentTime(e.target.currentTime)}
              style={{ display: 'none' }}
            />
          </div>
        )}
      </div>

      {settingsOpen && (
        <SpeakerSettings settings={settings} onChange={setSettings} onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
});

export default GenerateAudioPanel;
