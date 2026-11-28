import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { signAuthToken } from '../middleware/authMiddleware.js';
import { getStore, saveStore } from '../models/store.js';
import { UserRecord } from '../models/types.js';

function toPublicUser(user: UserRecord) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: { fullName: string; email: string; password: string }) {
  const store = getStore();
  const existing = store.users.find((u) => u.email.toLowerCase() === input.email.toLowerCase());
  if (existing) {
    return { error: 'An account with this email already exists.' as const, status: 409 as const };
  }

  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash(input.password, env.bcryptSaltRounds);
  const newUser: UserRecord = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    passwordHash,
    role: 'user', // Never allow self-registration as admin
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  store.users.push(newUser);
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: newUser.id,
    actorRole: 'user',
    action: 'USER_REGISTERED',
    targetType: 'user',
    targetId: newUser.id,
    metadata: { email: newUser.email },
    createdAt: now,
  });
  saveStore();

  const token = signAuthToken({
    sub: newUser.id,
    email: newUser.email,
    role: newUser.role,
    fullName: newUser.fullName,
  });

  return {
    user: toPublicUser(newUser),
    token,
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const store = getStore();
  const user = store.users.find((u) => u.email.toLowerCase() === input.email.toLowerCase());
  if (!user || !user.isActive) {
    return { error: 'Invalid email or password.' as const, status: 401 as const };
  }

  const matched = await bcrypt.compare(input.password, user.passwordHash);
  if (!matched) {
    return { error: 'Invalid email or password.' as const, status: 401 as const };
  }

  const now = new Date().toISOString();
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: user.id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    targetType: 'user',
    targetId: user.id,
    metadata: { role: user.role },
    createdAt: now,
  });
  saveStore();

  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
  });

  return {
    user: toPublicUser(user),
    token,
  };
}

export function getUserProfile(userId: string) {
  const store = getStore();
  const user = store.users.find((u) => u.id === userId);
  return user ? toPublicUser(user) : null;
}
