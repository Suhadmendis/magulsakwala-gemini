const API_URL = import.meta.env.VITE_ML_SERVER_URL;

export async function fetchCommentIntelligence() {
  const response = await fetch(`${API_URL}/api/comment-intelligence/summary`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}
