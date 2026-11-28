import type { Profile } from '../types';
import { localDateTime } from './date';

const USERS_KEY = 'mdr_local_users';
const SESSION_KEY = 'mdr_local_session';
const PROFILE_PREFIX = 'mdr_local_profile_';

export interface LocalUser {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  created_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
}

const readJSON = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `u_${Date.now()}_${Math.random().toString(36).slice(2)}`;

async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100_000, hash: 'SHA-256' },
      key,
      256,
    );
    return Array.from(new Uint8Array(bits))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Only used in non-secure test environments; local mode is single-browser by design.
  let h = 2166136261;
  for (const ch of `${salt}:${password}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return `simple_${(h >>> 0).toString(16)}`;
}

const getUsers = () => readJSON<LocalUser[]>(USERS_KEY, []);
const saveUsers = (users: LocalUser[]) => writeJSON(USERS_KEY, users);

export const localAuth = {
  currentUser(): AuthUser | null {
    const id = readJSON<string | null>(SESSION_KEY, null);
    if (!id) return null;
    const user = getUsers().find((u) => u.id === id);
    return user ? { id: user.id, email: user.email } : null;
  },

  async signUp(email: string, password: string, fullName: string): Promise<AuthUser> {
    const normalized = email.trim().toLowerCase();
    const users = getUsers();
    if (users.some((u) => u.email === normalized)) throw new Error('An account with this email already exists.');
    const id = uid();
    const user: LocalUser = {
      id,
      email: normalized,
      full_name: fullName.trim() || normalized.split('@')[0],
      password_hash: await hashPassword(password, id),
      created_at: new Date().toISOString(),
    };
    saveUsers([...users, user]);
    writeJSON(SESSION_KEY, user.id);
    const now = localDateTime();
    const profile: Profile = {
      id: user.id,
      email: normalized,
      full_name: user.full_name,
      avatar_url: null,
      theme: 'light',
      time_format: '24h',
      week_start: 'monday',
      notifications_enabled: true,
      browser_notifications: true,
      due_alerts_enabled: true,
      reminder_lead_minutes: 10,
      created_at: now,
      updated_at: now,
    };
    writeJSON(`${PROFILE_PREFIX}${user.id}`, profile);
    return { id: user.id, email: normalized };
  },

  async signIn(email: string, password: string): Promise<AuthUser> {
    const normalized = email.trim().toLowerCase();
    const user = getUsers().find((u) => u.email === normalized);
    if (!user) throw new Error('No account found for that email.');
    const hash = await hashPassword(password, user.id);
    if (hash !== user.password_hash) {
      throw new Error('Incorrect password. Please try again.');
    }
    writeJSON(SESSION_KEY, user.id);
    return { id: user.id, email: user.email };
  },

  signOut() {
    localStorage.removeItem(SESSION_KEY);
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const id = readJSON<string | null>(SESSION_KEY, null);
    if (!id) throw new Error('You must be signed in.');
    const users = getUsers();
    const index = users.findIndex((u) => u.id === id);
    if (index < 0) throw new Error('Account not found.');
    const hash = await hashPassword(currentPassword, users[index].id);
    if (hash !== users[index].password_hash) throw new Error('Current password is incorrect.');
    users[index] = { ...users[index], password_hash: await hashPassword(newPassword, users[index].id) };
    saveUsers(users);
  },

  async resetPassword(email: string, newPassword: string) {
    const normalized = email.trim().toLowerCase();
    const users = getUsers();
    const index = users.findIndex((u) => u.email === normalized);
    if (index < 0) throw new Error('No account found for that email.');
    users[index] = { ...users[index], password_hash: await hashPassword(newPassword, users[index].id) };
    saveUsers(users);
  },

  getProfile(userId: string): Profile | null {
    return readJSON<Profile | null>(`${PROFILE_PREFIX}${userId}`, null);
  },

  saveProfile(profile: Profile) {
    writeJSON(`${PROFILE_PREFIX}${profile.id}`, profile);
  },

  subscribe(cb: (user: AuthUser | null) => void) {
    const handler = () => cb(localAuth.currentUser());
    window.addEventListener('storage', handler);
    const custom = () => cb(localAuth.currentUser());
    window.addEventListener('mdr:auth', custom);
    return () => {
      window.removeEventListener('storage', handler);
      window.removeEventListener('mdr:auth', custom);
    };
  },

  emit() {
    window.dispatchEvent(new Event('mdr:auth'));
  },
};
