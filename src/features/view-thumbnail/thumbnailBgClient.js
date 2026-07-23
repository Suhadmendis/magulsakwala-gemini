const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchThumbnailBackgrounds() {
  const response = await fetch(`${API_URL}/thumbnail_bg.php`);
  if (!response.ok) throw new Error(`Failed to load backgrounds (${response.status})`);
  return response.json();
}
