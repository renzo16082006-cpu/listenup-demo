import { getAuthState, refreshSession } from './session';

/** Error devuelto por la API, con el formato ProblemDetail del backend. */
export class ApiError extends Error {
  readonly status: number;
  /** Errores de validación por campo: `{ transcript: "must not be blank" }`. */
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, detail: string, fieldErrors: Record<string, string> = {}) {
    super(detail);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
};

/**
 * Única puerta de salida hacia la API: añade el access token, convierte los errores en ApiError y,
 * si el token ha caducado (401), lo renueva una vez y repite la petición.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const sentToken = getAuthState().accessToken;
  let response = await send(path, options, sentToken);

  if (response.status === 401 && sentToken !== null && (await refreshSession())) {
    response = await send(path, options, getAuthState().accessToken);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

function send(path: string, options: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const problem = await response.json();
    return new ApiError(response.status, problem.detail ?? 'Request failed', problem.errors);
  } catch {
    return new ApiError(response.status, `Request failed with status ${response.status}`);
  }
}
