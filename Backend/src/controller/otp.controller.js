import { randomInt } from 'node:crypto';
import { User } from '../models/user.model.js';
import { OtpEmail, PasswordResetOtpEmail } from '../services/email.service.js';
import {
    storeOtp,
    storePasswordResetOtp,
    verifyOtp,
} from '../services/redis.service.js';

async function sendOtp(req, res) {
    const user = req.user;
    if (!user) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    if (user.isVerified) {
        return res.status(400).json({ message: 'Email is already verified' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await storeOtp(user._id.toString(), otp);

    try {
        await OtpEmail(user.email, otp);
        return res.status(200).json({ message: 'OTP sent successfully' });
    } catch (error) {
        console.error('[Mail] failed to send verification email:', error?.message || error);
        return res.status(500).json({ message: 'Failed to send OTP. Please try again later.' });
    }
}

async function verifyOtpController(req, res) {
    const user = req.user;
    const { otp } = req.body;

    if (!user) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    if (!otp) {
        return res.status(400).json({ message: 'OTP is required' });
    }

    if (user.isVerified) {
        return res.status(200).json({ message: 'Email already verified' });
    }

    const result = await verifyOtp(user._id.toString(), otp);

    if (!result.success) {
        return res.status(400).json({ message: result.message });
    }

    return res.status(200).json({ message: result.message });
}

async function sendPasswordResetOtp(req, res) {
    const email = req.body?.email;

    if (typeof email !== 'string' || !email.trim() || email.length > 254) {
        return res.status(400).json({ message: 'A valid email is required' });
    }

    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() });

        if (user) {
            const otp = randomInt(100000, 1000000).toString();
            const canSend = await storePasswordResetOtp(user._id.toString(), otp);

            if (canSend) {
                await PasswordResetOtpEmail(user.email, otp);
            }
        }

        return res.status(200).json({
            message: 'If an account exists for that email, a password reset code will be sent.',
        });
    } catch (error) {
        console.error('Error sending password reset code:', error);
        return res.status(500).json({
            message: 'Could not process the password reset request. Please try again later.',
        });
    }
}

export { sendOtp, verifyOtpController, sendPasswordResetOtp }