import { Router } from 'express';
import * as workspaceController from '../controllers/workspaceController.js';

const router = Router();

router.post('/', workspaceController.createWorkspace);
router.get('/:workspaceId', workspaceController.getWorkspace);
router.get('/:workspaceId/files', workspaceController.getFilesWithCode);
router.post('/:workspaceId/files', workspaceController.createFile);
router.post('/:workspaceId/files/import', workspaceController.importFiles);
router.patch('/:workspaceId/files/:fileId', workspaceController.updateFile);
router.delete('/:workspaceId/files/:fileId', workspaceController.deleteFile);

export default router;
