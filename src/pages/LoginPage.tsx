import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

export function LoginPage({
  navigate,
}: {
  navigate: (next: AppRoute) => void;
}) {
  const { login, bootstrapStatus } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role === 'admin') {
        navigate({ name: 'admin-dashboard' });
      } else if (user.role === 'teacher') {
        navigate({ name: 'teacher-dashboard' });
      } else {
        navigate({ name: 'student-dashboard' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-md">
        <button
          type="button"
          onClick={() => navigate({ name: 'landing' })}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to home</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sign in to QuizGen AI
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Access your Student, Teacher, or Administrator workspace.
          </p>

          {!bootstrapStatus.adminExists && (
            <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-900">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                <span>No Administrator configured yet</span>
              </div>
              <p className="mt-1 text-indigo-800">
                Use the Registration page to claim the initial Admin account, or register as a Student or Teacher.
              </p>
              <button
                type="button"
                onClick={() => navigate({ name: 'register' })}
                className="mt-2 font-semibold text-indigo-700 underline"
              >
                Open First-Run Setup →
              </button>
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to QuizGen AI?{' '}
            <button
              type="button"
              onClick={() => navigate({ name: 'register' })}
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Create an account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
