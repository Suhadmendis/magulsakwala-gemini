const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function saveAudio(reference, blob, kind, final = false) {
  const formData = new FormData();
  formData.append('reference', reference);
  formData.append('kind', kind);
  formData.append('final', final ? '1' : '0');
  formData.append('audio', blob, 'audio.wav');

  const response = await fetch(`${API_URL}/save_audio.php`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error(`Failed to save audio (${response.status})`);
  return response.json();
}
