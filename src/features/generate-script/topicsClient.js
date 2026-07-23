const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchTopics(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const response = await fetch(`${API_URL}/topics.php${query}`);
  if (!response.ok) throw new Error(`Failed to load topics (${response.status})`);
  return response.json();
}

export async function createTopics(data) {
  const response = await fetch(`${API_URL}/topics.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `Failed to insert topics (${response.status})`);
  }
  return response.json();
}

export async function updateTopicStatus(reference, status) {
  const response = await fetch(`${API_URL}/topics.php`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, status }),
  });
  if (!response.ok) throw new Error(`Failed to update topic status (${response.status})`);
  return response.json();
}
