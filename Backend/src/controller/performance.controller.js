import { Interview } from '../models/interview.model.js';

const SCORE_DIMENSIONS = [
    { key: 'technicalAccuracy', label: 'Technical accuracy' },
    { key: 'problemSolving', label: 'Problem solving' },
    { key: 'communication', label: 'Communication' },
    { key: 'clarity', label: 'Clarity' },
    { key: 'reasoning', label: 'Reasoning' },
];

const toScore = (value) => (
    Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
);

const getRecentUniqueNotes = (interviews, field, limit = 5) => {
    const seen = new Set();
    const notes = [];

    for (const interview of [...interviews].reverse()) {
        for (const note of interview[field] ?? []) {
            const text = String(note ?? '').trim();
            const key = text.toLocaleLowerCase();

            if (text && !seen.has(key)) {
                seen.add(key);
                notes.push(text);

                if (notes.length === limit) {
                    return notes;
                }
            }
        }
    }

    return notes;
};

async function getPerformance(req, res) {
    const userId = req.user?._id;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized request' });
    }

    try {
        const interviews = await Interview.find({
            userId,
            status: 'completed',
            isDeleted: { $ne: true },
        })
            .select('jobRole overallScore scoreBreakdown strengths improvements questions createdAt completedAt')
            .sort({ completedAt: 1, createdAt: 1, _id: 1 })
            .lean();

        const scores = interviews.map((interview) => toScore(interview.overallScore));
        const averageScore = scores.length
            ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
            : 0;
        const scoreImprovement = scores.length > 1
            ? Math.round(scores[scores.length - 1] - scores[0])
            : null;
        const interviewsWithBreakdown = interviews.filter((interview) => (
            SCORE_DIMENSIONS.some(({ key }) => (
                Number.isFinite(interview.scoreBreakdown?.[key])
                    && interview.scoreBreakdown[key] > 0
            ))
        ));
        const skillPerformance = interviewsWithBreakdown.length
            ? SCORE_DIMENSIONS.map(({ key, label }) => {
                const skillScores = interviewsWithBreakdown
                    .map((interview) => interview.scoreBreakdown?.[key])
                    .filter(Number.isFinite);

                return {
                    key,
                    label,
                    averageScore: skillScores.length
                        ? Math.round(skillScores.reduce((total, score) => total + toScore(score), 0) / skillScores.length)
                        : null,
                };
            })
            : [];
        const improvements = getRecentUniqueNotes(interviews, 'improvements');
        const weakestSkills = skillPerformance
            .filter((skill) => skill.averageScore !== null)
            .sort((first, second) => first.averageScore - second.averageScore)
            .filter((skill) => skill.averageScore < 75)
            .slice(0, 3);
        const recommendations = weakestSkills.length
            ? weakestSkills.map(({ label, averageScore }) => (
                `Practice ${label.toLowerCase()}; your average in this area is ${averageScore}%.`
            ))
            : improvements.slice(0, 3);
        const questionsPracticed = interviews.reduce(
            (total, interview) => total + (interview.questions ?? []).filter(
                (question) => String(question.userAnswer ?? '').trim().length > 0,
            ).length,
            0,
        );

        return res.status(200).json({
            message: 'Performance data fetched successfully',
            summary: {
                averageScore,
                completedInterviews: interviews.length,
                scoreImprovement,
                questionsPracticed,
            },
            scoreTrend: interviews.slice(-10).map((interview) => ({
                interviewId: String(interview._id),
                jobRole: interview.jobRole,
                score: toScore(interview.overallScore),
                date: interview.completedAt ?? interview.createdAt,
            })),
            skillPerformance,
            strengths: getRecentUniqueNotes(interviews, 'strengths'),
            areasToImprove: improvements,
            recommendations,
        });
    } catch (error) {
        console.error('Error fetching performance data:', error);
        return res.status(500).json({
            message: 'Error fetching performance data',
            error: error?.message || 'Unexpected error',
        });
    }
}

export { getPerformance };