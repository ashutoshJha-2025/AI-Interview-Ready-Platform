import { Router } from 'express';
import { getPerformance } from '../controller/performance.controller.js';
import { verifyJwt } from '../middleware/auth.middleware.js';

const performanceRoutes = Router();

performanceRoutes.get('/', verifyJwt, getPerformance);

export { performanceRoutes };