import prisma from '../lib/prisma.js';

// A workspace key never changes, so we only ask the database for it once.
const rememberedHashes = new Map();

/** Returns the hashed key of a workspace, or null if the workspace does not exist. */
export async function getAccessKeyHash(workspaceId) {
  if (rememberedHashes.has(workspaceId)) {
    return rememberedHashes.get(workspaceId);
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { accessKeyHash: true },
  });
  if (!workspace) return null;

  rememberedHashes.set(workspaceId, workspace.accessKeyHash);
  return workspace.accessKeyHash;
}
