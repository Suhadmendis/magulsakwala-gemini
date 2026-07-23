const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchShorts() {
  const response = await fetch(`${API_URL}/shorts.php`);
  if (!response.ok) throw new Error(`Failed to load shorts (${response.status})`);
  return response.json();
}

export async function fetchTransitByDate(date) {
  const response = await fetch(`${API_URL}/transit.php?date=${encodeURIComponent(date)}`);
  if (!response.ok) throw new Error(`Failed to load transit (${response.status})`);
  return response.json();
}

export async function fetchLagnaMapping(lagna) {
  const response = await fetch(`${API_URL}/lagna_mapping.php?lagna=${encodeURIComponent(lagna)}`);
  if (!response.ok) throw new Error(`Failed to load lagna mapping (${response.status})`);
  return response.json();
}

export async function updateShortContent(id, content) {
  const response = await fetch(`${API_URL}/shorts.php`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, content }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `Failed to save content (${response.status})`);
  }
  return response.json();
}
