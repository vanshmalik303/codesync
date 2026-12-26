import prisma from '../lib/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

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

async function ensureWorkspaceExists(workspaceId) {
  if (typeof workspaceId !== 'string' || !workspaceId.trim()) {
    throw new AppError('Workspace ID is required.', 400);
  }
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true },
  });
  if (!workspace) {
    throw new AppError(`Workspace "${workspaceId}" not found.`, 404);
  }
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

  return prisma.workspace.create({
    data: {
      name: trimmedName,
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
}

export async function getWorkspaceById(workspaceId) {
  if (typeof workspaceId !== 'string' || !workspaceId.trim()) {
    throw new AppError('Workspace ID is required.', 400);
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      files: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!workspace) {
    throw new AppError(`Workspace "${workspaceId}" not found.`, 404);
  }

  return workspace;
}

export async function createFile(workspaceId, rawBody) {
  await ensureWorkspaceExists(workspaceId);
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
      workspaceId,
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
      workspaceId,
      name: normalizedName,
      language:
        language !== undefined
          ? language.trim()
          : detectLanguage(normalizedName),
      content: content !== undefined ? content : '',
    },
  });
}

export async function updateFile(workspaceId, fileId, rawBody) {
  await ensureWorkspaceExists(workspaceId);
  const updates = ensurePlainObject(rawBody);

  // Scoped lookup guarantees the file belongs to this specific workspace.
  const existing = await prisma.file.findFirst({
    where: { id: fileId, workspaceId },
  });

  if (!existing) {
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

  return prisma.file.update({
    where: { id: fileId },
    data: {
      name: nextName,
      language: nextLanguage,
      content: nextContent,
    },
  });
}

export async function deleteFile(workspaceId, fileId) {
  await ensureWorkspaceExists(workspaceId);

  // Scoped lookup guarantees a file from another workspace cannot be deleted here.
  const existing = await prisma.file.findFirst({
    where: { id: fileId, workspaceId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(
      `File "${fileId}" not found in workspace "${workspaceId}".`,
      404
    );
  }

  await prisma.file.delete({
    where: { id: fileId },
  });

  return { deletedId: fileId };
}
