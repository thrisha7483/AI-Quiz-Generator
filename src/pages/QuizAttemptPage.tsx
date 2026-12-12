import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  Sliders,
} from 'lucide-react';
import { StudyAssistantDrawer } from '../components/StudyAssistantDrawer';
import { api } from '../lib/api';
import type { AppRoute, Quiz, QuizAttempt, QuizQuestion } from '../types';

export function QuizAttemptPage({
  navigate,
  quizId,
  adaptiveOverride,
}: {
  navigate: (next: AppRoute) => void;
  quizId: string;
  adaptiveOverride?: boolean;
}) {
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [adaptingNext, setAdaptingNext] = useState(false);
  const [adaptiveNote, setAdaptiveNote] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startedRef = useRef(false);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    setLoading(true);
    api
      .startAttempt(quizId, adaptiveOverride)
      .then((res) => {
        setAttempt(res.attempt);
        setQuiz(res.quiz);
        setQuestions(res.questions);
        const totalSecs = Math.max(60, (res.quiz.timeLimitMinutes || 10) * 60);
        setSecondsLeft(totalSecs);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to start quiz attempt.');
      })
      .finally(() => setLoading(false));
  }, [quizId, adaptiveOverride]);

  const submitFinal = useCallback(async () => {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.submitAttempt(attempt.id, {
        answers,
        markedForReview: marked,
        timeSpentSeconds: elapsedSeconds,
      });
      navigate({ name: 'result', attemptId: res.result.attemptId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit quiz.');
      setSubmitting(false);
    }
  }, [attempt, submitting, answers, marked, elapsedSeconds, navigate]);

  // Countdown Timer
  useEffect(() => {
    if (loading || !attempt || submitting) return;

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            submitFinal();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [loading, attempt, submitting, submitFinal]);

  function selectAnswer(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  function toggleMarkReview(questionId: string) {
    setMarked((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  }

  async function handleGenerateAdaptiveQuestion() {
    if (!attempt || adaptingNext) return;
    setAdaptingNext(true);
    setError(null);
    try {
      const res = await api.getAdaptiveNextQuestion(attempt.id, answers);
      setQuestions((prev) => [...prev, res.question]);
      setCurrentIdx(questions.length);
      setAdaptiveNote(
        `Adaptive engine selected ${res.adaptedToDifficulty} difficulty (running accuracy: ${res.runningAccuracy}%).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate adaptive question.'
      );
    } finally {
      setAdaptingNext(false);
    }
  }

  function formatTimer(sec: number): string {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-medium text-slate-700">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span>Preparing your quiz session...</span>
        </div>
      </div>
    );
  }

  if (error && (!quiz || questions.length === 0)) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          <p className="font-semibold">Unable to launch quiz</p>
          <p className="mt-1">{error}</p>
          <button
            type="button"
            onClick={() => navigate({ name: 'student-dashboard' })}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];
  const answeredCount = questions.filter((q) => Boolean(answers[q.id]?.trim())).length;
  const progressPct =
    questions.length > 0 ? Math.round(((currentIdx + 1) / questions.length) * 100) : 0;
  const isMarked = currentQuestion ? marked.includes(currentQuestion.id) : false;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Assessment Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <div className="truncate font-display text-base font-bold text-slate-900">
              {quiz?.title}
            </div>
            <div className="text-xs text-slate-500">
              {quiz?.topic} · Question {currentIdx + 1} of {questions.length}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="hidden items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 sm:inline-flex whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Study Assistant</span>
            </button>

            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
                secondsLeft <= 60
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap sm:text-sm"
            >
              Submit Quiz
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-slate-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
        {/* Question Card */}
        <section className="space-y-5 lg:col-span-8">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {adaptiveNote && (
            <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-medium text-indigo-900">
              <Sliders className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>{adaptiveNote}</span>
            </div>
          )}

          {currentQuestion && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="font-mono font-semibold text-indigo-700">
                    Question {currentIdx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentQuestion.type === 'mcq'
                      ? 'Multiple Choice'
                      : currentQuestion.type === 'true_false'
                      ? 'True / False'
                      : 'Fill in the Blank'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.difficulty}</span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleMarkReview(currentQuestion.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isMarked
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{isMarked ? 'Marked for Review' : 'Mark for Review'}</span>
                </button>
              </div>

              <h2 className="mt-5 font-display text-lg font-semibold leading-snug text-slate-900 sm:text-xl">
                {currentQuestion.prompt}
              </h2>

              {/* Answer Input Area */}
              <div className="mt-6 space-y-3">
                {currentQuestion.type === 'fill_blank' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-600">
                      Type your answer
                    </label>
                    <input
                      type="text"
                      value={answers[currentQuestion.id] || ''}
                      onChange={(e) =>
                        selectAnswer(currentQuestion.id, e.target.value)
                      }
                      placeholder="Enter the missing word or phrase..."
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                ) : (
                  currentQuestion.options.map((opt, oIdx) => {
                    const selected = answers[currentQuestion.id] === opt;
                    const letter = String.fromCharCode(65 + oIdx);
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => selectAnswer(currentQuestion.id, opt)}
                        className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition-colors ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                            selected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="flex-1 font-medium">{opt}</span>
                        {selected && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Navigation Controls */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  {attempt?.isAdaptive &&
                    currentIdx === questions.length - 1 &&
                    questions.length < 30 && (
                      <button
                        type="button"
                        disabled={adaptingNext}
                        onClick={handleGenerateAdaptiveQuestion}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                      >
                        {adaptingNext ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Adapting...</span>
                          </>
                        ) : (
                          <>
                            <Sliders className="h-4 w-4" />
                            <span>Next Adaptive Question</span>
                          </>
                        )}
                      </button>
                    )}

                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <span>Next</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      <span>Finish &amp; Submit</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Question Palette Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Question Navigator
            </h3>
            <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
              {answeredCount} of {questions.length} answered · {marked.length} marked
            </p>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurr = idx === currentIdx;
                const isAns = Boolean(answers[q.id]?.trim());
                const isFlagged = marked.includes(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`relative flex h-10 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                      isCurr
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : isFlagged
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : isAns
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-indigo-600" />
                <span>Current Question</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded border border-emerald-300 bg-emerald-50" />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded border border-amber-300 bg-amber-50" />
                <span>Marked for Review</span>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Submit Quiz for Automatic Grading?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              You have answered{' '}
              <span className="font-mono font-semibold text-slate-900">
                {answeredCount} of {questions.length}
              </span>{' '}
              questions.{' '}
              {marked.length > 0
                ? `You still have ${marked.length} question(s) marked for review.`
                : ''}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={submitFinal}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Grading...</span>
                  </>
                ) : (
                  <span>Confirm &amp; Submit</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <StudyAssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        defaultTopic={quiz?.topic || 'General Studies'}
        activeQuizContext={currentQuestion?.prompt}
      />
    </div>
  );
}
