const SESSION_KEY = 'famello_session_v1';
const LOGIN_ATTEMPTS_KEY = 'famello_login_attempts_v1';
const CASHIER_ACCOUNTS_KEY = 'famello_cashier_accounts_v1';
const MAX_LOGIN_ATTEMPTS = 3;
const LOGIN_COOLDOWN_MS = 5 * 60 * 1000;

const defaultCashier = { username: 'kasir', password: '6767', createdAt: null };
const managerAccount = { username: 'manager', password: '676767' };

const homeByRole = {
  cashier: '/kasir',
  manager: '/manager'
};

export function signIn(username, password) {
  const attemptState = getLoginAttemptState();
  if (attemptState.cooldownUntil > Date.now()) return null;

  const normalizedUsername = username.trim().toLowerCase();
  const cashier = getCashierAccountCredentials().find(account => account.username === normalizedUsername);
  const role = normalizedUsername === managerAccount.username && managerAccount.password === password
    ? 'manager'
    : cashier?.password === password ? 'cashier' : null;

  if (!role) {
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

export function getCashierAccounts() {
  return [
    { username: defaultCashier.username, createdAt: defaultCashier.createdAt, isDefault: true },
    ...getCashierAccountCredentials().slice(1).map(({ username, createdAt }) => ({
      username,
      createdAt,
      isDefault: false
    }))
  ];
}

export function createCashierAccount(username, password) {
  const normalizedUsername = username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(normalizedUsername)) {
    throw new Error('Username harus 3–30 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.');
  }
  if (password.length < 4) {
    throw new Error('Kata sandi harus terdiri dari minimal 4 karakter.');
  }

  const accounts = getCashierAccountCredentials();
  if (normalizedUsername === managerAccount.username || accounts.some(account => account.username === normalizedUsername)) {
    throw new Error('Username sudah digunakan. Pilih username lain.');
  }

  const account = { username: normalizedUsername, password, createdAt: new Date().toISOString() };
  localStorage.setItem(CASHIER_ACCOUNTS_KEY, JSON.stringify([...accounts.slice(1), account]));
  return { username: account.username, createdAt: account.createdAt, isDefault: false };
}

function getCashierAccountCredentials() {
  const value = localStorage.getItem(CASHIER_ACCOUNTS_KEY);
  if (!value) return [defaultCashier];

  let accounts;
  try {
    accounts = JSON.parse(value);
  } catch {
    throw new Error('Data akun kasir tidak dapat dibaca. Periksa penyimpanan browser.');
  }
  if (!Array.isArray(accounts) || accounts.some(account =>
    !account || typeof account.username !== 'string' || typeof account.password !== 'string'
  )) {
    throw new Error('Data akun kasir tidak valid. Periksa penyimpanan browser.');
  }

  return [
    defaultCashier,
    ...accounts.map(account => ({
      username: account.username,
      password: account.password,
      createdAt: typeof account.createdAt === 'string' ? account.createdAt : null
    }))
  ];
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
