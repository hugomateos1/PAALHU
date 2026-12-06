// The ONE place in the React app that calls fetch(). Every page and hook goes through apiRequest.
//
//   const result = await apiRequest('GET', '/reservations');
//   result.ok      -> true for 2xx, false otherwise
//   result.status  -> the HTTP status (0 if the server could not be reached)
//   result.data    -> the parsed JSON body on success (null for 204 No Content)
//   result.errors  -> on failure, always a list of { field, message }, so every page shows errors the same way
//
// fetch() only fails when there is no network: a 400, 404 or 500 still "succeeds",
// so response.ok has to be checked here.
//
// The login token (a JWT, valid 8 hours) is kept in localStorage, so a reload or a new tab stays logged in.
// The risk of localStorage is that any script running in the page could read it. That is why the app
// never puts text from the API into the page as HTML (no dangerouslySetInnerHTML anywhere): React
// escapes everything it renders, so an injected script has no way in.

const API_BASE = '/api';
const TOKEN_KEY = 'paalhu.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = token => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// AuthContext registers a function here, so an expired token logs the user out everywhere at once.
let onSessionExpired = () => {};
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

export async function apiRequest(method, path, body) {
  const options = { method, headers: {} };
  const token = getToken();
  if (token) options.headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_BASE + path, options);
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      errors: [{ field: null, message: 'Cannot reach the server. Check that it is running (npm start).' }],
    };
  }

  // 204 has no body; any other answer from our API is JSON (errors too).
  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (response.ok) {
    return { ok: true, status: response.status, data, errors: [] };
  }

  // We sent a token and the API says "I don't know who you are": it expired or the account is gone.
  if (response.status === 401 && token) {
    clearToken();
    onSessionExpired();
    return {
      ok: false,
      status: 401,
      data: null,
      errors: [{ field: null, message: 'Your session has expired. Please log in again.' }],
    };
  }

  // A 400 or 409 brings { errors: [...] }; a 401, 403, 404 or 500 brings { error: '...' }.
  const errors = Array.isArray(data?.errors)
    ? data.errors
    : [{ field: null, message: data?.error ?? `Request failed (${response.status}).` }];
  return { ok: false, status: response.status, data: null, errors };
}

// The text of a list of errors, for messages that belong to no field.
export const errorText = errors => errors.map(error => error.message).join(' ');
