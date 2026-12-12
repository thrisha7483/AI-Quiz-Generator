import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { api } from '../lib/api';
import type { AppRoute, QuizResult } from '../types';

export function QuizResultPage({
  route,
  navigate,
  attemptId,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  attemptId: string;
}) {
  const [result, setResult] = useState<QuizResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [creatingPractice, setCreatingPractice] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getResult(attemptId)
      .then((res) => {
        if (!active) return;
        setResult(res.result);
        const existingMap: Record<string, string> = {};
        for (const ev of res.result.evaluations) {
          if (ev.aiDetailedExplanation) {
            existingMap[ev.questionId] = ev.aiDetailedExplanation;
          }
        }
        setAiExplanations(existingMap);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load quiz result.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attemptId]);

  async function handleExplainAnswer(questionId: string) {
    if (!result || explainingId) return;
    setExplainingId(questionId);
    try {
      const res = await api.explainAnswer(result.attemptId, questionId);
      setAiExplanations((prev) => ({ ...prev, [questionId]: res.explanation }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate AI explanation.'
      );
    } finally {
      setExplainingId(null);
    }
  }

  async function handlePracticeMistakes() {
    if (!result || creatingPractice) return;
    setCreatingPractice(true);
    try {
      const res = await api.practiceMistakes(result.attemptId);
      navigate({ name: 'instructions', quizId: res.quiz.id });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate targeted practice quiz.'
      );
      setCreatingPractice(false);
    }
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="Quiz Evaluation & Review"
      subtitle="Automatic scoring breakdown, concept diagnostics, and AI answer explanations"
    >
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : error && !result ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : result ? (
        <div className="space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Score Summary Banner */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-2xl">
                <div className="text-xs font-medium text-indigo-700">
                  {result.topic} · Completed {new Date(result.createdAt).toLocaleString()}
                </div>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
                  {result.quizTitle}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {result.feedbackSummary}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-4 text-center">
                <div className="text-xs font-medium text-slate-500">Final Score</div>
                <div
                  className={`mt-1 font-mono text-4xl font-bold tabular-nums ${
                    result.percentage >= 75
                      ? 'text-emerald-700'
                      : result.percentage >= 55
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {result.percentage}%
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-4">
              <div>
                <div className="text-xs text-slate-500">Total Questions</div>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {result.totalQuestions}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Correct Answers</div>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700">
                  {result.correctCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Incorrect / Missed</div>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums text-rose-700">
                  {result.incorrectCount + result.unansweredCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Time Spent</div>
                <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {Math.floor(result.timeSpentSeconds / 60)}m {result.timeSpentSeconds % 60}s
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {result.incorrectCount + result.unansweredCount > 0 && (
                <button
                  type="button"
                  disabled={creatingPractice}
                  onClick={handlePracticeMistakes}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                >
                  {creatingPractice ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Building Practice Quiz...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      <span>Practice Incorrect Answers</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  navigate({ name: 'instructions', quizId: result.quizId })
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>Retake Quiz</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate({ name: 'analytics' })}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Analytics
              </button>
            </div>
          </section>

          {/* Question-by-Question Review */}
          <section className="space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Detailed Question Review
            </h3>

            {result.evaluations.map((ev, idx) => {
              const aiDetail = aiExplanations[ev.questionId];
              return (
                <div
                  key={ev.questionId}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">
                        Q{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.conceptTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.difficulty}</span>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        ev.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {ev.isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 font-display text-base font-semibold text-slate-900">
                    {ev.prompt}
                  </p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div
                      className={`rounded-xl border p-3.5 text-sm ${
                        ev.isCorrect
                          ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                          : 'border-rose-200 bg-rose-50/60 text-rose-900'
                      }`}
                    >
                      <div className="text-xs font-medium opacity-75">
                        Your Answer
                      </div>
                      <div className="mt-1 font-semibold">
                        {ev.userAnswer || '(No answer submitted)'}
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 text-sm text-emerald-950">
                      <div className="text-xs font-medium text-emerald-800">
                        Correct Answer
                      </div>
                      <div className="mt-1 font-semibold">{ev.correctAnswer}</div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">
                      Explanation:{' '}
                    </span>
                    {ev.explanation}
                  </div>

                  <div className="mt-4">
                    {aiDetail ? (
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm leading-relaxed text-indigo-950">
                        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>AI Answer Walkthrough</span>
                        </div>
                        <div className="whitespace-pre-wrap">{aiDetail}</div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={explainingId === ev.questionId}
                        onClick={() => handleExplainAnswer(ev.questionId)}
                        className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-60"
                      >
                        {explainingId === ev.questionId ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Generating AI explanation...</span>
                          </>
                        ) : (
                          <>
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Explain My Answer (AI)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
