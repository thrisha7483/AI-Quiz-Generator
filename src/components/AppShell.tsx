import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  FileUp,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';
import { StudyAssistantDrawer } from './StudyAssistantDrawer';

interface NavItem {
  label: string;
  route: AppRoute;
  icon: React.ComponentType<{ className?: string }>;
  matchNames: AppRoute['name'][];
}

export function AppShell({
  route,
  navigate,
  title,
  subtitle,
  children,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  if (!user) return null;

  const dashboardRoute: AppRoute =
    user.role === 'admin'
      ? { name: 'admin-dashboard' }
      : user.role === 'teacher'
      ? { name: 'teacher-dashboard' }
      : { name: 'student-dashboard' };

  const navItems: NavItem[] = [
    {
      label:
        user.role === 'admin'
          ? 'Admin Console'
          : user.role === 'teacher'
          ? 'Teacher Studio'
          : 'Dashboard',
      route: dashboardRoute,
      icon:
        user.role === 'admin'
          ? ShieldCheck
          : user.role === 'teacher'
          ? Users
          : LayoutDashboard,
      matchNames: ['student-dashboard', 'teacher-dashboard', 'admin-dashboard'],
    },
    {
      label: 'AI Quiz Generator',
      route: { name: 'generate' },
      icon: PlusCircle,
      matchNames: ['generate'],
    },
    {
      label: 'Document Upload',
      route: { name: 'upload' },
      icon: FileUp,
      matchNames: ['upload'],
    },
    {
      label: 'Analytics',
      route: { name: 'analytics' },
      icon: BarChart3,
      matchNames: ['analytics'],
    },
    {
      label: 'Quiz History',
      route: { name: 'history' },
      icon: History,
      matchNames: ['history'],
    },
    {
      label: 'Profile',
      route: { name: 'profile' },
      icon: UserIcon,
      matchNames: ['profile'],
    },
  ];

  function handleNav(target: AppRoute) {
    setMobileOpen(false);
    navigate(target);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <button
            type="button"
            onClick={() => handleNav(dashboardRoute)}
            className="text-left font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            QuizGen AI
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.matchNames.includes(route.name);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>AI Study Assistant</span>
          </button>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-900">
                {user.fullName}
              </div>
              <div className="truncate text-xs text-slate-500 capitalize">
                {user.role} · {user.preferredLanguage}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate({ name: 'landing' });
              }}
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <span className="font-display text-lg font-bold text-slate-900">
                QuizGen AI
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.matchNames.includes(route.name);
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-sm font-medium ${
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAssistantOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-sm font-medium text-indigo-700"
              >
                <BookOpen className="h-4 w-4" />
                <span>AI Study Assistant</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate({ name: 'landing' });
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold text-slate-900 sm:text-lg">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate({ name: 'generate' })}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 sm:text-sm"
            >
              <PlusCircle className="h-4 w-4" />
              <span>New Quiz</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>

      <StudyAssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </div>
  );
}
