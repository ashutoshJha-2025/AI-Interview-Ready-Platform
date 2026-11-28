import { createElement, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
    Activity,
    ArrowDownRight,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    Lightbulb,
    MessageSquareText,
    Target,
} from "lucide-react";
import api from "../api.js";
import Navbar from "../components/Navbar.jsx";
import { showError } from "../components/ToastMessageBox.jsx";

const EMPTY_PERFORMANCE = {
    summary: {
        averageScore: 0,
        completedInterviews: 0,
        scoreImprovement: null,
        questionsPracticed: 0,
    },
    scoreTrend: [],
    skillPerformance: [],
    strengths: [],
    areasToImprove: [],
    recommendations: [],
};

const formatDate = (date) => {
    if (!date) return "Interview";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "Interview";

    return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
    }).format(parsedDate);
};

const ScoreTrendChart = ({ scoreTrend }) => {
    const width = 800;
    const height = 300;
    const padding = { top: 20, right: 24, bottom: 46, left: 52 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const points = scoreTrend.map((item, index) => {
        const x = scoreTrend.length === 1
            ? padding.left + chartWidth / 2
            : padding.left + (index / (scoreTrend.length - 1)) * chartWidth;
        const score = Math.min(100, Math.max(0, item.score));
        const y = padding.top + chartHeight - (score / 100) * chartHeight;

        return { ...item, x, y };
    });

    return (
        <div className="w-full overflow-x-auto">
            {points.length ? (
                <svg
                    className="h-auto min-w-[560px] w-full"
                    viewBox={`0 0 ${width} ${height}`}
                    role="img"
                    aria-label="Overall interview scores over time"
                >
                    {[0, 25, 50, 75, 100].map((score) => {
                        const y = padding.top + chartHeight - (score / 100) * chartHeight;
                        return (
                            <g key={score}>
                                <line
                                    x1={padding.left}
                                    x2={width - padding.right}
                                    y1={y}
                                    y2={y}
                                    stroke="#E9DFC7"
                                    strokeDasharray="4 5"
                                />
                                <text
                                    x={padding.left - 10}
                                    y={y + 4}
                                    textAnchor="end"
                                    fill="#78716C"
                                    fontSize="12"
                                >
                                    {score}
                                </text>
                            </g>
                        );
                    })}
                    {points.length > 1 && (
                        <polyline
                            points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
                            fill="none"
                            stroke="#1D5A9B"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}
                    {points.map((point) => (
                        <g key={point.interviewId}>
                            <circle
                                cx={point.x}
                                cy={point.y}
                                r="5"
                                fill="#1D5A9B"
                                stroke="white"
                                strokeWidth="2"
                            >
                                <title>{`${point.jobRole}: ${point.score}/100`}</title>
                            </circle>
                            <text
                                x={point.x}
                                y={height - 16}
                                textAnchor="middle"
                                fill="#78716C"
                                fontSize="12"
                            >
                                {formatDate(point.date)}
                            </text>
                        </g>
                    ))}
                </svg>
            ) : (
                <div className="flex min-h-56 items-center justify-center rounded-2xl bg-[#FAF6EF] px-5 text-center text-sm text-[#6F685F]">
                    Your score trend will appear after you complete an interview.
                </div>
            )}
        </div>
    );
};

const MetricCard = ({ icon: Icon, label, value, detail, tone = "green" }) => {
    const tones = {
        green: "bg-[#EEF6F1] text-[#0B4D3B]",
        gold: "bg-[#FBF3DF] text-[#9A7026]",
        blue: "bg-[#EEF4FA] text-[#1D5A9B]",
        rose: "bg-[#FAEFEC] text-[#A34F37]",
    };

    return (
        <article className="rounded-3xl border border-[#E9DFC7] bg-white p-5 shadow-[0_8px_22px_rgba(146,118,72,0.06)]">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-[#6F685F]">{label}</p>
                    <p className="mt-3 text-3xl font-bold text-[#292524]">{value}</p>
                </div>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tones[tone]}`}>
                    {createElement(Icon, { size: 20 })}
                </span>
            </div>
            <p className="mt-2 text-xs text-[#78716C]">{detail}</p>
        </article>
    );
};

const NotesCard = ({ title, icon: Icon, items, emptyMessage, accent }) => (
    <section className="rounded-3xl border border-[#E9DFC7] bg-white p-6 shadow-[0_8px_22px_rgba(146,118,72,0.05)]">
        <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
                {createElement(Icon, { size: 18 })}
            </span>
            <h2 className="text-lg font-semibold text-[#292524]">{title}</h2>
        </div>
        {items.length ? (
            <ul className="mt-5 space-y-3">
                {items.map((item, index) => (
                    <li key={`${item}-${index}`} className="flex gap-3 text-sm leading-6 text-[#57534E]">
                        <CheckCircle2 size={17} className="mt-1 shrink-0 text-[#0F766E]" />
                        <span>{item}</span>
                    </li>
                ))}
            </ul>
        ) : (
            <p className="mt-5 text-sm leading-6 text-[#78716C]">{emptyMessage}</p>
        )}
    </section>
);

const Performance = () => {
    const { data, isLoading: loading, isError, error } = useQuery({
        queryKey: ["performance"],
        queryFn: async () => {
            const response = await api.get("/api/performance");
            return {
                ...EMPTY_PERFORMANCE,
                ...response.data,
                summary: {
                    ...EMPTY_PERFORMANCE.summary,
                    ...response.data?.summary,
                },
            };
        },
    });
    const performance = data ?? EMPTY_PERFORMANCE;

    useEffect(() => {
        if (isError) {
            showError(error.response?.data?.message || error.message || "Could not load performance data");
        }
    }, [isError, error]);

    const { summary } = performance;
    const scoreChange = summary.scoreImprovement;
    const scoreChangeLabel = scoreChange === null
        ? "Complete another interview to compare scores"
        : `${scoreChange > 0 ? "+" : ""}${scoreChange} points since your first interview`;
    const improvementIcon = scoreChange === null || scoreChange >= 0
        ? ArrowUpRight
        : ArrowDownRight;

    return (
        <div className="min-h-screen w-full bg-[#FAF6EF]">
            <Navbar />
            <main className="mx-auto max-w-7xl space-y-7 px-6 py-8 max-sm:px-4">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9A7026]">
                            Your progress
                        </p>
                        <h1 className="mt-2 text-3xl font-bold text-[#292524]">Performance</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6F685F]">
                            Review your interview scores, see the areas you do well in, and choose what to practice next.
                        </p>
                    </div>
                    <Link
                        to="/dashboard"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B4D3B] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#073C2E]"
                    >
                        Practice an interview
                        <ArrowRight size={16} />
                    </Link>
                </header>

                <section aria-label="Performance summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                        icon={Activity}
                        label="Average score"
                        value={loading ? "..." : `${summary.averageScore}%`}
                        detail="Across completed interviews"
                        tone="green"
                    />
                    <MetricCard
                        icon={CheckCircle2}
                        label="Interviews completed"
                        value={loading ? "..." : summary.completedInterviews}
                        detail="Evaluated practice sessions"
                        tone="gold"
                    />
                    <MetricCard
                        icon={improvementIcon}
                        label="Score improvement"
                        value={loading ? "..." : scoreChange === null ? "—" : `${scoreChange > 0 ? "+" : ""}${scoreChange} pts`}
                        detail={loading ? "Loading your progress" : scoreChangeLabel}
                        tone="blue"
                    />
                    <MetricCard
                        icon={MessageSquareText}
                        label="Questions practiced"
                        value={loading ? "..." : summary.questionsPracticed}
                        detail="Answered questions in completed interviews"
                        tone="rose"
                    />
                </section>

                <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
                    <article className="min-w-0 rounded-3xl border border-[#E9DFC7] bg-white p-6 shadow-[0_8px_22px_rgba(146,118,72,0.05)]">
                        <div className="mb-5">
                            <h2 className="text-lg font-semibold text-[#292524]">Performance over time</h2>
                            <p className="mt-1 text-sm text-[#6F685F]">Your overall score for recent completed interviews.</p>
                        </div>
                        {loading ? (
                            <div className="h-64 animate-pulse rounded-2xl bg-[#FAF6EF]" />
                        ) : (
                            <ScoreTrendChart scoreTrend={performance.scoreTrend} />
                        )}
                    </article>

                    <article className="rounded-3xl border border-[#E9DFC7] bg-white p-6 shadow-[0_8px_22px_rgba(146,118,72,0.05)]">
                        <div className="mb-5">
                            <h2 className="text-lg font-semibold text-[#292524]">Skill-wise performance</h2>
                            <p className="mt-1 text-sm text-[#6F685F]">Average scores across your completed interviews.</p>
                        </div>
                        {loading ? (
                            <div className="space-y-5">
                                {[1, 2, 3].map((item) => (
                                    <div key={item} className="h-10 animate-pulse rounded-xl bg-[#FAF6EF]" />
                                ))}
                            </div>
                        ) : performance.skillPerformance.length ? (
                            <div className="space-y-5">
                                {performance.skillPerformance.map((skill) => (
                                    <div key={skill.key}>
                                        <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                                            <span className="font-medium text-[#44403C]">{skill.label}</span>
                                            <span className="font-semibold text-[#0B4D3B]">{skill.averageScore}%</span>
                                        </div>
                                        <div
                                            className="h-2.5 overflow-hidden rounded-full bg-[#F0EDE7]"
                                            role="progressbar"
                                            aria-label={`${skill.label} average score`}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-valuenow={skill.averageScore}
                                        >
                                            <div
                                                className="h-full rounded-full bg-[#2D6A9F] transition-[width]"
                                                style={{ width: `${skill.averageScore}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-2xl bg-[#FAF6EF] px-4 py-5 text-sm leading-6 text-[#6F685F]">
                                Skill-level scores will appear after your next interview evaluation.
                            </div>
                        )}
                    </article>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                    <NotesCard
                        title="Strengths"
                        icon={CheckCircle2}
                        items={performance.strengths}
                        emptyMessage="Your strengths will appear here after an interview has been evaluated."
                        accent="bg-[#EEF6F1] text-[#0B7657]"
                    />
                    <NotesCard
                        title="Areas to improve"
                        icon={Target}
                        items={performance.areasToImprove}
                        emptyMessage="Complete an interview to get specific areas to work on."
                        accent="bg-[#FBF3DF] text-[#9A7026]"
                    />
                </section>

                <section className="rounded-3xl border border-[#E9DFC7] bg-white p-6 shadow-[0_8px_22px_rgba(146,118,72,0.05)]">
                    <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF4FA] text-[#1D5A9B]">
                            <Lightbulb size={19} />
                        </span>
                        <div>
                            <h2 className="text-lg font-semibold text-[#292524]">Personalized recommendations</h2>
                            <p className="mt-1 text-sm text-[#6F685F]">Practice ideas based on your evaluated interviews.</p>
                        </div>
                    </div>
                    {performance.recommendations.length ? (
                        <ul className="mt-5 space-y-3">
                            {performance.recommendations.map((recommendation, index) => (
                                <li key={`${recommendation}-${index}`} className="flex gap-3 text-sm leading-6 text-[#57534E]">
                                    <Target size={17} className="mt-1 shrink-0 text-[#1D5A9B]" />
                                    <span>{recommendation}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-5 text-sm leading-6 text-[#6F685F]">
                            Recommendations will be based on your scores and evaluator feedback once you complete an interview.
                        </p>
                    )}
                </section>
            </main>
        </div>
    );
};

export default Performance;