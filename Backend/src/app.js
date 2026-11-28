import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { authRoutes } from './routes/auth.routes.js'
import { profileRoutes } from './routes/profile.routes.js'
import { aiRoutes } from './routes/ai.routes.js'
import { performanceRoutes } from './routes/performance.routes.js'
import { historyRoutes } from './routes/history.routes.js'
import { revisionRoutes } from './routes/revision.routes.js'
import morgan from 'morgan'

const app = express()
app.use(express.json())
app.use(cookieParser())
app.use(morgan('dev'))
app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}))
app.use('/api/auth-user', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/history', historyRoutes)
app.use('/api/revision', revisionRoutes)
app.use('/api/performance', performanceRoutes)

export { app }