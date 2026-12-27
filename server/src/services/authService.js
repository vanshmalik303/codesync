import crypto from 'node:crypto';
import prisma from '../lib/prisma.js';
import { AUTH_PROVIDERS } from '../config/authProviders.js';

export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10000;

// Remember a login for one minute, so most requests skip the database.
// shortcut: works for one server, use Redis if you ever run several.
const REMEMBER_LOGIN_MS = 60 * 1000;
const rememberedLogins = new Map();

export const CLIENT_URL = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')[0]
  .trim();

function getCallbackUrl(providerName) {
  return `${CLIENT_URL}/api/auth/${providerName}/callback`;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function isProviderReady(providerName) {
  const { clientId, clientSecret } = AUTH_PROVIDERS[providerName];
  return Boolean(clientId && clientSecret);
}

/** Builds the Google or GitHub page where the user approves the login. */
export function getAuthorizeUrl(providerName, state) {
  const { authorizeUrl, clientId, scope } = AUTH_PROVIDERS[providerName];
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getCallbackUrl(providerName),
    response_type: 'code',
    scope,
    state,
  });
  return `${authorizeUrl}?${params}`;
}

async function fetchJson(url, options) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${new URL(url).host} responded with ${response.status}.`);
  }
  return response.json();
}

/** Trades the one-time code from the provider for the user's profile. */
async function fetchProfile(providerName, code) {
  const provider = AUTH_PROVIDERS[providerName];

  const token = await fetchJson(provider.tokenUrl, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: provider.clientId,
      client_secret: provider.clientSecret,
      redirect_uri: getCallbackUrl(providerName),
      grant_type: 'authorization_code',
      code,
    }),
  });

  const profile = await fetchJson(provider.profileUrl, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token.access_token}`,
    },
  });

  const { providerId, name } = provider.readProfile(profile);
  if (!providerId) {
    throw new Error(`${providerName} did not return a user ID.`);
  }
  return { providerId, name: name || 'CodeSync user' };
}

/** Starts a session and returns the secret value for the login cookie. */
async function createSession(userId) {
  await prisma.session.deleteMany({
    where: { userId, expiresAt: { lt: new Date() } },
  });

  const token = crypto.randomBytes(32).toString('hex');
  await prisma.session.create({
    data: {
      id: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
    },
  });
  return token;
}

/** Creates the account on first login, then starts a session. */
export async function logIn(providerName, code) {
  const { providerId, name } = await fetchProfile(providerName, code);

  const user = await prisma.user.upsert({
    where: {
      provider_providerId: { provider: providerName, providerId },
    },
    create: { provider: providerName, providerId, name },
    update: { name },
  });
  return createSession(user.id);
}

/** Starts a session for someone who only gives a name. */
export async function logInAsGuest(name) {
  // shortcut: guest rows are never deleted, add a cleanup job if the table grows large.
  const user = await prisma.user.create({
    data: { provider: 'guest', providerId: crypto.randomUUID(), name },
  });
  return createSession(user.id);
}

export async function findSessionById(sessionId) {
  if (!sessionId) return null;

  const remembered = rememberedLogins.get(sessionId);
  if (remembered && remembered.forgetAt > Date.now()) {
    return remembered.session;
  }
  rememberedLogins.delete(sessionId);

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { user: true },
  });
  if (!session || session.expiresAt <= new Date()) return null;

  const forgetAt = Date.now() + REMEMBER_LOGIN_MS;
  rememberedLogins.set(sessionId, { session, forgetAt });
  return session;
}

export async function findSessionByToken(token) {
  return token ? findSessionById(hashToken(token)) : null;
}

export async function logOut(sessionId) {
  await prisma.session.deleteMany({ where: { id: sessionId } });
  rememberedLogins.delete(sessionId);
}
