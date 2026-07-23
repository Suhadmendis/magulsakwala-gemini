const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchPendingShortTopic() {
  const response = await fetch(`${API_URL}/short_topics.php`);
  if (!response.ok) throw new Error(`Failed to load short topic (${response.status})`);
  return response.json();
}
