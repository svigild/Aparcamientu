import { supabase, IS_MOCK_MODE } from '../lib/supabase';
import type { User, UserRole } from '../types';

const USERS_KEY = 'aparcamientu-users';
const MODERATOR_EMAILS = ['sergio3vd@gmail.com'];

interface StoredUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  password: string;
  role: UserRole;
  reputation: number;
  createdAt: number;
}

function getStoredUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function resolveRole(email: string): UserRole {
  return MODERATOR_EMAILS.includes(email.toLowerCase()) ? 'moderator' : 'user';
}

function toPublicUser(s: StoredUser): User {
  return {
    id: s.id,
    email: s.email,
    displayName: s.displayName,
    avatarUrl: s.avatarUrl,
    role: s.role,
    reputation: s.reputation,
    createdAt: s.createdAt,
  };
}

// ── Register ─────────────────────────────────────────────

export async function registerUser(
  email: string,
  password: string,
  displayName: string,
): Promise<User> {
  if (!IS_MOCK_MODE && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) throw new Error(error.message);
    const u = data.user!;
    return {
      id: u.id,
      email: u.email ?? email,
      displayName,
      avatarUrl: null,
      role: resolveRole(email),
      reputation: 0,
      createdAt: Date.now(),
    };
  }

  const users = getStoredUsers();
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('Ya existe una cuenta con ese email');
  }
  if (password.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres');

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    email: email.toLowerCase().trim(),
    displayName: displayName.trim(),
    avatarUrl: null,
    password,
    role: resolveRole(email),
    reputation: 0,
    createdAt: Date.now(),
  };
  users.push(newUser);
  saveStoredUsers(users);
  return toPublicUser(newUser);
}

// ── Login ────────────────────────────────────────────────

export async function loginUser(email: string, password: string): Promise<User> {
  if (!IS_MOCK_MODE && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const u = data.user;
    return {
      id: u.id,
      email: u.email ?? email,
      displayName: (u.user_metadata?.display_name as string) ?? '',
      avatarUrl: (u.user_metadata?.avatar_url as string) ?? null,
      role: resolveRole(u.email ?? email),
      reputation: 0,
      createdAt: new Date(u.created_at).getTime(),
    };
  }

  const users = getStoredUsers();
  const found = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
  );
  if (!found) throw new Error('Email o contraseña incorrectos');
  return toPublicUser(found);
}

// ── Session restore ──────────────────────────────────────

export async function getSession(): Promise<User | null> {
  if (!IS_MOCK_MODE && supabase) {
    const { data } = await supabase.auth.getSession();
    const u = data.session?.user;
    if (!u) return null;
    return {
      id: u.id,
      email: u.email ?? '',
      displayName: (u.user_metadata?.display_name as string) ?? '',
      avatarUrl: (u.user_metadata?.avatar_url as string) ?? null,
      role: resolveRole(u.email ?? ''),
      reputation: 0,
      createdAt: new Date(u.created_at).getTime(),
    };
  }
  return null;
}

// ── Logout ───────────────────────────────────────────────

export async function logoutUser(): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    await supabase.auth.signOut();
  }
}

// ── User lookup (for spot detail) ────────────────────────

export async function getUserById(userId: string): Promise<{ displayName: string; reputation: number } | null> {
  if (!IS_MOCK_MODE && supabase) {
    const { data } = await supabase
      .from('profiles')
      .select('display_name, reputation')
      .eq('id', userId)
      .maybeSingle();
    if (!data) return null;
    return { displayName: data.display_name, reputation: data.reputation ?? 0 };
  }

  const users = getStoredUsers();
  const found = users.find((u) => u.id === userId);
  if (!found) return null;
  return { displayName: found.displayName, reputation: found.reputation };
}

// ── Update reputation (mock) ─────────────────────────────

export async function adjustReputation(userId: string, delta: number): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    const { data } = await supabase
      .from('profiles')
      .select('reputation')
      .eq('id', userId)
      .single();
    if (data) {
      await supabase
        .from('profiles')
        .update({ reputation: Math.max(0, (data.reputation ?? 0) + delta) })
        .eq('id', userId);
    }
    return;
  }

  const users = getStoredUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx !== -1) {
    users[idx].reputation = Math.max(0, users[idx].reputation + delta);
    saveStoredUsers(users);
  }
}

// ── Update profile ───────────────────────────────────────

export async function updateProfile(
  userId: string,
  updates: { displayName?: string; avatarUrl?: string | null },
): Promise<User> {
  if (!IS_MOCK_MODE && supabase) {
    const { data, error } = await supabase.auth.updateUser({
      data: {
        ...(updates.displayName !== undefined && { display_name: updates.displayName }),
        ...(updates.avatarUrl !== undefined && { avatar_url: updates.avatarUrl }),
      },
    });
    if (error) throw new Error(error.message);
    const u = data.user;
    return {
      id: u.id,
      email: u.email ?? '',
      displayName: (u.user_metadata?.display_name as string) ?? '',
      avatarUrl: (u.user_metadata?.avatar_url as string) ?? null,
      role: resolveRole(u.email ?? ''),
      reputation: 0,
      createdAt: new Date(u.created_at).getTime(),
    };
  }

  const users = getStoredUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Usuario no encontrado');
  if (updates.displayName !== undefined) users[idx].displayName = updates.displayName.trim();
  if (updates.avatarUrl !== undefined) users[idx].avatarUrl = updates.avatarUrl;
  saveStoredUsers(users);
  return toPublicUser(users[idx]);
}

// ── Change password ──────────────────────────────────────

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    return;
  }

  const users = getStoredUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Usuario no encontrado');
  if (users[idx].password !== currentPassword) throw new Error('Contraseña actual incorrecta');
  if (newPassword.length < 6) throw new Error('La nueva contraseña debe tener al menos 6 caracteres');
  users[idx].password = newPassword;
  saveStoredUsers(users);
}

// ── Delete account ───────────────────────────────────────

export async function deleteAccount(userId: string): Promise<void> {
  if (!IS_MOCK_MODE && supabase) {
    await supabase.auth.signOut();
    return;
  }

  const users = getStoredUsers();
  saveStoredUsers(users.filter((u) => u.id !== userId));
}
