import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  FileUp,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { AppRoute, Quiz, QuizResult, StudyMaterial } from '../types';

export function TeacherDashboard({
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
    createdQuizzes: 0,
    publishedQuizzes: 0,
    studyMaterials: 0,
    studentAttempts: 0,
    classAverage: 0,
  });
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [studentResults, setStudentResults] = useState<QuizResult[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTeacherDashboard();
      setStats(data.stats);
      setQuizzes(data.quizzes);
      setMaterials(data.materials);
      setStudentResults(data.studentResults);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teacher dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleTogglePublish(quiz: Quiz) {
    try {
      const res = await api.updateQuiz(quiz.id, { isPublished: !quiz.isPublished });
      setQuizzes((prev) =>
        prev.map((q) => (q.id === quiz.id ? res.quiz : q))
      );
      setStats((prev) => ({
        ...prev,
        publishedQuizzes: res.quiz.isPublished
          ? prev.publishedQuizzes + 1
          : Math.max(0, prev.publishedQuizzes - 1),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update quiz visibility.');
    }
  }

  async function handleDeleteQuiz(quizId: string) {
    try {
      await api.deleteQuiz(quizId);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
      setStats((prev) => ({
        ...prev,
        createdQuizzes: Math.max(0, prev.createdQuizzes - 1),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete quiz.');
    }
  }

  function handleCopyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="Teacher Assessment Studio"
      subtitle={`Manage quizzes, study materials, and student outcomes · ${user?.fullName || ''}`}
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Created Quizzes</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {loading ? '—' : stats.createdQuizzes}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Published &amp; Shared</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-indigo-700">
            {loading ? '—' : stats.publishedQuizzes}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Study Materials</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {loading ? '—' : stats.studyMaterials}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Student Attempts</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {loading ? '—' : stats.studentAttempts}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Class Average</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700">
            {loading ? '—' : `${stats.classAverage}%`}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => navigate({ name: 'generate' })}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Create AI Quiz</span>
        </button>
        <button
          type="button"
          onClick={() => navigate({ name: 'upload' })}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
        >
          <FileUp className="h-4 w-4 text-blue-600" />
          <span>Upload Study Material (PDF / DOCX)</span>
        </button>
      </div>

      {/* Created Quizzes Management */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Your Quizzes &amp; Share Codes
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Publish a quiz and share its 6-character code with students so they can attempt it.
        </p>

        {quizzes.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-sm text-slate-500">
            No quizzes created yet. Use AI Quiz Generator or upload a document to get started.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="pb-3 pr-4">Quiz Title</th>
                  <th className="pb-3 pr-4">Topic</th>
                  <th className="pb-3 pr-4">Format</th>
                  <th className="pb-3 pr-4">Share Code</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quizzes.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 pr-4 font-medium text-slate-900">
                      {q.title}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-600">{q.topic}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-slate-600 tabular-nums">
                      {q.numQuestions} Qs · {q.difficulty}
                    </td>
                    <td className="py-3.5 pr-4">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(q.shareCode)}
                        className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 hover:bg-slate-100"
                        title="Copy share code"
                      >
                        <span>{q.shareCode}</span>
                        {copiedCode === q.shareCode ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3 text-slate-400" />
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 pr-4">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(q)}
                        className={`text-xs font-semibold ${
                          q.isPublished ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {q.isPublished ? 'Published (Click to hide)' : 'Private (Click to publish)'}
                      </button>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate({ name: 'instructions', quizId: q.id })
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuiz(q.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${q.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bottom Split: Student Performance Results + Uploaded Materials */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Student Performance &amp; Submissions
          </h2>
          {studentResults.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
              No student submissions recorded for your quizzes yet.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {studentResults.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {res.userName} · {res.quizTitle}
                    </div>
                    <div className="text-xs text-slate-500">
                      {res.correctCount}/{res.totalQuestions} correct ·{' '}
                      {new Date(res.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        res.percentage >= 75 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {res.percentage}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate({ name: 'result', attemptId: res.attemptId })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Uploaded Study Materials
            </h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'upload' })}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Upload new
            </button>
          </div>
          {materials.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
              Upload PDF or DOCX lecture handouts to generate quizzes directly from class material.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {materials.map((mat) => (
                <div
                  key={mat.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {mat.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {mat.fileType.toUpperCase()} ·{' '}
                      <span className="font-mono tabular-nums">
                        {mat.wordCount} words
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate({
                        name: 'generate',
                        initialTopic: mat.title,
                        materialId: mat.id,
                      })
                    }
                    className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap shrink-0"
                  >
                    Make Quiz
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
