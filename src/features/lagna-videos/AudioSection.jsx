import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { updateLagnaVideo } from './lagnaVideosClient.js';
import { generateVideo } from '../create-video/videoClient.js';
import { generateSpeech, formatTime } from '../generate-audio/ttsClient.js';
import { saveAudio } from '../generate-audio/audioClient.js';

const TTS_SETTINGS = { voice: 'Charon', audioProfile: '', style: 'Calm', pace: 'Slow', accent: 'Indian' };

const AudioSection = forwardRef(function AudioSection({ video, script, onSaved }, ref) {
  const [audioUrl, setAudioUrl] = useState(null);
  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  function generate() {
    setError(null);
    if (!script?.trim()) {
      const err = new Error('Content is empty - nothing to narrate');
      setError(err.message);
      return Promise.reject(err);
    }

    return generateSpeech(script, TTS_SETTINGS)
      .then((blob) => {
        setAudioUrl(URL.createObjectURL(blob));
        return saveAudio(video.reference, blob, 'script', true);
      })
      .then(({ audio_file_name }) => {
        return updateLagnaVideo(video.reference, { audio_file_name }).then(({ updated_at }) =>
          onSaved({ id: video.id, audio_file_name, updated_at })
        );
      })
      .then(() => generateVideo(video.reference))
      .then(({ video_file_name }) => {
        return updateLagnaVideo(video.reference, { video_file_name }).then(({ updated_at }) =>
          onSaved({ id: video.id, video_file_name, updated_at })
        );
      })
      .catch((err) => {
        setError(err.message);
        throw err;
      });
  }

  useImperativeHandle(ref, () => ({ generate }));

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) audio.pause();
    else audio.play();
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

  return (
    <div className="long12-audio">
      <button
        type="button"
        className="long12-audio__play"
        onClick={togglePlayback}
        disabled={!audioUrl}
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? '❚❚' : '▶'}
      </button>
      <span className="long12-audio__time">{formatTime(currentTime)}</span>
      <input
        className="long12-audio__seek"
        type="range"
        min={0}
        max={duration || 0}
        step={0.01}
        value={currentTime}
        onChange={handleSeek}
        disabled={!audioUrl}
      />
      {audioUrl && (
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
      )}
      {error && <div className="script-empty">{error}</div>}
    </div>
  );
});

export default AudioSection;
