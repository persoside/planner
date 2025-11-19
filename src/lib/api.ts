import { getAuthToken, clearAuthToken } from './auth';

const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';

type ApiOptions = RequestInit & { skipAuth?: boolean; body?: any };

export const apiFetch = async (path: string, options: ApiOptions = {}) => {
  const { skipAuth, headers, body, ...rest } = options;
  const finalHeaders = new Headers(headers);

  if (!skipAuth) {
    const token = getAuthToken();
    if (token) {
      finalHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  if (body && !(body instanceof FormData) && !finalHeaders.has('Content-Type')) {
    finalHeaders.set('Content-Type', 'application/json');
  }

  const processedBody =
    body && !(body instanceof FormData) && typeof body !== 'string' ? JSON.stringify(body) : body;

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: finalHeaders,
    body: processedBody,
  });

  if (response.status === 401 && !skipAuth) {
    clearAuthToken();
  }

  return response;
};

export default apiFetch;
