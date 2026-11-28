import { generateInterviewQuestions, evaluateInterviewAnswers } from '../services/ai.service.js';
import { Interview } from '../models/interview.model.js';

const sanitizeQuestions = (questions = []) => {
    return (Array.isArray(questions) ? questions : []).map((item, index) => ({
        question: String(item?.question ?? '').trim(),
        idealAnswer: String(item?.idealAnswer ?? '').trim(),
        userAnswer: String(item?.userAnswer ?? '').trim(),
        order: Number(item?.order ?? index + 1),
    }));
};

const isAiConfigurationError = (error) =>
    error?.statusCode === 401 ||
    /API key|UNAUTHENTICATED|Google AI/.test(error?.message || "");

async function createInterview(req, res) {
    const userId = req.user?._id;
    if (!userId) {
        return res.status(401).json({
            message: 'Unauthorized request',
        });
    }

    const { jobRole, description, difficulty, numberOfQuestions, experienceLevel } = req.body ?? {};

    try {
        const questions = await generateInterviewQuestions(jobRole, difficulty, numberOfQuestions, experienceLevel, description);
        const interview = await Interview.create({
            userId,
            jobRole: String(jobRole ?? '').trim(),
            description: String(description ?? '').trim(),
            difficulty,
            numberOfQuestions,
            experienceLevel,
            status: 'in_progress',
            questions,
        });

        return res.status(201).json({
            message: 'Interview created successfully',
            interviewId: interview._id,
            questions: interview.questions,
            jobRole: interview.jobRole,
            difficulty: interview.difficulty,
            experienceLevel: interview.experienceLevel,
        });
    } catch (error) {
        console.error('Error creating interview:', error);
        if (isAiConfigurationError(error)) {
            return res.status(503).json({
                message: 'AI interview generation is unavailable. Please configure a valid Google AI API key.',
            });
        }
        return res.status(500).json({
            message: 'Error creating interview',
            error: error?.message || 'Unexpected error',
        });
    }
}

async function submitUserAnswers(req, res) {
    const userId = req.user?._id;
    const { interviewId, questions } = req.body ?? {};

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    if (!interviewId) {
        return res.status(400).json({ message: 'Interview id is required' });
    }

    try {
        const interview = await Interview.findOne({ _id: interviewId, userId });

        if (!interview) {
            return res.status(404).json({ message: 'Interview not found' });
        }

        const updatedQuestions = sanitizeQuestions(questions.length ? questions : interview.questions);
        interview.questions = updatedQuestions.map((item) => ({
            ...item,
            idealAnswer: item.idealAnswer || interview.questions.find((q) => Number(q.order) === Number(item.order))?.idealAnswer || '',
        }));

        interview.status = interview.questions.every((item) => String(item.userAnswer ?? '').trim())
            ? 'in_progress'
            : interview.status;

        await interview.save();

        return res.status(200).json({
            message: 'Answers saved successfully',
            questions: interview.questions,
        });
    } catch (error) {
        console.error('Error saving interview answers:', error);
        return res.status(500).json({
            message: 'Error saving interview answers',
            error: error?.message || 'Unexpected error',
        });
    }
}

async function evaluateInterview(req, res) {
    const userId = req.user?._id;
    const { interviewId, questions } = req.body ?? {};

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    if (!interviewId) {
        return res.status(400).json({ message: 'Interview id is required' });
    }

    try {
        const interview = await Interview.findOne({ _id: interviewId, userId });

        if (!interview) {
            return res.status(404).json({ message: 'Interview not found' });
        }

        const normalizedQuestions = sanitizeQuestions(questions.length ? questions : interview.questions);
        const evaluation = await evaluateInterviewAnswers(normalizedQuestions);

        interview.questions = normalizedQuestions;
        interview.strengths = evaluation.strengths;
        interview.improvements = evaluation.improvements;
        interview.overallScore = evaluation.overallScore;
        interview.scoreBreakdown = evaluation.scoreBreakdown;
        interview.status = 'completed';
        interview.completedAt = new Date();

        await interview.save();

        return res.status(200).json({
            message: 'Interview evaluated successfully',
            strengths: interview.strengths,
            improvements: interview.improvements,
            overallScore: interview.overallScore,
            scoreBreakdown: interview.scoreBreakdown,
            questions: interview.questions,
        });
    } catch (error) {
        console.error('Error evaluating interview:', error);
        if (isAiConfigurationError(error)) {
            return res.status(503).json({
                message: 'AI interview evaluation is unavailable. Please configure a valid Google AI API key.',
            });
        }
        return res.status(500).json({
            message: 'Error evaluating interview',
            error: error?.message || 'Unexpected error',
        });
    }
}

export { createInterview, submitUserAnswers, evaluateInterview };