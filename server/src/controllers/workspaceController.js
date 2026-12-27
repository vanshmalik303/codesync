import * as workspaceService from '../services/workspaceService.js';
import { broadcastToRoom } from '../websocket/wsServer.js';

function getAccessKey(req) {
  return req.headers['x-workspace-key'];
}

/** Tells everyone in the workspace about a file. The code inside is not sent. */
function announceFile(req, type, { id, name, language }) {
  broadcastToRoom(req.params.workspaceId, {
    type,
    payload: { id, name, language },
  });
}

export async function createWorkspace(req, res, next) {
  try {
    const workspace = await workspaceService.createWorkspace(req.body);
    res.status(201).json({ success: true, data: workspace });
  } catch (err) {
    next(err);
  }
}

export async function getWorkspace(req, res, next) {
  try {
    const workspace = await workspaceService.getWorkspaceById(
      req.params.workspaceId,
      getAccessKey(req)
    );
    res.status(200).json({ success: true, data: workspace });
  } catch (err) {
    next(err);
  }
}

export async function getFilesWithCode(req, res, next) {
  try {
    const files = await workspaceService.getFilesWithCode(
      req.params.workspaceId,
      getAccessKey(req)
    );
    res.status(200).json({ success: true, data: files });
  } catch (err) {
    next(err);
  }
}

export async function createFile(req, res, next) {
  try {
    const file = await workspaceService.createFile(
      req.params.workspaceId,
      req.body,
      getAccessKey(req)
    );
    announceFile(req, 'file-created', file);
    res.status(201).json({ success: true, data: file });
  } catch (err) {
    next(err);
  }
}

export async function importFiles(req, res, next) {
  try {
    const result = await workspaceService.importFiles(
      req.params.workspaceId,
      req.body,
      getAccessKey(req)
    );
    broadcastToRoom(req.params.workspaceId, { type: 'files-imported' });
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function updateFile(req, res, next) {
  try {
    const file = await workspaceService.updateFile(
      req.params.workspaceId,
      req.params.fileId,
      req.body,
      getAccessKey(req)
    );
    announceFile(req, 'file-renamed', file);
    res.status(200).json({ success: true, data: file });
  } catch (err) {
    next(err);
  }
}

export async function deleteFile(req, res, next) {
  try {
    const result = await workspaceService.deleteFile(
      req.params.workspaceId,
      req.params.fileId,
      getAccessKey(req)
    );
    announceFile(req, 'file-deleted', { id: req.params.fileId });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
