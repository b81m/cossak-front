import api from '@/api/axios';

const TOKEN_KEY = 'user-token';
const PROFILE_KEY = 'user-profile';

let cachedUser = null;

function readStoredProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getCachedUser() {
  if (!cachedUser) {
    cachedUser = readStoredProfile();
  }
  return cachedUser;
}

export function setAuthSession({ token, id, username, email, role, institution } = {}) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
  const previous = getCachedUser() || {};
  const nextUser = {
    id: id ?? previous.id ?? null,
    username: username ?? previous.username ?? '',
    email: email ?? previous.email ?? '',
    role: role ?? previous.role ?? 'USER',
    institution: institution !== undefined ? institution : (previous.institution ?? '')
  };
  cachedUser = nextUser;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(nextUser));
  } catch {
    // Ignore storage quota errors
  }
  return nextUser;
}

export function clearAuthSession() {
  cachedUser = null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(PROFILE_KEY);
}

export function clearUserCache() {
  cachedUser = null;
  localStorage.removeItem(PROFILE_KEY);
}

export async function fetchCurrentUser({ signal, force = false } = {}) {
  if (!force && cachedUser?.username && cachedUser?.role) {
    return cachedUser;
  }

  const response = await api.get('/me', { signal });
  if (signal?.aborted) return null;

  const data = response?.data;
  if (data && typeof data === 'object' && data.username) {
    return setAuthSession({
      id: data.id,
      username: data.username,
      email: data.email,
      role: data.role,
      institution: data.institution
    });
  }
  return null;
}
