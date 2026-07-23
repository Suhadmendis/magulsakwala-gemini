const RENDER_SERVER_URL = import.meta.env.VITE_RENDER_SERVER_URL || 'http://localhost:8787';

export async function uploadToYoutube(reference, privacy = 'private') {
  const response = await fetch(`${RENDER_SERVER_URL}/upload-youtube`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, privacy }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed to upload to YouTube (${response.status})`);
  return data;
}

export async function uploadShortToYoutube({
  videoFilename,
  title,
  description,
  topicId,
  postingDate,
  postingTime,
}) {
  const response = await fetch(`${RENDER_SERVER_URL}/upload-youtube-raw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ videoFilename, title, description, topicId, postingDate, postingTime }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Failed to upload to YouTube (${response.status})`);
  return data;
}
