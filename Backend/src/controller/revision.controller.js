import mongoose from 'mongoose';
import { Interview } from '../models/interview.model.js';
import { Revision } from '../models/revision.model.js';

async function bookmarkQuestion(req, res) {
    const userId = req.user?._id;
    const { interviewId, questionOrder } = req.body ?? {};

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    if (!interviewId || questionOrder === undefined || questionOrder === null) {
        return res.status(400).json({ message: 'Interview id and question order are required' });
    }

    try {
        const interview = await Interview.findOne({ _id: interviewId, userId });

        if (!interview) {
            return res.status(404).json({ message: 'Interview not found' });
        }

        const question = interview.questions.find((item) => Number(item.order) === Number(questionOrder));

        if (!question) {
            return res.status(404).json({ message: 'Question not found in this interview' });
        }

        const revision = await Revision.findOneAndUpdate(
            { userId, interviewId, questionOrder: Number(questionOrder) },
            {
                userId,
                interviewId,
                questionOrder: Number(questionOrder),
                jobRole: interview.jobRole,
                question: question.question,
                userAnswer: question.userAnswer || '',
                idealAnswer: question.idealAnswer || '',
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        return res.status(200).json({
            message: 'Question bookmarked successfully',
            revision,
        });
    } catch (error) {
        console.error('Error bookmarking question:', error);
        return res.status(500).json({
            message: 'Error bookmarking question',
            error: error?.message || 'Unexpected error',
        });
    }
}

async function getRevisionList(req, res) {
    const userId = req.user?._id;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    try {
        const revisions = await Revision.find({ userId }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: 'Revision list fetched successfully',
            revision: revisions,
        });
    } catch (error) {
        console.error('Error fetching revision list:', error);
        return res.status(500).json({
            message: 'Error fetching revision list',
            error: error?.message || 'Unexpected error',
        });
    }
}

async function unsaveQuestion(req, res) {
    const userId = req.user?._id;
    const { revisionId } = req.params;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    if (!mongoose.isValidObjectId(revisionId)) {
        return res.status(400).json({ message: 'Valid revision id is required' });
    }

    try {
        const revision = await Revision.findOneAndDelete({ _id: revisionId, userId });

        if (!revision) {
            return res.status(404).json({ message: 'Bookmarked question not found' });
        }

        return res.status(200).json({ message: 'Question removed from revision list' });
    } catch (error) {
        console.error('Error removing bookmarked question:', error);
        return res.status(500).json({
            message: 'Error removing bookmarked question',
            error: error?.message || 'Unexpected error',
        });
    }
}

export { bookmarkQuestion, getRevisionList, unsaveQuestion };
