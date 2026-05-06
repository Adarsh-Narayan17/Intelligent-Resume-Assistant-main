const API = import.meta.env.VITE_API_URL;

export const API_BASE_URL = API?.replace(/\/$/, '') ?? '';

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}
