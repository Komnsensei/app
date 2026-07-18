// Per-browser identity + last-open chat session, persisted in localStorage.
const CLIENT_KEY = "bro_client_id";
const SESSION_KEY = "bro_session_id";

export function getClientId() {
  let id = localStorage.getItem(CLIENT_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

export function getSavedSession() {
  return localStorage.getItem(SESSION_KEY) || null;
}

export function saveSession(id) {
  if (id) localStorage.setItem(SESSION_KEY, id);
}

export function clearSavedSession() {
  localStorage.removeItem(SESSION_KEY);
}

const MODEL_KEY = "bro_model";
export function getModel() {
  return localStorage.getItem(MODEL_KEY) || "gpt-5.4";
}
export function saveModel(id) {
  if (id) localStorage.setItem(MODEL_KEY, id);
}
