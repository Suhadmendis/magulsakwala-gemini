const API_URL = import.meta.env.VITE_ML_SERVER_URL;

async function getJson(path) {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}

export function fetchTitlePredictorImportances() {
  return getJson('/api/title-predictor/importances');
}

export async function predictTitleViews(title, subscriberCount) {
  const response = await fetch(`${API_URL}/api/title-predictor/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, subscriber_count: subscriberCount ?? null }),
  });
  if (!response.ok) throw new Error(`Prediction failed (${response.status})`);
  return response.json();
}

export function fetchTopicTrends() {
  return getJson('/api/topic-trends');
}

export function fetchCommentDemand() {
  return getJson('/api/comment-demand');
}

export function fetchTopicGaps() {
  return getJson('/api/topic-gaps');
}

export function fetchCadenceBenchmark() {
  return getJson('/api/cadence-benchmark');
}
