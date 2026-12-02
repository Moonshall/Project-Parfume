const SESSION_KEY = 'famello_session_v1';
const LOGIN_ATTEMPTS_KEY = 'famello_login_attempts_v1';
const MAX_LOGIN_ATTEMPTS = 3;
const LOGIN_COOLDOWN_MS = 5 * 60 * 1000;

const accounts = {
  cashier: { username: 'kasir', password: '6767' },
  manager: { username: 'manager', password: '676767' }
};

const homeByRole = {
  cashier: '/kasir',
  manager: '/manager'
};

export function signIn(username, password) {
  const attemptState = getLoginAttemptState();
  if (attemptState.cooldownUntil > Date.now()) return null;

  const role = Object.keys(accounts).find(key => accounts[key].username === username.trim());
  if (!role || accounts[role].password !== password) {
    const attempts = MAX_LOGIN_ATTEMPTS - attemptState.attemptsRemaining + 1;
    const cooldownUntil = attempts >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOGIN_COOLDOWN_MS : 0;
    localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify({
      attempts: Math.min(attempts, MAX_LOGIN_ATTEMPTS),
      cooldownUntil
    }));
    return null;
  }

  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role }));
  localStorage.removeItem(LOGIN_ATTEMPTS_KEY);
  return role;
}

export function getLoginAttemptState() {
  const value = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
  if (!value) return { attemptsRemaining: MAX_LOGIN_ATTEMPTS, cooldownUntil: 0 };

  let state;
  try {
    state = JSON.parse(value);
  } catch {
    localStorage.removeItem(LOGIN_ATTEMPTS_KEY);
    return { attemptsRemaining: MAX_LOGIN_ATTEMPTS, cooldownUntil: 0 };
  }

  const attempts = Number.isInteger(state?.attempts) ? state.attempts : 0;
  const cooldownUntil = Number.isFinite(state?.cooldownUntil) ? state.cooldownUntil : 0;
  if (cooldownUntil > 0 && cooldownUntil <= Date.now()) {
    localStorage.removeItem(LOGIN_ATTEMPTS_KEY);
    return { attemptsRemaining: MAX_LOGIN_ATTEMPTS, cooldownUntil: 0 };
  }

  return {
    attemptsRemaining: Math.max(0, MAX_LOGIN_ATTEMPTS - attempts),
    cooldownUntil
  };
}

export function getSession() {
  const value = sessionStorage.getItem(SESSION_KEY);
  if (!value) return null;

  try {
    const session = JSON.parse(value);
    return session && Object.hasOwn(homeByRole, session.role) ? session : null;
  } catch {
    return null;
  }
}

export function getHomeForRole(role) {
  return homeByRole[role] || '/';
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
}
