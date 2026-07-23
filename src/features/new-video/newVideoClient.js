const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function createVideo(payload) {
  const response = await fetch(`${API_URL}/videos.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `Failed to create video (${response.status})`);
  }
  return response.json();
}
