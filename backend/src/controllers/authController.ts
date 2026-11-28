import { Request, Response } from 'express';
import { getUserProfile, loginUser, registerUser } from '../services/authService.js';
import { loginSchema, registerSchema } from '../validators/authValidator.js';

export async function registerHandler(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid registration data.',
    });
    return;
  }

  const result = await registerUser(parsed.data);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }

  res.status(201).json({
    success: true,
    data: result,
  });
}

export async function loginHandler(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid login credentials.',
    });
    return;
  }

  const result = await loginUser(parsed.data);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }

  res.json({
    success: true,
    data: result,
  });
}

export function meHandler(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Authentication required.' });
    return;
  }

  const profile = getUserProfile(req.user.sub);
  if (!profile) {
    res.status(404).json({ success: false, error: 'Account not found.' });
    return;
  }

  res.json({
    success: true,
    data: profile,
  });
}

export function logoutHandler(_req: Request, res: Response) {
  res.json({
    success: true,
    data: { message: 'Signed out cleanly. Discard client session token.' },
  });
}
