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

function ensurePlainObject(body) {
  if (body === undefined || body === null) return {};
  if (typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Request body must be a JSON object.', 400);
  }
  return body;
}

function validateFileNameOrThrow(rawName) {
  if (typeof rawName !== 'string' || !rawName.trim()) {
    throw new AppError('File name is required and cannot be empty.', 400);
  }
  const trimmed = rawName.trim();
  if (/[\\/]/.test(trimmed)) {
    throw new AppError('File name cannot contain slashes.', 400);
  }
  return trimmed;
}

function getWorkspaceOrThrow(workspaceId) {
  if (typeof workspaceId !== 'string' || !workspaceId.trim()) {
    throw new AppError('Workspace ID is required.', 400);
  }
  const workspace = workspaces.get(workspaceId);
  if (!workspace) {
    throw new AppError(`Workspace "${workspaceId}" not found.`, 404);
  }
  return workspace;
}

export function createWorkspace(rawBody) {
  const body = ensurePlainObject(rawBody);
  const { name } = body;

  if (name !== undefined && typeof name !== 'string') {
    throw new AppError('Workspace name must be a string.', 400);
  }

  const trimmedName =
    name === undefined ? 'Untitled Workspace' : name.trim();

  if (!trimmedName) {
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

export function createFile(workspaceId, rawBody) {
  const workspace = getWorkspaceOrThrow(workspaceId);
  const body = ensurePlainObject(rawBody);
  const { name, language, content } = body;

  const normalizedName = validateFileNameOrThrow(name);

  if (
    language !== undefined &&
    (typeof language !== 'string' || !language.trim())
  ) {
    throw new AppError('Language must be a non-empty string.', 400);
  }

  if (content !== undefined && typeof content !== 'string') {
    throw new AppError('File content must be a string.', 400);
  }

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
      language !== undefined
        ? language.trim()
        : detectLanguage(normalizedName),
    content: content !== undefined ? content : '',
    updatedAt: new Date().toISOString(),
  };

  workspace.files.push(newFile);
  return newFile;
}

export function updateFile(workspaceId, fileId, rawBody) {
  const workspace = getWorkspaceOrThrow(workspaceId);
  const updates = ensurePlainObject(rawBody);

  // Scoped lookup ensures the file belongs to this specific workspace.
  const fileIndex = workspace.files.findIndex((file) => file.id === fileId);
  if (fileIndex === -1) {
    throw new AppError(
      `File "${fileId}" not found in workspace "${workspaceId}".`,
      404
    );
  }

  const hasAnyField =
    updates.name !== undefined ||
    updates.language !== undefined ||
    updates.content !== undefined;

  if (!hasAnyField) {
    throw new AppError(
      'At least one field (name, language, or content) is required to update a file.',
      400
    );
  }

  const existing = workspace.files[fileIndex];
  let nextName = existing.name;

  if (updates.name !== undefined) {
    const trimmedName = validateFileNameOrThrow(updates.name);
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

  if (updates.content !== undefined && typeof updates.content !== 'string') {
    throw new AppError('File content must be a string.', 400);
  }

  if (
    updates.language !== undefined &&
    (typeof updates.language !== 'string' || !updates.language.trim())
  ) {
    throw new AppError('Language must be a non-empty string.', 400);
  }

  const nextContent =
    updates.content !== undefined ? updates.content : existing.content;

  const nextLanguage =
    updates.language !== undefined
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

  // Scoped lookup ensures a file from another workspace cannot be deleted here.
  const fileIndex = workspace.files.findIndex((file) => file.id === fileId);
  if (fileIndex === -1) {
    throw new AppError(
      `File "${fileId}" not found in workspace "${workspaceId}".`,
      404
    );
  }

  workspace.files.splice(fileIndex, 1);
  return { deletedId: fileId };
}
