import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { AppRoute } from '../types';

export function ProfilePage({
  route,
  navigate,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}) {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [preferredLanguage, setPreferredLanguage] = useState(
    user?.preferredLanguage || 'English'
  );
  const [studyGoal, setStudyGoal] = useState(user?.studyGoal || '');
  const [bio, setBio] = useState(user?.bio || '');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdErr, setPwdErr] = useState<string | null>(null);

  if (!user) return null;

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        fullName,
        institution,
        preferredLanguage,
        studyGoal,
        bio,
      });
      setUser(res.user);
      setProfileMsg('Profile preferences saved.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg(null);
    setPwdErr(null);
    if (newPassword.length < 6) {
      setPwdErr('New password must be at least 6 characters.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      setPwdMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwdErr(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="User Profile & Preferences"
      subtitle="Manage your personal academic profile, language preferences, and security"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            Account Information
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Signed in as {user.email} · Role: <span className="capitalize font-semibold">{user.role}</span>
          </p>

          {profileMsg && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {profileErr}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Institution
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="University or Organization"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Default Quiz Language
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                >
                  <option value="English">English</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                  <option value="German">German</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Portuguese">Portuguese</option>
                  <option value="Japanese">Japanese</option>
                  <option value="Arabic">Arabic</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Study / Teaching Goal
              </label>
              <input
                type="text"
                value={studyGoal}
                onChange={(e) => setStudyGoal(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Bio / Academic Focus
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Subjects you study or teach..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 p-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>

        {/* Security / Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="h-fit rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-5"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            Update Password
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Member since {new Date(user.createdAt).toLocaleDateString()}
          </p>

          {pwdMsg && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              {pwdMsg}
            </div>
          )}
          {pwdErr && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {pwdErr}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                New Password (min 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingPwd}
              className="w-full rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingPwd ? 'Updating...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
