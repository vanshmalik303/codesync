import * as workspaceService from '../services/workspaceService.js';

export function createWorkspace(req, res, next) {
  try {
    const workspace = workspaceService.createWorkspace(req.body);
    res.status(201).json({ success: true, data: workspace });
  } catch (err) {
    next(err);
  }
}

export function getWorkspace(req, res, next) {
  try {
    const workspace = workspaceService.getWorkspaceById(
      req.params.workspaceId
    );
    res.status(200).json({ success: true, data: workspace });
  } catch (err) {
    next(err);
  }
}

export function createFile(req, res, next) {
  try {
    const file = workspaceService.createFile(
      req.params.workspaceId,
      req.body
    );
    res.status(201).json({ success: true, data: file });
  } catch (err) {
    next(err);
  }
}

export function updateFile(req, res, next) {
  try {
    const file = workspaceService.updateFile(
      req.params.workspaceId,
      req.params.fileId,
      req.body
    );
    res.status(200).json({ success: true, data: file });
  } catch (err) {
    next(err);
  }
}

export function deleteFile(req, res, next) {
  try {
    const result = workspaceService.deleteFile(
      req.params.workspaceId,
      req.params.fileId
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
