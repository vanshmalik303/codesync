import * as workspaceService from '../services/workspaceService.js';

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
      req.params.workspaceId
    );
    res.status(200).json({ success: true, data: workspace });
  } catch (err) {
    next(err);
  }
}

export async function createFile(req, res, next) {
  try {
    const file = await workspaceService.createFile(
      req.params.workspaceId,
      req.body
    );
    res.status(201).json({ success: true, data: file });
  } catch (err) {
    next(err);
  }
}

export async function updateFile(req, res, next) {
  try {
    const file = await workspaceService.updateFile(
      req.params.workspaceId,
      req.params.fileId,
      req.body
    );
    res.status(200).json({ success: true, data: file });
  } catch (err) {
    next(err);
  }
}

export async function deleteFile(req, res, next) {
  try {
    const result = await workspaceService.deleteFile(
      req.params.workspaceId,
      req.params.fileId
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
