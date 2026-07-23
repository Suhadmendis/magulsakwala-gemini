const API_URL = import.meta.env.VITE_ML_SERVER_URL;

async function getJson(path) {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}

export function fetchMarriageAnalysis() {
  return getJson('/api/comment-intelligence/marriage');
}

export function fetchIntentDetection() {
  return getJson('/api/marriage/intent-detection');
}

export function fetchDemand() {
  return getJson('/api/marriage/demand');
}

export function fetchTopics() {
  return getJson('/api/marriage/topics');
}

export function fetchQuestions() {
  return getJson('/api/marriage/questions');
}

export function fetchVideos() {
  return getJson('/api/marriage/videos');
}

export function fetchGaps() {
  return getJson('/api/marriage/gaps');
}

export function fetchMkgi() {
  return getJson('/api/marriage/mkgi');
}

export function fetchTrends() {
  return getJson('/api/marriage/trends');
}

export function fetchCompetitors() {
  return getJson('/api/marriage/competitors');
}

export function fetchRecommendations() {
  return getJson('/api/marriage/recommendations');
}
