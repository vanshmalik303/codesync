import prisma from '../lib/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { getAccessKeyHash } from './workspaceAccess.js';
import {
  generateAccessKey,
  hashAccessKey,
  verifyAccessKey,
} from '../utils/accessKey.js';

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

const MAX_PATH_LENGTH = 200;

/** Allows "app.js" and "src/app.js", but not "/app.js", "src//app.js" or "../app.js". */
function isValidPath(path) {
  if (path.length > MAX_PATH_LENGTH || path.includes('\\')) return false;

  return path
    .split('/')
    .every(
      (part) =>
        part !== '' && part !== '.' && part !== '..' && part === part.trim()
    );
}

function validateFileNameOrThrow(rawName) {
  if (typeof rawName !== 'string' || !rawName.trim()) {
    throw new AppError('File name is required and cannot be empty.', 400);
  }
  const trimmed = rawName.trim();
  if (!isValidPath(trimmed)) {
    throw new AppError('Use a file name like app.js or src/app.js.', 400);
  }
  return trimmed;
}

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;

function validateIdentifierOrThrow(id, label) {
  if (typeof id !== 'string' || !SAFE_ID_REGEX.test(id.trim())) {
    throw new AppError(`Invalid ${label} format.`, 400);
  }
  return id.trim();
}

export async function ensureWorkspaceAuthorized(workspaceId, accessKey) {
  const validId = validateIdentifierOrThrow(workspaceId, 'workspace ID');
  const accessKeyHash = await getAccessKeyHash(validId);
  if (!accessKeyHash) {
    throw new AppError(`Workspace "${validId}" not found.`, 404);
  }
  if (typeof accessKey !== 'string' || !accessKey.trim()) {
    throw new AppError('Workspace access key is required.', 401);
  }
  if (!verifyAccessKey(accessKey, accessKeyHash)) {
    throw new AppError('Invalid workspace access key.', 403);
  }
  return validId;
}

export async function createWorkspace(rawBody) {
  const body = ensurePlainObject(rawBody);
  const { name } = body;

  if (name !== undefined && typeof name !== 'string') {
    throw new AppError('Workspace name must be a string.', 400);
  }

  const trimmedName = name === undefined ? 'Untitled Workspace' : name.trim();
  if (!trimmedName) {
    throw new AppError('Workspace name cannot be empty.', 400);
  }

  const accessKey = generateAccessKey();
  const created = await prisma.workspace.create({
    data: {
      name: trimmedName,
      accessKeyHash: hashAccessKey(accessKey),
      files: {
        create: [
          {
            name: 'index.js',
            language: 'javascript',
            content: '// Welcome to CodeSync\nconsole.log("Hello, CodeSync!");\n',
          },
        ],
      },
    },
    include: {
      files: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  const { accessKeyHash: _hash, ...safeWorkspace } = created;
  return { ...safeWorkspace, accessKey };
}

export async function getWorkspaceById(workspaceId, accessKey) {
  const validId = validateIdentifierOrThrow(workspaceId, 'workspace ID');

  const workspace = await prisma.workspace.findUnique({
    where: { id: validId },
    include: {
      files: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!workspace) {
    throw new AppError(`Workspace "${validId}" not found.`, 404);
  }

  if (typeof accessKey !== 'string' || !accessKey.trim()) {
    throw new AppError('Workspace access key is required.', 401);
  }
  if (!verifyAccessKey(accessKey, workspace.accessKeyHash)) {
    throw new AppError('Invalid workspace access key.', 403);
  }

  const { accessKeyHash: _hash, ...safeWorkspace } = workspace;
  return safeWorkspace;
}

export async function createFile(workspaceId, rawBody, accessKey) {
  const validWorkspaceId = await ensureWorkspaceAuthorized(
    workspaceId,
    accessKey
  );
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

  const existingDuplicate = await prisma.file.findFirst({
    where: {
      workspaceId: validWorkspaceId,
      name: {
        equals: normalizedName,
        mode: 'insensitive',
      },
    },
    select: { id: true },
  });

  if (existingDuplicate) {
    throw new AppError(
      `A file named "${normalizedName}" already exists in this workspace.`,
      400
    );
  }

  return prisma.file.create({
    data: {
      workspaceId: validWorkspaceId,
      name: normalizedName,
      language:
        language !== undefined
          ? language.trim()
          : detectLanguage(normalizedName),
      content: content !== undefined ? content : '',
    },
  });
}

export async function updateFile(workspaceId, fileId, rawBody, accessKey) {
  const validWorkspaceId = await ensureWorkspaceAuthorized(
    workspaceId,
    accessKey
  );
  const validFileId = validateIdentifierOrThrow(fileId, 'file ID');
  const updates = ensurePlainObject(rawBody);

  // Scoped lookup guarantees the file belongs to this specific workspace.
  const existing = await prisma.file.findFirst({
    where: { id: validFileId, workspaceId: validWorkspaceId },
  });

  if (!existing) {
    throw new AppError(
      `File "${validFileId}" not found in workspace "${validWorkspaceId}".`,
      404
    );
  }

  // Yjs WebSocket persistence is the single authoritative writer for file content.
  if (updates.content !== undefined) {
    throw new AppError(
      'File content is managed via real-time collaboration and cannot be overwritten via REST.',
      400
    );
  }

  const hasAnyField =
    updates.name !== undefined || updates.language !== undefined;

  if (!hasAnyField) {
    throw new AppError(
      'At least one metadata field (name or language) is required to update a file.',
      400
    );
  }

  let nextName = existing.name;

  if (updates.name !== undefined) {
    const trimmedName = validateFileNameOrThrow(updates.name);
    const duplicate = await prisma.file.findFirst({
      where: {
        workspaceId,
        id: { not: fileId },
        name: {
          equals: trimmedName,
          mode: 'insensitive',
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new AppError(
        `A file named "${trimmedName}" already exists in this workspace.`,
        400
      );
    }

    nextName = trimmedName;
  }

  if (
    updates.language !== undefined &&
    (typeof updates.language !== 'string' || !updates.language.trim())
  ) {
    throw new AppError('Language must be a non-empty string.', 400);
  }

  const nextLanguage =
    updates.language !== undefined
      ? updates.language.trim()
      : updates.name !== undefined
        ? detectLanguage(nextName)
        : existing.language;

  return prisma.file.update({
    where: { id: fileId },
    data: {
      name: nextName,
      language: nextLanguage,
    },
  });
}

export async function deleteFile(workspaceId, fileId, accessKey) {
  const validWorkspaceId = await ensureWorkspaceAuthorized(
    workspaceId,
    accessKey
  );
  const validFileId = validateIdentifierOrThrow(fileId, 'file ID');

  // Matching the workspace too means a file from another workspace cannot be deleted here.
  const { count } = await prisma.file.deleteMany({
    where: { id: validFileId, workspaceId: validWorkspaceId },
  });

  if (count === 0) {
    throw new AppError(
      `File "${validFileId}" not found in workspace "${validWorkspaceId}".`,
      404
    );
  }

  return { deletedId: validFileId };
}
