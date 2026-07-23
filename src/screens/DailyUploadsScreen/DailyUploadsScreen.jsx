import { useEffect, useState } from 'react';
import {
  generateVideoFromSlides,
  pickRandomImage,
  shortImageFileUrl,
  videoFileUrl,
} from '../../features/create-video/videoClient.js';
import { fetchPendingShortTopic } from '../../features/short-topics/shortTopicsClient.js';
import { uploadShortToYoutube } from '../../features/upload-youtube/youtubeClient.js';
import { computeSlideDurations } from '../../shared/slideDuration.js';

const CAPTION_FONT_FAMILY = "'Gemunu Libre', sans-serif";
const CAPTION_FONT_SIZE = 220;

export default function DailyUploadsScreen() {
  const [title, setTitle] = useState('');
  const [slides, setSlides] = useState([]);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState(null);

  const [pendingTopic, setPendingTopic] = useState(null);
  const [pendingTopicError, setPendingTopicError] = useState(null);
  const [topicCopied, setTopicCopied] = useState(false);

  const [imageFilename, setImageFilename] = useState(null);
  const [videoFilename, setVideoFilename] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  useEffect(() => {
    fetchPendingShortTopic()
      .then(setPendingTopic)
      .catch((err) => setPendingTopicError(err.message ?? 'Failed to load pending topic'));
  }, []);

  async function handleLoadJson() {
    let slideTexts;
    let parsedTitle;
    try {
      const parsed = JSON.parse(jsonInput);
      slideTexts = (parsed.slides ?? []).map((slide) =>
        typeof slide === 'string' ? slide : slide.text ?? ''
      );
      parsedTitle = parsed.title ?? '';
      setTitle(parsedTitle);
      setSlides(slideTexts);
      setJsonError(null);
    } catch (err) {
      setJsonError(err.message ?? 'Invalid JSON');
      return;
    }

    let filename;
    try {
      ({ filename } = await pickRandomImage('ran'));
      setImageFilename(filename);
      setVideoUrl(null);
    } catch (err) {
      setError(err.message ?? 'Failed to pick image');
      return;
    }

    setTimeout(async () => {
      const videoFileName = await handleGenerate(slideTexts, filename);
      if (videoFileName) await handleUpload(videoFileName, parsedTitle);
    }, 3000);
  }

  async function handleCopyTopic() {
    if (!pendingTopic?.topic) return;
    await navigator.clipboard.writeText(pendingTopic.topic);
    setTopicCopied(true);
    setTimeout(() => setTopicCopied(false), 1500);
  }

  function handleSlideChange(index, value) {
    setSlides((prev) => prev.map((text, i) => (i === index ? value : text)));
  }

  async function handleGenerate(slidesOverride, imageFilenameOverride) {
    const slidesToUse = slidesOverride ?? slides;
    const imageFilenameToUse = imageFilenameOverride ?? imageFilename;
    setGenerating(true);
    setError(null);
    try {
      const { video_file_name } = await generateVideoFromSlides(
        slidesToUse,
        imageFilenameToUse,
        { fontFamily: CAPTION_FONT_FAMILY, fontSize: CAPTION_FONT_SIZE },
        'center'
      );
      setVideoFilename(video_file_name);
      setVideoUrl(videoFileUrl(video_file_name));
      setUploadResult(null);
      return video_file_name;
    } catch (err) {
      setError(err.message ?? 'Failed to generate video');
      return null;
    } finally {
      setGenerating(false);
    }
  }

  async function handleUpload(videoFilenameOverride, titleOverride) {
    const videoFilenameToUse = videoFilenameOverride ?? videoFilename;
    const titleToUse = titleOverride ?? title;
    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadShortToYoutube({
        videoFilename: videoFilenameToUse,
        title: titleToUse,
        description: pendingTopic?.hashtags ?? '',
        topicId: pendingTopic?.id,
        postingDate: pendingTopic?.posting_date,
        postingTime: pendingTopic?.posting_time,
      });
      setUploadResult(result);
      return result;
    } catch (err) {
      setUploadError(err.message ?? 'Failed to upload to YouTube');
      return null;
    } finally {
      setUploading(false);
    }
  }

  const totalWordCount = slides.reduce(
    (sum, text) => sum + (text.trim() ? text.trim().split(/\s+/).length : 0),
    0
  );
  const { durations: slideDurations, total: totalDuration } = computeSlideDurations(slides);

  return (
    <div className="daily-uploads-shell">
      <div className="daily-uploads-pending">
        {pendingTopicError && <span className="daily-uploads__error">{pendingTopicError}</span>}
        {!pendingTopicError && !pendingTopic && <span>No pending topic</span>}
        {pendingTopic && (
          <>
            <div className="daily-uploads-pending__row">
              <span className="daily-uploads-pending__label">{pendingTopic.category ?? '—'}</span>
              <span className="daily-uploads-pending__topic">
                {pendingTopic.posting_date ?? '—'} {pendingTopic.posting_time ?? ''}
              </span>
              <span className="daily-uploads-pending__topic">{pendingTopic.lagna ?? '—'}</span>
              <span className="daily-uploads-pending__topic">{pendingTopic.hashtags ?? '—'}</span>
               <span className="daily-uploads-pending__label">Business:</span>
              <span className="daily-uploads-pending__topic">
                {pendingTopic.business_category ?? '—'}
              </span>
            </div>
            {/* <div className="daily-uploads-pending__row">
             
            </div> */}
          </>
        )}
      </div>

      {pendingTopic && (
        <div className="daily-uploads-topic-pill">
          <span className="daily-uploads-topic-pill__text">{pendingTopic.topic}</span>
          <button type="button" onClick={handleCopyTopic}>
            {topicCopied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      <div className="daily-uploads-json">
        <textarea
          className="daily-uploads-json__input"
          placeholder="Paste JSON here"
          value={jsonInput}
          onChange={(event) => setJsonInput(event.target.value)}
        />
        <button type="button" onClick={handleLoadJson}>
          Load
        </button>
        {jsonError && <span className="daily-uploads__error">{jsonError}</span>}
      </div>

      <div className="daily-uploads">
        {slides.map((text, index) => {
          const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
          const duration = slideDurations[index] ?? 0;
          return (
            <div key={index} className="daily-uploads__slide">
              <textarea
                className="daily-uploads__column"
                placeholder={`Slide ${index + 1}`}
                value={text}
                onChange={(event) => handleSlideChange(index, event.target.value)}
              />
              <span className="daily-uploads__word-count">
                {wordCount} words · {duration.toFixed(1)}s
              </span>
            </div>
          );
        })}
        <div className="daily-uploads__side">
          <textarea
            className="daily-uploads__side-content"
            placeholder="Title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <span className="daily-uploads__word-count">
            Total: {totalWordCount} words · {totalDuration.toFixed(1)}s
          </span>
        </div>
      </div>

      <div className="daily-uploads-preview">
        <div className="daily-uploads-preview__frame">
          {imageFilename ? (
            <img
              src={shortImageFileUrl(imageFilename)}
              alt="Background preview"
              className="daily-uploads-preview__video"
            />
          ) : (
            <span>Background</span>
          )}
        </div>
        <div className="daily-uploads-preview__controls">
          <button type="button" onClick={() => handleGenerate()} disabled={generating}>
            {generating ? 'Generating...' : 'Generate'}
          </button>
          <button type="button" onClick={() => handleUpload()} disabled={!videoFilename || !title || uploading}>
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
          {error && <span className="daily-uploads__error">{error}</span>}
          {uploadError && <span className="daily-uploads__error">{uploadError}</span>}
          {uploadResult && (
            <span className="daily-uploads__success">
              Scheduled: {uploadResult.youtube_video_id}
              {uploadResult.publish_at ? ` @ ${uploadResult.publish_at}` : ''}
            </span>
          )}
        </div>
        <div className="daily-uploads-preview__frame">
          {videoUrl ? (
            <video src={videoUrl} controls className="daily-uploads-preview__video" />
          ) : (
            <span>Video</span>
          )}
        </div>
      </div>
    </div>
  );
}
