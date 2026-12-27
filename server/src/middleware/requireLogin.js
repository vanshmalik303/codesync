import { AppError } from './errorHandler.js';
import { findSessionByToken } from '../services/authService.js';
import { readCookie } from '../utils/cookies.js';

export const SESSION_COOKIE = 'codesync_session';

export async function requireLogin(req, res, next) {
  try {
    const session = await findSessionByToken(readCookie(req, SESSION_COOKIE));
    if (!session) {
      throw new AppError('Please log in to continue.', 401);
    }
    req.session = session;
    next();
  } catch (err) {
    next(err);
  }
}
