const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchScripts() {
  const response = await fetch(`${API_URL}/scripts.php`);
  if (!response.ok) throw new Error(`Failed to load scripts (${response.status})`);
  return response.json();
}

export async function fetchVideos() {
  const response = await fetch(`${API_URL}/videos.php`);
  if (!response.ok) throw new Error(`Failed to load videos (${response.status})`);
  return response.json();
}

export async function deleteAssets(reference) {
  const response = await fetch(`${API_URL}/delete_assets.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference }),
  });
  if (!response.ok) throw new Error(`Failed to delete assets (${response.status})`);
  return response.json();
}
