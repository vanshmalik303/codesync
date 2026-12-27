import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

process.env.GOOGLE_CLIENT_ID = 'test-id';
process.env.GOOGLE_CLIENT_SECRET = 'test-secret';

const sessions = new Map();
let databaseLookups = 0;
const testUser = { id: 'user-1', name: 'Asha' };

vi.mock('../src/lib/prisma.js', () => ({
  default: {
    user: { upsert: async () => testUser, create: async () => testUser },
    session: {
      create: async ({ data }) => sessions.set(data.id, data),
      findUnique: async ({ where }) => {
        databaseLookups += 1;
        const session = sessions.get(where.id);
        return session ? { ...session, user: testUser } : null;
      },
      deleteMany: async ({ where }) => sessions.delete(where.id),
    },
  },
}));

const { createApp } = await import('../src/app.js');
const app = createApp();
const realFetch = globalThis.fetch;

function getCookie(res, name) {
  const cookies = res.headers['set-cookie'] || [];
  return cookies.find((c) => c.startsWith(`${name}=`))?.split(';')[0];
}

async function logIn() {
  const start = await request(app).get('/api/auth/google/login');
  const state = new URL(start.headers.location).searchParams.get('state');
  const res = await request(app)
    .get(`/api/auth/google/callback?code=abc&state=${state}`)
    .set('Cookie', getCookie(start, 'codesync_login_state'));
  return getCookie(res, 'codesync_session');
}

describe('Login', () => {
  beforeEach(() => {
    sessions.clear();
    // Stand in for Google's token and profile endpoints.
    globalThis.fetch = async (url) =>
      Response.json(
        url.includes('token')
          ? { access_token: 'token' }
          : { sub: '42', name: 'Asha' }
      );
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('blocks workspaces until the user logs in', async () => {
    const res = await request(app).post('/api/workspaces').send({});
    expect(res.status).toBe(401);
  });

  it('logs in, returns the user, and logs out', async () => {
    const cookie = await logIn();

    const me = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(me.status).toBe(200);
    expect(me.body.data.name).toBe('Asha');

    await request(app).post('/api/auth/logout').set('Cookie', cookie);
    const after = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(after.status).toBe(401);
  });

  it('lets a guest in with a name, but not without one', async () => {
    const noName = await request(app).post('/api/auth/guest').send({ name: ' ' });
    expect(noName.status).toBe(400);

    const guest = await request(app)
      .post('/api/auth/guest')
      .send({ name: 'Asha' });
    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', getCookie(guest, 'codesync_session'));
    expect(me.status).toBe(200);
  });

  it('never accepts the public session ID as a login cookie', async () => {
    const cookie = await logIn();
    const me = await request(app).get('/api/auth/me').set('Cookie', cookie);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `codesync_session=${me.body.data.sessionId}`);
    expect(res.status).toBe(401);
  });

  it('asks the database only once when requests come close together', async () => {
    const cookie = await logIn();
    databaseLookups = 0;

    await request(app).get('/api/auth/me').set('Cookie', cookie);
    await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(databaseLookups).toBe(1);
  });

  it('rejects an expired session', async () => {
    const cookie = await logIn();
    for (const session of sessions.values()) session.expiresAt = new Date(0);

    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });

  it('refuses a login this browser did not start', async () => {
    const res = await request(app)
      .get('/api/auth/google/callback?code=abc&state=forged')
      .set('Cookie', 'codesync_login_state=real');

    expect(res.headers.location).toContain('login=failed');
    expect(getCookie(res, 'codesync_session')).toBeUndefined();
  });
});
