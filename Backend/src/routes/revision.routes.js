import { Router } from 'express';
import { bookmarkQuestion, getRevisionList, unsaveQuestion } from '../controller/revision.controller.js';
import { verifyJwt } from '../middleware/auth.middleware.js';

const revisionRoutes = Router();

revisionRoutes.get('/', verifyJwt, getRevisionList);
revisionRoutes.post('/bookmark-question', verifyJwt, bookmarkQuestion);
revisionRoutes.delete('/:revisionId', verifyJwt, unsaveQuestion);

export { revisionRoutes };
