export const API_BASE = import.meta.env.VITE_API_BASE || '';

export async function fetchJSON(path) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed ${res.status}`);
  return res.json();
}
