import crypto from 'node:crypto';
import { AppError } from '../middleware/errorHandler.js';

// Temporary in-memory store: Map<workspaceId, workspaceObject>.
// All data resets when the server restarts (until PostgreSQL + Prisma are added).
const workspaces = new Map();

const EXTENSION_TO_LANGUAGE = {
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  py: 'python',
  html: 'html',
  htm: 'html',
  css: 'css',
};

function detectLanguage(filename) {
  const parts = filename.trim().toLowerCase().split('.');
  if (parts.length < 2) return 'plaintext';
  return EXTENSION_TO_LANGUAGE[parts[parts.length - 1]] || 'plaintext';
}

function getWorkspaceOrThrow(workspaceId) {
  const workspace = workspaces.get(workspaceId);
  if (!workspace) {
    throw new AppError(`Workspace "${workspaceId}" not found.`, 404);
  }
  return workspace;
}

export function createWorkspace({ name } = {}) {
  const trimmedName =
    typeof name === 'string' ? name.trim() : 'Untitled Workspace';

  if (typeof name === 'string' && !trimmedName) {
    throw new AppError('Workspace name cannot be empty.', 400);
  }

  const now = new Date().toISOString();
  const workspace = {
    id: `ws-${crypto.randomUUID()}`,
    name: trimmedName,
    files: [
      {
        id: `file-${crypto.randomUUID()}`,
        name: 'index.js',
        language: 'javascript',
        content: '// Welcome to CodeSync\nconsole.log("Hello, CodeSync!");\n',
        updatedAt: now,
      },
    ],
    createdAt: now,
  };

  workspaces.set(workspace.id, workspace);
  return workspace;
}

export function getWorkspaceById(workspaceId) {
  return getWorkspaceOrThrow(workspaceId);
}

export function createFile(workspaceId, { name, language, content } = {}) {
  const workspace = getWorkspaceOrThrow(workspaceId);

  if (typeof name !== 'string' || !name.trim()) {
    throw new AppError('File name is required.', 400);
  }

  const normalizedName = name.trim();
  const duplicate = workspace.files.some(
    (file) => file.name.toLowerCase() === normalizedName.toLowerCase()
  );

  if (duplicate) {
    throw new AppError(
      `A file named "${normalizedName}" already exists in this workspace.`,
      400
    );
  }

  const newFile = {
    id: `file-${crypto.randomUUID()}`,
    name: normalizedName,
    language:
      typeof language === 'string' && language.trim()
        ? language.trim()
        : detectLanguage(normalizedName),
    content: typeof content === 'string' ? content : '',
    updatedAt: new Date().toISOString(),
  };

  workspace.files.push(newFile);
  return newFile;
}

export function updateFile(workspaceId, fileId, updates = {}) {
  const workspace = getWorkspaceOrThrow(workspaceId);
  const fileIndex = workspace.files.findIndex((file) => file.id === fileId);

  if (fileIndex === -1) {
    throw new AppError(`File "${fileId}" not found.`, 404);
  }

  const existing = workspace.files[fileIndex];
  let nextName = existing.name;

  if (updates.name !== undefined) {
    if (typeof updates.name !== 'string' || !updates.name.trim()) {
      throw new AppError('File name cannot be empty.', 400);
    }

    const trimmedName = updates.name.trim();
    const duplicate = workspace.files.some(
      (file) =>
        file.id !== fileId &&
        file.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (duplicate) {
      throw new AppError(
        `A file named "${trimmedName}" already exists in this workspace.`,
        400
      );
    }

    nextName = trimmedName;
  }

  const nextContent =
    updates.content !== undefined
      ? typeof updates.content === 'string'
        ? updates.content
        : existing.content
      : existing.content;

  if (updates.content !== undefined && typeof updates.content !== 'string') {
    throw new AppError('File content must be a string.', 400);
  }

  const nextLanguage =
    typeof updates.language === 'string' && updates.language.trim()
      ? updates.language.trim()
      : updates.name !== undefined
        ? detectLanguage(nextName)
        : existing.language;

  const updatedFile = {
    ...existing,
    name: nextName,
    language: nextLanguage,
    content: nextContent,
    updatedAt: new Date().toISOString(),
  };

  workspace.files[fileIndex] = updatedFile;
  return updatedFile;
}

export function deleteFile(workspaceId, fileId) {
  const workspace = getWorkspaceOrThrow(workspaceId);
  const fileIndex = workspace.files.findIndex((file) => file.id === fileId);

  if (fileIndex === -1) {
    throw new AppError(`File "${fileId}" not found.`, 404);
  }

  workspace.files.splice(fileIndex, 1);
  return { deletedId: fileId };
}
