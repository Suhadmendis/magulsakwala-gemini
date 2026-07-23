const API_URL = import.meta.env.VITE_ML_SERVER_URL;

async function getJson(path) {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}

export function fetchDashboard() {
  return getJson('/api/horoscope/dashboard');
}

export function fetchDemand() {
  return getJson('/api/horoscope/demand');
}

export function fetchTopics() {
  return getJson('/api/horoscope/topics');
}

export function fetchGaps() {
  return getJson('/api/horoscope/gaps');
}

export function fetchEntities() {
  return getJson('/api/horoscope/entities');
}

export function fetchQuestions() {
  return getJson('/api/horoscope/questions');
}

export function fetchVideos() {
  return getJson('/api/horoscope/videos');
}

export function fetchViewerProfiles() {
  return getJson('/api/horoscope/viewer-profiles');
}

export function fetchGraph(view) {
  return getJson(`/api/horoscope/graph?view=${view}`);
}

export function fetchRecommendations() {
  return getJson('/api/horoscope/recommendations');
}
