const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchLagnaVideos(lagna) {
  const query = lagna ? `?lagna=${encodeURIComponent(lagna)}` : '';
  const response = await fetch(`${API_URL}/lagna_videos.php${query}`);
  if (!response.ok) throw new Error(`Failed to load lagna videos (${response.status})`);
  return response.json();
}

export async function updateLagnaVideo(reference, fields) {
  const response = await fetch(`${API_URL}/lagna_videos.php`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, ...fields }),
  });
  if (!response.ok) throw new Error(`Failed to save (${response.status})`);
  return response.json();
}
