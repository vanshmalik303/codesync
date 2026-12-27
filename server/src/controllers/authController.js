import crypto from 'node:crypto';
import * as authService from '../services/authService.js';
import { AppError } from '../middleware/errorHandler.js';
import { SESSION_COOKIE } from '../middleware/requireLogin.js';
import { readCookie } from '../utils/cookies.js';

const { CLIENT_URL, SESSION_DURATION_MS } = authService;
const STATE_COOKIE = 'codesync_login_state';
const STATE_DURATION_MS = 10 * 60 * 1000;
const MAX_NAME_LENGTH = 24;

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: CLIENT_URL.startsWith('https://'),
};

function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    ...COOKIE_OPTIONS,
    maxAge: SESSION_DURATION_MS,
  });
}

export function startLogin(req, res) {
  const { provider } = req.params;
  if (!authService.isProviderReady(provider)) {
    console.error(`[AUTH] ${provider} client ID or secret is missing.`);
    res.redirect(`${CLIENT_URL}/?login=failed`);
    return;
  }

  // The provider sends this value back, which proves this browser began the login.
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie(STATE_COOKIE, state, {
    ...COOKIE_OPTIONS,
    maxAge: STATE_DURATION_MS,
  });
  res.redirect(authService.getAuthorizeUrl(provider, state));
}

export async function finishLogin(req, res) {
  const { provider } = req.params;
  const { code, state } = req.query;
  const expectedState = readCookie(req, STATE_COOKIE);
  res.clearCookie(STATE_COOKIE, COOKIE_OPTIONS);

  try {
    if (typeof code !== 'string' || !expectedState || state !== expectedState) {
      throw new Error('Login was cancelled or its state did not match.');
    }
    const token = await authService.logIn(provider, code);
    setSessionCookie(res, token);
    res.redirect(CLIENT_URL);
  } catch (err) {
    console.error(`[AUTH] ${provider} login failed:`, err.message);
    res.redirect(`${CLIENT_URL}/?login=failed`);
  }
}

export async function logInAsGuest(req, res, next) {
  try {
    const { name } = req.body;
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    if (!trimmedName || trimmedName.length > MAX_NAME_LENGTH) {
      throw new AppError(
        `Enter a name of 1 to ${MAX_NAME_LENGTH} characters.`,
        400
      );
    }
    setSessionCookie(res, await authService.logInAsGuest(trimmedName));
    res.status(201).json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
}

export function getCurrentUser(req, res) {
  const { id, user } = req.session;
  res.set('Cache-Control', 'no-store');
  // The session ID is a hash: it opens the live editing socket but cannot be used as the cookie.
  res.json({ success: true, data: { name: user.name, sessionId: id } });
}

export async function logOut(req, res, next) {
  try {
    await authService.logOut(req.session.id);
    res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
}
