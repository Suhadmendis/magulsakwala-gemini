const RENDER_SERVER_URL = import.meta.env.VITE_RENDER_SERVER_URL || 'http://localhost:8787';

export async function generateVideo(reference) {
  const response = await fetch(`${RENDER_SERVER_URL}/generate-video`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed to generate video (${response.status})`);
  return data;
}

export function videoFileUrl(filename) {
  return `${RENDER_SERVER_URL}/video-file/${filename}`;
}

export async function generateVideoFromSlides(slides = [], imageFilename, captionStyle, captionPosition) {
  const response = await fetch(`${RENDER_SERVER_URL}/generate-video-raw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slides, imageFilename, captionStyle, captionPosition }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed to generate video (${response.status})`);
  return data;
}

export async function pickRandomImage(category) {
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  const response = await fetch(`${RENDER_SERVER_URL}/pick-random-image${query}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed to pick image (${response.status})`);
  return data;
}

export function shortImageFileUrl(filename) {
  return `${RENDER_SERVER_URL}/short-image-file/${encodeURIComponent(filename)}`;
}

export async function generateCaptionPreview(text, imageFilename, captionStyle) {
  const response = await fetch(`${RENDER_SERVER_URL}/generate-caption-preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, imageFilename, captionStyle }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed to generate preview (${response.status})`);
  return data;
}

export function previewFileUrl(filename) {
  return `${RENDER_SERVER_URL}/preview-file/${filename}`;
}
