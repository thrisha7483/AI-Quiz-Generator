import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, HelpCircle, Sliders } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { api } from '../lib/api';
import type { AppRoute, Quiz } from '../types';

export function QuizInstructionsPage({
  route,
  navigate,
  quizId,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  quizId: string;
}) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [adaptiveOverride, setAdaptiveOverride] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getQuiz(quizId)
      .then((res) => {
        if (!active) return;
        setQuiz(res.quiz);
        setAdaptiveOverride(res.quiz.isAdaptive);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load quiz details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [quizId]);

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="Quiz Instructions"
      subtitle="Review assessment parameters and guidelines before starting the timer"
    >
      <div className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={() => navigate({ name: 'history' })}
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to quizzes</span>
        </button>

        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
        ) : error || !quiz ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            {error || 'Quiz not found.'}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="text-xs font-medium text-indigo-700">
              {quiz.topic} · Share Code: <span className="font-mono font-semibold">{quiz.shareCode}</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
              {quiz.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {quiz.description}
            </p>

            {/* Key Specifications */}
            <div className="mt-6 grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Questions</span>
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {quiz.numQuestions}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Time Limit</span>
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {quiz.timeLimitMinutes} min
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Difficulty</span>
                </div>
                <div className="mt-1.5 text-base font-bold text-slate-900">
                  {quiz.difficulty}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-xs text-slate-500">Language</div>
                <div className="mt-1.5 text-base font-bold text-slate-900">
                  {quiz.language}
                </div>
              </div>
            </div>

            {/* Rules */}
            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Assessment Instructions
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>1. Questions are presented one at a time. You can navigate freely using Next and Previous.</li>
                <li>2. Mark uncertain items for review so you can revisit them before final submission.</li>
                <li>3. The countdown timer starts immediately when you begin; the quiz submits automatically when time expires.</li>
                <li>4. After submission, your responses are graded automatically with detailed AI explanations for every question.</li>
              </ul>
            </div>

            {/* Adaptive Mode Toggle */}
            <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={adaptiveOverride}
                  onChange={(e) => setAdaptiveOverride(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <div className="text-sm font-semibold text-indigo-950">
                    Enable Adaptive Difficulty Mode
                  </div>
                  <div className="text-xs text-indigo-800">
                    Allows generating dynamic follow-up questions tailored to your live accuracy during the quiz.
                  </div>
                </div>
              </label>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate({ name: 'generate' })}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Customize Another Quiz
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate({
                    name: 'attempt',
                    quizId: quiz.id,
                    adaptiveOverride,
                  })
                }
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                <span>Start Quiz Now</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
