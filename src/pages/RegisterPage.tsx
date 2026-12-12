import React, { useState } from 'react';
import { ArrowLeft, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

export function RegisterPage({
  navigate,
}: {
  navigate: (next: AppRoute) => void;
}) {
  const { register, claimAdmin, bootstrapStatus } = useAuth();
  const [accountType, setAccountType] = useState<'student' | 'teacher' | 'admin'>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [institution, setInstitution] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (accountType === 'admin') {
        const user = await claimAdmin({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        });
        navigate({
          name:
            user.role === 'admin'
              ? 'admin-dashboard'
              : user.role === 'teacher'
              ? 'teacher-dashboard'
              : 'student-dashboard',
        });
      } else {
        const user = await register({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          role: accountType,
          institution: institution.trim(),
          preferredLanguage,
        });
        navigate({
          name: user.role === 'teacher' ? 'teacher-dashboard' : 'student-dashboard',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-lg">
        <button
          type="button"
          onClick={() => navigate({ name: 'landing' })}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to home</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="font-display text-2xl font-bold text-slate-900">
            Create your QuizGen AI account
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Choose your workspace role to generate AI quizzes and track performance.
          </p>

          {/* Role Selector */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAccountType('student')}
              className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition-colors ${
                accountType === 'student'
                  ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GraduationCap className="h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <div className="text-sm font-semibold">Student</div>
                <div className="text-xs text-slate-500">Practice &amp; analytics</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setAccountType('teacher')}
              className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left transition-colors ${
                accountType === 'teacher'
                  ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Users className="h-5 w-5 shrink-0 text-blue-600" />
              <div>
                <div className="text-sm font-semibold">Teacher</div>
                <div className="text-xs text-slate-500">Create &amp; share quizzes</div>
              </div>
            </button>
          </div>

          {!bootstrapStatus.adminExists && (
            <button
              type="button"
              onClick={() => setAccountType('admin')}
              className={`mt-3 flex w-full items-center gap-2.5 rounded-xl border p-3.5 text-left transition-colors ${
                accountType === 'admin'
                  ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <div className="text-sm font-semibold">
                  Initialize Platform Administrator (First-Run Setup)
                </div>
                <div className="text-xs text-slate-500">
                  Claim the initial Admin account to manage users and platform analytics
                </div>
              </div>
            </button>
          )}

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Priya Nair"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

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
                {accountType === 'admin' && bootstrapStatus.envPasscodeConfigured
                  ? 'Admin Passcode (from server environment)'
                  : 'Password (minimum 6 characters)'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {accountType !== 'admin' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    School / Institution (optional)
                  </label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g., State University"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Preferred Language
                  </label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="English">English</option>
                    <option value="Spanish">Spanish</option>
                    <option value="French">French</option>
                    <option value="German">German</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Portuguese">Portuguese</option>
                    <option value="Japanese">Japanese</option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? 'Creating account...'
                : accountType === 'admin'
                ? 'Claim Administrator Account'
                : `Create ${accountType === 'teacher' ? 'Teacher' : 'Student'} Account`}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate({ name: 'login' })}
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
