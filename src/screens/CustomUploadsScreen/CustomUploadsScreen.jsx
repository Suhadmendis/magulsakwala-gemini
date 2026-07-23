import { useState } from 'react';
import {
  generateVideoFromSlides,
  generateCaptionPreview,
  pickRandomImage,
  previewFileUrl,
  shortImageFileUrl,
  videoFileUrl,
} from '../../features/create-video/videoClient.js';
import { uploadShortToYoutube } from '../../features/upload-youtube/youtubeClient.js';
import { computeSlideDurations } from '../../shared/slideDuration.js';
import { tokenizeCaption } from '../../shared/astroTerms.js';
import { computeAutoFontSize } from '../../shared/captionStyle.js';

const SHORT_WIDTH = 1080;
const PREVIEW_WIDTH = 420;
const DEFAULT_FONT_SIZE = 220;
const ASTRO_HIGHLIGHT_COLOR = '#ffd400';
const DEFAULT_BACKGROUND_IMAGE = 'alexander1848-night-sky-9059825_1920.jpg';
const HASHTAGS = '#SriLanka #VedicAstrology #Jyotisha #Horoscope #Lagna #Ascendant';

const FONT_OPTIONS = [
  { label: 'Gemunu Libre (default)', value: "'Gemunu Libre', sans-serif" },
  { label: 'Sinhala Sangam', value: "'Sinhala Sangam MN','Sinhala MN',sans-serif" },
  { label: 'Tharu Digital Sansala', value: "'Tharu Digital Sansala', sans-serif" },
  { label: 'FM Gemunu (legacy, non-Unicode)', value: "'FM Gemunu', sans-serif" },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
  { label: 'Noto Sans Sinhala', value: "'Noto Sans Sinhala', sans-serif" },
];

export default function CustomUploadsScreen() {
  const [title, setTitle] = useState('');
  const [slides, setSlides] = useState([]);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState(null);

  const [imageFilename, setImageFilename] = useState(DEFAULT_BACKGROUND_IMAGE);
  const [backgroundReady, setBackgroundReady] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [fontFamily, setFontFamily] = useState(FONT_OPTIONS[0].value);
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const [videoFilename, setVideoFilename] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const [renderedPreviewUrl, setRenderedPreviewUrl] = useState(null);
  const [previewGenerating, setPreviewGenerating] = useState(false);
  const [previewError, setPreviewError] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  async function handleLoadJson() {
    let slideTexts;
    try {
      const parsed = JSON.parse(jsonInput);
      slideTexts = (parsed.slides ?? []).map((slide) =>
        typeof slide === 'string' ? slide : slide.text ?? ''
      );
      setSlides(slideTexts);
      setJsonError(null);
      setBackgroundReady(true);
      setPreviewIndex(0);
      setRenderedPreviewUrl(null);
    } catch (err) {
      setJsonError(err.message ?? 'Invalid JSON');
      return;
    }

    try {
      const { filename } = await pickRandomImage('love');
      setImageFilename(filename);
    } catch (err) {
      setError(err.message ?? 'Failed to pick image');
    }
  }

  function handleSlideChange(index, value) {
    setSlides((prev) => prev.map((text, i) => (i === index ? value : text)));
  }

  async function handleGeneratePreview() {
    setPreviewGenerating(true);
    setPreviewError(null);
    try {
      const { preview_file } = await generateCaptionPreview(currentPreviewText, imageFilename, {
        fontFamily,
        fontSize,
      });
      setRenderedPreviewUrl(`${previewFileUrl(preview_file)}?t=${Date.now()}`);
    } catch (err) {
      setPreviewError(err.message ?? 'Failed to generate preview');
    } finally {
      setPreviewGenerating(false);
    }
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
        { fontFamily, fontSize },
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

  async function handleUpload(videoFilenameOverride) {
    const videoFilenameToUse = videoFilenameOverride ?? videoFilename;
    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadShortToYoutube({
        videoFilename: videoFilenameToUse,
        title,
        description: HASHTAGS,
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

  const previewContent = [title, ...slides];
  const currentPreviewText = previewContent[previewIndex] || '';

  function handlePreviewPrev() {
    setPreviewIndex((index) => Math.max(0, index - 1));
    setRenderedPreviewUrl(null);
  }

  function handlePreviewNext() {
    setPreviewIndex((index) => Math.min(previewContent.length - 1, index + 1));
    setRenderedPreviewUrl(null);
  }

  return (
    <div className="daily-uploads-shell">
      <div className="daily-uploads-json">
        <textarea
          className="daily-uploads-json__input"
          placeholder="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>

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
          <span className="daily-uploads__word-count">
            Total: {totalWordCount} words · {totalDuration.toFixed(1)}s
          </span>
        </div>
      </div>

      <div className="daily-uploads-preview">
        {backgroundReady && (
          <div className="daily-uploads-style-panel">
            <label>
              Font
              <select
                value={fontFamily}
                onChange={(event) => {
                  setFontFamily(event.target.value);
                  setRenderedPreviewUrl(null);
                }}
              >
                {FONT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Size ({fontSize}px)
              <input
                type="range"
                min="40"
                max="220"
                value={fontSize}
                onChange={(event) => {
                  setFontSize(Number(event.target.value));
                  setRenderedPreviewUrl(null);
                }}
              />
            </label>
          </div>
        )}
        <div className="daily-uploads-preview__column">
          <div className="daily-uploads-preview__frame">
            {renderedPreviewUrl ? (
              <img src={renderedPreviewUrl} alt="Rendered preview" className="daily-uploads-preview__video" />
            ) : (
              <>
                <img
                  src={shortImageFileUrl(imageFilename)}
                  alt="Background preview"
                  className="daily-uploads-preview__video"
                />
                {backgroundReady && (
                  <div className="daily-uploads-preview__caption-overlay">
                    <div
                      className="daily-uploads-preview__caption"
                      style={{
                        fontFamily,
                        fontSize: `${(computeAutoFontSize(fontSize, currentPreviewText) / SHORT_WIDTH) * PREVIEW_WIDTH}px`,
                      }}
                    >
                      {tokenizeCaption(currentPreviewText).map((token, tokenIndex) =>
                        token.isSpace || !token.isSpecial ? (
                          token.text
                        ) : (
                          <span key={tokenIndex} style={{ color: ASTRO_HIGHLIGHT_COLOR }}>
                            {token.text}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          {backgroundReady && (
            <div className="daily-uploads-preview__nav">
              <button
                type="button"
                onClick={handlePreviewPrev}
                disabled={previewIndex === 0}
                aria-label="Previous"
              >
                ‹
              </button>
              <span className="daily-uploads-preview__nav-label">
                {previewIndex === 0 ? 'Title' : `Slide ${previewIndex}`}
              </span>
              <button
                type="button"
                onClick={handlePreviewNext}
                disabled={previewIndex === previewContent.length - 1}
                aria-label="Next"
              >
                ›
              </button>
            </div>
          )}
        </div>
        <div className="daily-uploads-preview__controls">
          <button type="button" onClick={handleGeneratePreview} disabled={!backgroundReady || previewGenerating}>
            {previewGenerating ? 'Rendering preview...' : 'Preview'}
          </button>
          {previewError && <span className="daily-uploads__error">{previewError}</span>}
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
              Uploaded: {uploadResult.youtube_video_id}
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
