import crypto from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Isolated in-memory Prisma double so tests never touch production/dev PostgreSQL.
const store = {
  workspaces: new Map(),
  files: new Map(),
};

vi.mock('../src/lib/prisma.js', () => ({
  default: {
    workspace: {
      create: async ({ data }) => {
        const now = new Date().toISOString();
        const workspace = {
          id: `ws-${crypto.randomUUID()}`,
          name: data.name,
          accessKeyHash: data.accessKeyHash,
          createdAt: now,
          updatedAt: now,
        };
        store.workspaces.set(workspace.id, workspace);

        const createdFiles = (data.files?.create || []).map((f) => {
          const file = {
            id: `file-${crypto.randomUUID()}`,
            workspaceId: workspace.id,
            name: f.name,
            language: f.language,
            content: f.content || '',
            createdAt: now,
            updatedAt: now,
          };
          store.files.set(file.id, file);
          return file;
        });

        return { ...workspace, files: createdFiles };
      },
      findUnique: async ({ where, select }) => {
        const ws = store.workspaces.get(where.id);
        if (!ws) return null;
        if (select) {
          const picked = {};
          for (const key of Object.keys(select)) {
            if (select[key]) picked[key] = ws[key];
          }
          return picked;
        }
        const files = Array.from(store.files.values()).filter(
          (f) => f.workspaceId === ws.id
        );
        return { ...ws, files };
      },
    },
    file: {
      findFirst: async ({ where }) => {
        return (
          Array.from(store.files.values()).find((file) => {
            if (where.workspaceId && file.workspaceId !== where.workspaceId) {
              return false;
            }
            if (where.id && typeof where.id === 'string' && file.id !== where.id) {
              return false;
            }
            if (where.id?.not && file.id === where.id.not) {
              return false;
            }
            if (where.name?.equals) {
              return file.name.toLowerCase() === where.name.equals.toLowerCase();
            }
            return true;
          }) || null
        );
      },
      create: async ({ data }) => {
        const now = new Date().toISOString();
        const file = {
          id: `file-${crypto.randomUUID()}`,
          workspaceId: data.workspaceId,
          name: data.name,
          language: data.language,
          content: data.content || '',
          createdAt: now,
          updatedAt: now,
        };
        store.files.set(file.id, file);
        return file;
      },
      findMany: async ({ where }) =>
        Array.from(store.files.values()).filter(
          (file) => file.workspaceId === where.workspaceId
        ),
      createMany: async ({ data }) => {
        for (const file of data) {
          const id = `file-${crypto.randomUUID()}`;
          store.files.set(id, { id, ...file });
        }
        return { count: data.length };
      },
      update: async ({ where, data }) => {
        const existing = store.files.get(where.id);
        if (!existing) return null;
        const updated = {
          ...existing,
          ...data,
          updatedAt: new Date().toISOString(),
        };
        store.files.set(where.id, updated);
        return updated;
      },
      deleteMany: async ({ where }) => ({
        count: store.files.delete(where.id) ? 1 : 0,
      }),
    },
  },
}));

// Login has its own tests in auth.test.js.
vi.mock('../src/middleware/requireLogin.js', () => ({
  SESSION_COOKIE: 'codesync_session',
  requireLogin: (req, res, next) => next(),
}));

const { createApp } = await import('../src/app.js');
const app = createApp();

