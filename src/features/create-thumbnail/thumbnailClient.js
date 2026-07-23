const RENDER_SERVER_URL = import.meta.env.VITE_RENDER_SERVER_URL || 'http://localhost:8787';

export async function generateThumbnail(reference, { title, subtitle, sign, highlight, highlightColor, badgeImage, background, layout }) {
  const response = await fetch(`${RENDER_SERVER_URL}/generate-thumbnail`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, title, subtitle, sign, highlight, highlightColor, badgeImage, background, layout }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed to generate thumbnail (${response.status})`);
  return data;
}

export function thumbnailFileUrl(filename) {
  return `${RENDER_SERVER_URL}/thumbnail-file/${filename}`;
}
