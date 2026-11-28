import { Router } from 'express';
import {
    getAllInterview,
    getHomeDashboard,
    getInterviewResult,
} from '../controller/history.controller.js';
import { verifyJwt } from '../middleware/auth.middleware.js';

const historyRoutes = Router();

historyRoutes.get('/interviews', verifyJwt, getAllInterview);
historyRoutes.get('/interviews/:interviewId/result', verifyJwt, getInterviewResult);
historyRoutes.get('/dashboard', verifyJwt, getHomeDashboard);

export { historyRoutes };