describe('Workspace & File REST API', () => {
  beforeEach(() => {
    store.workspaces.clear();
    store.files.clear();
  });

  it('creates and fetches a workspace with valid access key (201, 200)', async () => {
    const createRes = await request(app)
      .post('/api/workspaces')
      .send({ name: 'Test Space' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.accessKey).toBeTruthy();
    expect(createRes.body.data.accessKeyHash).toBeUndefined();
    expect(createRes.body.data.files).toHaveLength(1);

    const { id, accessKey } = createRes.body.data;

    const getRes = await request(app)
      .get(`/api/workspaces/${id}`)
      .set('x-workspace-key', accessKey);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.name).toBe('Test Space');
  });

  it('rejects missing (401) or wrong (403) workspace access key', async () => {
    const createRes = await request(app)
      .post('/api/workspaces')
      .send({ name: 'Protected Space' });
    const { id } = createRes.body.data;

    const missingRes = await request(app).get(`/api/workspaces/${id}`);
    expect(missingRes.status).toBe(401);

    const wrongRes = await request(app)
      .get(`/api/workspaces/${id}`)
      .set('x-workspace-key', 'wrong-key');
    expect(wrongRes.status).toBe(403);
  });

  it('returns 404 for a missing workspace', async () => {
    const res = await request(app)
      .get('/api/workspaces/non-existent-id')
      .set('x-workspace-key', 'any-key');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('imports a folder without overwriting existing files', async () => {
    const wsRes = await request(app).post('/api/workspaces').send({});
    const { id, accessKey } = wsRes.body.data;
    const importFiles = (files) =>
      request(app)
        .post(`/api/workspaces/${id}/files/import`)
        .set('x-workspace-key', accessKey)
        .send({ files });

    // index.js already exists in every new workspace.
    const res = await importFiles([
      { name: 'index.js', content: 'overwritten?' },
      { name: 'src/big.py', content: 'x'.repeat(150 * 1024) },
    ]);
    expect(res.status).toBe(201);
    expect(res.body.data.importedCount).toBe(1);

    const saved = Array.from(store.files.values());
    expect(saved.find((f) => f.name === 'index.js').content).toContain('Welcome');
    expect(saved.find((f) => f.name === 'src/big.py').language).toBe('python');

    // The download returns the code, but only with the right key.
    const download = await request(app)
      .get(`/api/workspaces/${id}/files`)
      .set('x-workspace-key', accessKey);
    expect(download.body.data).toHaveLength(2);
    expect(download.body.data[0].content).toContain('Welcome');

    const wrongKey = await request(app)
      .get(`/api/workspaces/${id}/files`)
      .set('x-workspace-key', 'wrong-key');
    expect(wrongKey.status).toBe(403);

    const unsafe = await importFiles([{ name: '../a.js', content: '' }]);
    expect(unsafe.status).toBe(400);
    const binary = await importFiles([{ name: 'a.png', content: 'a\0b' }]);
    expect(binary.status).toBe(400);
  });

  it('creates, prevents duplicates, renames, and deletes a file', async () => {
    const wsRes = await request(app)
      .post('/api/workspaces')
      .send({ name: 'Files Space' });
    const { id: wsId, accessKey } = wsRes.body.data;

    // Create file
    const createRes = await request(app)
      .post(`/api/workspaces/${wsId}/files`)
      .set('x-workspace-key', accessKey)
      .send({ name: 'app.py' });
    expect(createRes.status).toBe(201);
    const fileId = createRes.body.data.id;

    // Duplicate prevention (400)
    const dupRes = await request(app)
      .post(`/api/workspaces/${wsId}/files`)
      .set('x-workspace-key', accessKey)
      .send({ name: 'APP.PY' });
    expect(dupRes.status).toBe(400);

    // Files can live in folders, but not outside the workspace
    const folderRes = await request(app)
      .post(`/api/workspaces/${wsId}/files`)
      .set('x-workspace-key', accessKey)
      .send({ name: 'src/app.py' });
    expect(folderRes.status).toBe(201);

    const unsafeRes = await request(app)
      .post(`/api/workspaces/${wsId}/files`)
      .set('x-workspace-key', accessKey)
      .send({ name: '../app.py' });
    expect(unsafeRes.status).toBe(400);

    // Rename file (200)
    const renameRes = await request(app)
      .patch(`/api/workspaces/${wsId}/files/${fileId}`)
      .set('x-workspace-key', accessKey)
      .send({ name: 'main.py' });
    expect(renameRes.status).toBe(200);
    expect(renameRes.body.data.name).toBe('main.py');

    // Reject content overwrite via REST (400)
    const contentRes = await request(app)
      .patch(`/api/workspaces/${wsId}/files/${fileId}`)
      .set('x-workspace-key', accessKey)
      .send({ content: 'stale' });
    expect(contentRes.status).toBe(400);

    // Delete file (200)
    const deleteRes = await request(app)
      .delete(`/api/workspaces/${wsId}/files/${fileId}`)
      .set('x-workspace-key', accessKey);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.deletedId).toBe(fileId);
  });
});
