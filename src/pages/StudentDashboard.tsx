import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  FileUp,
  PlusCircle,
  Search,
  Target,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { AppRoute, Quiz, QuizResult, UserPerformance } from '../types';

export function StudentDashboard({
  route,
  navigate,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    quizzesCompleted: 0,
    averageScore: 0,
    topicsStudied: 0,
    weakTopicsCount: 0,
    recentMistakesCount: 0,
  });
  const [weakTopics, setWeakTopics] = useState<UserPerformance[]>([]);
  const [recentResults, setRecentResults] = useState<QuizResult[]>([]);
  const [myQuizzes, setMyQuizzes] = useState<Quiz[]>([]);
  const [sharedQuizzes, setSharedQuizzes] = useState<Quiz[]>([]);

  const [shareCode, setShareCode] = useState('');
  const [shareError, setShareError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getStudentDashboard();
        if (!active) return;
        setStats(data.stats);
        setWeakTopics(data.weakTopics);
        setRecentResults(data.recentResults);
        setMyQuizzes(data.myQuizzes);
        setSharedQuizzes(data.sharedQuizzes);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleJoinByCode(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = shareCode.trim().toUpperCase();
    if (!cleaned) return;
    setShareError(null);
    setJoining(true);
    try {
      const res = await api.getQuizByShareCode(cleaned);
      navigate({ name: 'instructions', quizId: res.quiz.id });
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Quiz code not found.');
    } finally {
      setJoining(false);
    }
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title={`Welcome back, ${user?.fullName || 'Student'}`}
      subtitle="Generate AI quizzes, join teacher assessments, and track weak concepts"
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Quizzes Completed</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {loading ? '—' : stats.quizzesCompleted}
          </div>
          <div className="mt-1 text-xs text-slate-500">Saved in your history</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Average Score</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-indigo-700">
            {loading ? '—' : `${stats.averageScore}%`}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across all graded quizzes</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Topics Studied</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {loading ? '—' : stats.topicsStudied}
          </div>
          <div className="mt-1 text-xs text-slate-500">Unique subjects evaluated</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Topics Needing Focus</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700">
            {loading ? '—' : stats.weakTopicsCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Below 75% mastery threshold</div>
        </div>
      </div>

      {/* Action Row: Join Shared Quiz + Quick Actions */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleJoinByCode}
          className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Join a Teacher Quiz
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Enter a 6-character share code provided by your instructor.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={shareCode}
                onChange={(e) => setShareCode(e.target.value.toUpperCase())}
                placeholder="e.g., A4F91C"
                maxLength={10}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 font-mono text-sm uppercase text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <button
              type="submit"
              disabled={joining || !shareCode.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {joining ? 'Finding...' : 'Open Quiz'}
            </button>
          </div>
          {shareError && (
            <p className="mt-2 text-xs text-rose-600">{shareError}</p>
          )}
        </form>

        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
          <button
            type="button"
            onClick={() => navigate({ name: 'generate' })}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
          >
            <PlusCircle className="h-5 w-5 text-indigo-600" />
            <div className="mt-4">
              <div className="text-sm font-semibold text-slate-900">
                Generate AI Quiz
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                Topic, text, or adaptive mode
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'upload' })}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
          >
            <FileUp className="h-5 w-5 text-blue-600" />
            <div className="mt-4">
              <div className="text-sm font-semibold text-slate-900">
                Upload PDF / DOCX
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                Create quiz from notes
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'analytics' })}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
          >
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            <div className="mt-4">
              <div className="text-sm font-semibold text-slate-900">
                Learning Analytics
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                Charts &amp; AI recommendations
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Main Content Two-Column Split */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Recent Quiz Attempts */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Quiz Results
            </h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'history' })}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              View all history
            </button>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentResults.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                You have not completed any quizzes yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Generate your first AI quiz or join a teacher quiz to see scores and explanations.
              </p>
              <button
                type="button"
                onClick={() => navigate({ name: 'generate' })}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <span>Generate First Quiz</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {recentResults.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {res.quizTitle}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span>{res.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {res.correctCount}/{res.totalQuestions} correct
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(res.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        res.percentage >= 75
                          ? 'text-emerald-700'
                          : res.percentage >= 55
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {res.percentage}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate({ name: 'result', attemptId: res.attemptId })
                      }
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Weak Topics & Practice Recommendations */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-600" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Focus Areas &amp; Practice Mode
            </h2>
          </div>

          {weakTopics.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
              {stats.quizzesCompleted === 0
                ? 'Topics scoring below 75% will appear here with instant targeted practice buttons.'
                : 'Great work — none of your studied topics are currently below 75%.'}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {weakTopics.map((wt) => (
                <div
                  key={wt.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {wt.topic}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-rose-700 tabular-nums">
                      Avg {wt.averageScore}% · {wt.attemptsCount} attempt
                      {wt.attemptsCount > 1 ? 's' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate({ name: 'generate', initialTopic: wt.topic })
                    }
                    className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap shrink-0"
                  >
                    Practice
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Available Quizzes */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Ready to Attempt
            </h3>
            <div className="mt-3 space-y-2.5">
              {[...myQuizzes, ...sharedQuizzes]
                .filter(
                  (q, index, arr) =>
                    arr.findIndex((item) => item.id === q.id) === index
                )
                .slice(0, 4)
                .map((quiz) => (
                  <div
                    key={quiz.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-slate-900">
                        {quiz.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {quiz.numQuestions} Qs · {quiz.difficulty} · {quiz.creatorName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        navigate({ name: 'instructions', quizId: quiz.id })
                      }
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      Start
                    </button>
                  </div>
                ))}
              {myQuizzes.length === 0 && sharedQuizzes.length === 0 && (
                <p className="text-xs text-slate-500">
                  No quizzes in your library yet. Click &ldquo;New Quiz&rdquo; to create one.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
