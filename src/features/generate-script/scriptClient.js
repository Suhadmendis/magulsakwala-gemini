const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function createVideo({ topicRef, title, description, hook, intro, script, ending, comment_cta }) {
  const response = await fetch(`${API_URL}/videos.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic_ref: topicRef,
      title,
      description,
      hook,
      intro,
      script,
      ending,
      comment_cta,
      status: 'draft',
    }),
  });
  if (!response.ok) throw new Error(`Failed to create video (${response.status})`);
  return response.json();
}

export async function saveScriptResponse(reference, model, response) {
  const result = await fetch(`${API_URL}/save_script_response.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reference, model, response }),
  });
  if (!result.ok) throw new Error(`Failed to save script response (${result.status})`);
  return result.json();
}
