const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchPersons() {
  const response = await fetch(`${API_URL}/persons.php`);
  if (!response.ok) throw new Error(`Failed to load persons (${response.status})`);
  return response.json();
}
