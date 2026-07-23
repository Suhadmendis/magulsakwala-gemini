const API_URL = import.meta.env.VITE_ML_SERVER_URL;

async function getJson(path) {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}

export function fetchOverview() {
  return getJson('/api/demographics/overview');
}

export function fetchTopics() {
  return getJson('/api/demographics/topics');
}

export function fetchChannels() {
  return getJson('/api/demographics/channels');
}

export function fetchTrends() {
  return getJson('/api/demographics/trends');
}
