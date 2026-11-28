import Redis from 'ioredis'
import crypto from 'crypto';
import { User } from '../models/user.model.js';

// const redis = new Redis({
//     host: process.env.REDIS_HOST || '127.0.0.1',
//     port: Number(process.env.REDIS_PORT || 6379),
// });
const redis = new Redis(process.env.REDIS_URL);

const checkRedisConnection = async () => {
    try {
        const response = await redis.ping();
        console.log(`[Redis] running: ${response === 'PONG'}`);
        return response === 'PONG';
    } catch (error) {
        console.error('[Redis] not running:', error?.message || error);
        return false;
    }
};

const storeOtp = async (userId, otp) => {
    if (redis.status !== 'ready') {
        await redis.connect();
    }
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    await redis.set(`verify:${userId}`, otpHash, 'EX', 300);
    return otpHash;
};

const storePasswordResetOtp = async (userId, otp) => {
    if (redis.status !== 'ready') {
        await redis.connect();
    }

    const otpKey = `password-reset:${userId}`;
    const attemptsKey = `${otpKey}:attempts`;
    const cooldownKey = `${otpKey}:cooldown`;
    const canSend = await redis.set(cooldownKey, '1', 'EX', 60, 'NX');

    if (canSend !== 'OK') {
        return false;
    }

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    const results = await redis.multi()
        .set(otpKey, otpHash, 'EX', 300)
        .set(attemptsKey, '0', 'EX', 300)
        .exec();
    const commandError = results?.find(([error]) => error);

    if (commandError) {
        throw commandError[0];
    }

    return true;
};

const consumePasswordResetOtp = async (userId, otp) => {
    if (redis.status !== 'ready') {
        await redis.connect();
    }

    const otpKey = `password-reset:${userId}`;
    const attemptsKey = `${otpKey}:attempts`;
    const otpHash = crypto.createHash('sha256').update(otp.toString()).digest('hex');
    const result = await redis.eval(
        `local saved = redis.call('GET', KEYS[1])
        if not saved then return 0 end
        local attempts = tonumber(redis.call('GET', KEYS[2]) or '0')
        if attempts >= tonumber(ARGV[2]) then
            redis.call('DEL', KEYS[1], KEYS[2])
            return 0
        end
        if saved ~= ARGV[1] then
            attempts = redis.call('INCR', KEYS[2])
            if attempts >= tonumber(ARGV[2]) then
                redis.call('DEL', KEYS[1], KEYS[2])
            end
            return 0
        end
        redis.call('DEL', KEYS[1], KEYS[2])
        return 1`,
        2,
        otpKey,
        attemptsKey,
        otpHash,
        5
    );

    return result === 1;
};

const verifyOtp = async (userId, otp) => {
    if (!userId || !otp) {
        return {
            success: false,
            message: 'User id and OTP are required'
        };
    }

    const incomingHashOtp = crypto
        .createHash('sha256')
        .update(otp.toString())
        .digest('hex');

    const savedHashOtp = await redis.get(`verify:${userId}`);

    if (!savedHashOtp) {
        return {
            success: false,
            message: 'OTP expired'
        };
    }

    if (savedHashOtp !== incomingHashOtp) {
        return {
            success: false,
            message: 'Invalid OTP'
        };
    }

    await User.findByIdAndUpdate(userId, { isVerified: true });
    await redis.del(`verify:${userId}`);

    return {
        success: true,
        message: 'Email verified successfully'
    };
};

export {
    checkRedisConnection,
    storeOtp,
    verifyOtp,
    storePasswordResetOtp,
    consumePasswordResetOtp,
};