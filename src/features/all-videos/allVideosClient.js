const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchAllVideos() {
  const response = await fetch(`${API_URL}/videos.php`);
  if (!response.ok) throw new Error(`Failed to load videos (${response.status})`);
  return response.json();
}

export async function updateVideo(payload) {
  const response = await fetch(`${API_URL}/videos.php`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `Failed to update video (${response.status})`);
  }
  return response.json();
}
