import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { userDetail } from "../models/userDetail.model.js";
import { Revision } from "../models/revision.model.js";
import { sendWelcomeEmail } from '../services/email.service.js'
import { consumePasswordResetOtp, storeOtp } from "../services/redis.service.js";

async function registerUser(req, res) {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({
            message: 'Username, email and password are required'
        });
    }

    const isUserAlreadyExists = await User.findOne({
        $or: [
            { username },
            { email }
        ]
    });

    if (isUserAlreadyExists) {
        return res.status(409).json({
            message: 'User with the same username or email already exists'
        });
    }

    const user = await User.create({ username, email, password });
    const refreshToken = await user.generateRefreshToken()

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await storeOtp(user._id.toString(), otp);

    try {
        await sendWelcomeEmail(user.email, user.username, otp);
    } catch (error) {
        console.error(error)
    }

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        maxAge: 2 * 24 * 60 * 60 * 1000
    });

    return res.status(201).json({
        message: 'User registered successfully',
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
            isVerified: user.isVerified,
        },
    });
}

async function loginUser(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: 'Email and password are required'
        });
    }

    const user = await User.findOne({ email }).select('+password +refreshToken');

    if (!user) {
        return res.status(404).json({
            message: 'User not found'
        });
    }

    const isPasswordCorrect = await user.isPasswordCorrect(password);
    if (!isPasswordCorrect) {
        return res.status(401).json({
            message: 'Invalid credentials'
        });
    }

    const refreshToken = await user.generateRefreshToken();

    const cookieOptions = {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        maxAge: 2 * 24 * 60 * 60 * 1000,
    };

    res.cookie('refreshToken', refreshToken, cookieOptions);
    return res.status(200).json({
        message: 'User logged in successfully',
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
            isVerified: user.isVerified,
        },
    });
}

async function logoutUser(req, res) {
    const user = req.user;

    if (user) {
        user.refreshToken = null;
        await user.save({ validateBeforeSave: false });
    }

    res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
    });

    return res.status(200).json({
        message: 'Logged out successfully'
    });
}

async function deleteAccount(req, res) {
    const userId = req.user?._id;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    let session;

    try {
        session = await mongoose.startSession();
        let accountDeleted = false;

        await session.withTransaction(async () => {
            const user = await User.findById(userId).session(session);
            if (!user) {
                return;
            }

            await userDetail.deleteOne({ userId }, { session });
            await Revision.deleteMany({ userId }, { session });
            const result = await User.deleteOne({ _id: userId }, { session });
            accountDeleted = result.deletedCount === 1;
        });

        if (!accountDeleted) {
            return res.status(404).json({ message: 'User account not found' });
        }

        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: true,
            sameSite: 'none',
        });

        return res.status(200).json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Error deleting user account:', error);
        return res.status(500).json({
            message: 'Error deleting user account',
            error: error?.message || 'Unexpected error',
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
}

async function resetPassword(req, res) {
    const { email, otp, newPassword } = req.body ?? {};

    if (typeof email !== 'string' || !email.trim() || !otp || !newPassword) {
        return res.status(400).json({ message: 'Email, reset code, and new password are required' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password +refreshToken');

        if (!user || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({ message: 'Invalid or expired password reset code' });
        }

        const isValidOtp = await consumePasswordResetOtp(user._id.toString(), otp);

        if (!isValidOtp) {
            return res.status(400).json({ message: 'Invalid or expired password reset code' });
        }

        user.password = newPassword;
        user.refreshToken = null;
        await user.save();

        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: true,
            sameSite: 'none',
        });

        return res.status(200).json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error('Error resetting password:', error);
        return res.status(500).json({
            message: 'Could not reset the password. Please try again later.',
        });
    }
}

export { loginUser, registerUser, logoutUser, deleteAccount, resetPassword }