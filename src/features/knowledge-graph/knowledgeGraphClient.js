const API_URL = import.meta.env.VITE_ML_SERVER_URL;

async function getJson(path) {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}

export function fetchNetwork(view) {
  return getJson(`/api/graph/network?view=${view}`);
}

export function fetchPagerank() {
  return getJson('/api/graph/pagerank');
}

export function fetchCentrality() {
  return getJson('/api/graph/centrality');
}

export function fetchCommunities() {
  return getJson('/api/graph/communities');
}

export function fetchConnectedComponents() {
  return getJson('/api/graph/connected-components');
}

export function fetchSimilarity(type) {
  return getJson(`/api/graph/similarity?type=${type}`);
}

export function fetchCooccurrence() {
  return getJson('/api/graph/cooccurrence');
}

export async function askGraphQuery(question) {
  const response = await fetch(`${API_URL}/api/graph/query?q=${encodeURIComponent(question)}`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}
