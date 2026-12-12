import { useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { AppRoute, Quiz, QuizResult } from '../types';

export function QuizHistoryPage({
  route,
  navigate,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}) {
  const { user } = useAuth();
  const [viewTab, setViewTab] = useState<'attempts' | 'quizzes'>('attempts');
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<QuizResult[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.listAttempts(), api.listQuizzes()])
      .then(([attRes, quizRes]) => {
        if (!active) return;
        setResults(attRes.results);
        setQuizzes(quizRes.quizzes);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleDeleteQuiz(id: string) {
    try {
      await api.deleteQuiz(id);
      setQuizzes((prev) => prev.filter((q) => q.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete quiz.');
    }
  }

  const qLower = searchQuery.trim().toLowerCase();
  const filteredResults = results.filter(
    (r) =>
      !qLower ||
      r.quizTitle.toLowerCase().includes(qLower) ||
      r.topic.toLowerCase().includes(qLower)
  );
  const filteredQuizzes = quizzes.filter(
    (q) =>
      !qLower ||
      q.title.toLowerCase().includes(qLower) ||
      q.topic.toLowerCase().includes(qLower) ||
      q.shareCode.toLowerCase().includes(qLower)
  );

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="Quiz History & Library"
      subtitle="Review past quiz attempts, inspect detailed scores, or retake saved assessments"
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewTab('attempts')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              viewTab === 'attempts'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Attempted Quizzes ({results.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('quizzes')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              viewTab === 'quizzes'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Available Quizzes ({quizzes.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by topic, title, or code..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : viewTab === 'attempts' ? (
          filteredResults.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No completed quiz attempts match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="pb-3 pr-4">Quiz</th>
                    <th className="pb-3 pr-4">Topic</th>
                    <th className="pb-3 pr-4">Correct</th>
                    <th className="pb-3 pr-4">Score</th>
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResults.map((res) => (
                    <tr key={res.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pr-4 font-semibold text-slate-900">
                        {res.quizTitle}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">{res.topic}</td>
                      <td className="py-3.5 pr-4 font-mono text-xs tabular-nums text-slate-700">
                        {res.correctCount}/{res.totalQuestions}
                      </td>
                      <td className="py-3.5 pr-4 font-mono font-bold tabular-nums text-indigo-700">
                        {res.percentage}%
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-500 tabular-nums">
                        {new Date(res.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigate({ name: 'result', attemptId: res.attemptId })
                            }
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View Result
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate({ name: 'instructions', quizId: res.quizId })
                            }
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Retake
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredQuizzes.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No quizzes found. Generate a new AI quiz to populate your library.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="pb-3 pr-4">Title</th>
                  <th className="pb-3 pr-4">Topic</th>
                  <th className="pb-3 pr-4">Specs</th>
                  <th className="pb-3 pr-4">Code</th>
                  <th className="pb-3 pr-4">Author</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredQuizzes.map((quiz) => (
                  <tr key={quiz.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 pr-4 font-semibold text-slate-900">
                      {quiz.title}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-600">{quiz.topic}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs tabular-nums text-slate-600">
                      {quiz.numQuestions} Qs · {quiz.difficulty} · {quiz.language}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-slate-800">
                      {quiz.shareCode}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-600">
                      {quiz.creatorName}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate({ name: 'instructions', quizId: quiz.id })
                          }
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Attempt
                        </button>
                        {(quiz.createdBy === user?.id || user?.role === 'admin') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteQuiz(quiz.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete ${quiz.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
