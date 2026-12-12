import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { ActivityLog, AppRoute, Quiz, User, UserRole } from '../types';

export function AdminDashboard({
  route,
  navigate,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}) {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState<'users' | 'quizzes' | 'activity'>('users');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    studentsCount: 0,
    teachersCount: 0,
    adminsCount: 0,
    totalQuizzes: 0,
    totalAttempts: 0,
    totalMaterials: 0,
    avgPlatformScore: 0,
  });
  const [users, setUsers] = useState<User[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAdminOverview();
      setStats(data.stats);
      setUsers(data.users);
      setQuizzes(data.quizzes);
      setLogs(data.activityLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function handleRoleChange(userId: string, role: UserRole) {
    try {
      const res = await api.adminUpdateUser(userId, { role });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user role.');
    }
  }

  async function handleToggleActive(target: User) {
    try {
      const res = await api.adminUpdateUser(target.id, {
        isActive: !target.isActive,
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account status.');
    }
  }

  async function handleDeleteUser(userId: string) {
    try {
      await api.adminDeleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setStats((prev) => ({
        ...prev,
        totalUsers: Math.max(0, prev.totalUsers - 1),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove user.');
    }
  }

  async function handleDeleteQuiz(quizId: string) {
    try {
      await api.deleteQuiz(quizId);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
      setStats((prev) => ({
        ...prev,
        totalQuizzes: Math.max(0, prev.totalQuizzes - 1),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete quiz.');
    }
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="Platform Administration Console"
      subtitle="Manage users, moderate quizzes, and audit system activity"
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Platform KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Users</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {loading ? '—' : stats.totalUsers}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {stats.studentsCount} students · {stats.teachersCount} teachers
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Quizzes</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-indigo-700">
            {loading ? '—' : stats.totalQuizzes}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {stats.totalMaterials} study documents uploaded
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Graded Attempts</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {loading ? '—' : stats.totalAttempts}
          </div>
          <div className="mt-1 text-xs text-slate-500">Completed assessments</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Platform Average</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700">
            {loading ? '—' : `${stats.avgPlatformScore}%`}
          </div>
          <div className="mt-1 text-xs text-slate-500">Mean accuracy across attempts</div>
        </div>
      </div>

      {/* Segmented Filter Tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'users'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Users ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('quizzes')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'quizzes'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Quizzes ({quizzes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'activity'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Activity Log ({logs.length})
          </button>
        </div>

        <button
          type="button"
          onClick={loadOverview}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Refresh Data
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-6">
        {tab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Role</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pr-4 font-medium text-slate-900">
                        {u.fullName} {isSelf ? '(You)' : ''}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">{u.email}</td>
                      <td className="py-3.5 pr-4">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 disabled:opacity-60"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3.5 pr-4">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleActive(u)}
                          className={`text-xs font-semibold disabled:opacity-60 ${
                            u.isActive ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                      <td className="py-3.5 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete ${u.email}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'quizzes' && (
          <div className="overflow-x-auto">
            {quizzes.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No quizzes generated on the platform yet.
              </p>
            ) : (
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="pb-3 pr-4">Title</th>
                    <th className="pb-3 pr-4">Creator</th>
                    <th className="pb-3 pr-4">Topic</th>
                    <th className="pb-3 pr-4">Questions</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quizzes.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pr-4 font-medium text-slate-900">
                        {q.title}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">
                        {q.creatorName} ({q.creatorRole})
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">{q.topic}</td>
                      <td className="py-3.5 pr-4 font-mono text-xs tabular-nums text-slate-600">
                        {q.numQuestions} · {q.difficulty}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              navigate({ name: 'instructions', quizId: q.id })
                            }
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            View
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
            )}
          </div>
        )}

        {tab === 'activity' && (
          <div className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No activity events recorded yet.
              </p>
            ) : (
              logs.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900">
                      {entry.userName}
                    </span>{' '}
                    <span className="text-slate-500">({entry.userRole})</span>{' '}
                    <span className="text-slate-700">· {entry.details}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 font-mono text-xs text-slate-500 tabular-nums">
                    <span>{entry.action}</span>
                    <span>·</span>
                    <span>{new Date(entry.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
