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
        if (select?.id) return { id: ws.id };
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
      delete: async ({ where }) => {
        const existing = store.files.get(where.id);
        store.files.delete(where.id);
        return existing;
      },
    },
  },
}));

const { createApp } = await import('../src/app.js');
const app = createApp();

describe('Workspace & File REST API', () => {
  beforeEach(() => {
    store.workspaces.clear();
    store.files.clear();
  });

  it('creates and fetches a workspace (201, 200)', async () => {
    const createRes = await request(app)
      .post('/api/workspaces')
      .send({ name: 'Test Space' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.files).toHaveLength(1);

    const getRes = await request(app).get(
      `/api/workspaces/${createRes.body.data.id}`
    );
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.name).toBe('Test Space');
  });

  it('returns 404 for a missing workspace', async () => {
    const res = await request(app).get('/api/workspaces/non-existent-id');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('creates, prevents duplicates, renames, and deletes a file', async () => {
    const wsRes = await request(app)
      .post('/api/workspaces')
      .send({ name: 'Files Space' });
    const wsId = wsRes.body.data.id;

    // Create file
    const createRes = await request(app)
      .post(`/api/workspaces/${wsId}/files`)
      .send({ name: 'app.py' });
    expect(createRes.status).toBe(201);
    const fileId = createRes.body.data.id;

    // Duplicate prevention (400)
    const dupRes = await request(app)
      .post(`/api/workspaces/${wsId}/files`)
      .send({ name: 'APP.PY' });
    expect(dupRes.status).toBe(400);

    // Rename file (200)
    const renameRes = await request(app)
      .patch(`/api/workspaces/${wsId}/files/${fileId}`)
      .send({ name: 'main.py' });
    expect(renameRes.status).toBe(200);
    expect(renameRes.body.data.name).toBe('main.py');

    // Reject content overwrite via REST (400)
    const contentRes = await request(app)
      .patch(`/api/workspaces/${wsId}/files/${fileId}`)
      .send({ content: 'stale' });
    expect(contentRes.status).toBe(400);

    // Delete file (200)
    const deleteRes = await request(app).delete(
      `/api/workspaces/${wsId}/files/${fileId}`
    );
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.deletedId).toBe(fileId);
  });
});
