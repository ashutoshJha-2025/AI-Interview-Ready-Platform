import { Router } from 'express'
import { registerUser, loginUser, logoutUser, deleteAccount, resetPassword } from '../controller/auth.controller.js'
import { sendOtp, verifyOtpController, sendPasswordResetOtp } from '../controller/otp.controller.js'
import { registeredUserValidationRules, loginUserValidationRules, verifyJwt } from '../middleware/auth.middleware.js'

const authRoutes = Router()
authRoutes.post('/register', registeredUserValidationRules, registerUser)
authRoutes.post('/login', loginUserValidationRules, loginUser)
authRoutes.post('/logout', verifyJwt, logoutUser)
authRoutes.delete('/delete-account', verifyJwt, deleteAccount)
authRoutes.post('/send-otp', verifyJwt, sendOtp)
authRoutes.post('/verify-otp', verifyJwt, verifyOtpController)
authRoutes.post('/forgot-password', sendPasswordResetOtp)
authRoutes.post('/reset-password', resetPassword)

export { authRoutes }