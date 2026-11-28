import { Router } from "express"
import {
    createInterview,
    evaluateInterview,
    submitUserAnswers,
} from "../controller/ai.controller.js"
import { verifyJwt } from "../middleware/auth.middleware.js"

const aiRoutes = Router()
aiRoutes.post('/create-interview', verifyJwt, createInterview)
aiRoutes.patch('/userAnswer', verifyJwt, submitUserAnswers)
aiRoutes.patch('/user-answer', verifyJwt, submitUserAnswers)
aiRoutes.post('/evaluate', verifyJwt, evaluateInterview)
aiRoutes.post('/return', verifyJwt, evaluateInterview)

export { aiRoutes }