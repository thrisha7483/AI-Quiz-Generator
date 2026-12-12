import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileText,
  Layers,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types';

export function LandingPage({
  navigate,
}: {
  navigate: (next: AppRoute) => void;
}) {
  const { user } = useAuth();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const primaryRoute: AppRoute = user
    ? user.role === 'admin'
      ? { name: 'admin-dashboard' }
      : user.role === 'teacher'
      ? { name: 'teacher-dashboard' }
      : { name: 'student-dashboard' }
    : { name: 'register' };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => navigate({ name: 'landing' })}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            QuizGen AI
          </button>

          <nav
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
            aria-label="Primary navigation"
          >
            <a
              href="#capabilities"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#roles"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Roles
            </a>
            <a
              href="#analytics"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Analytics
            </a>
          </nav>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() =>
                navigate(user ? primaryRoute : { name: 'login' })
              }
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 sm:text-sm"
            >
              {user ? 'Open Workspace' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-6 pb-12 pt-12 lg:pt-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="mb-4 text-xs font-medium text-indigo-700">
              AI Assessment &amp; Adaptive Study Platform
            </div>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', lineHeight: 1.1 }}
            >
              Turn topics, PDFs, and lecture notes into adaptive quizzes in seconds.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              QuizGen AI builds structured multiple-choice, true/false, and fill-in-the-blank
              assessments directly from your study materials, evaluates every response
              automatically, and diagnoses weak concepts with targeted AI explanations.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate(primaryRoute)}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
              >
                <span>{user ? 'Go to Dashboard' : 'Create Free Account'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => navigate({ name: 'login' })}
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-semibold text-slate-700 transition-colors hover:text-indigo-700 whitespace-nowrap shrink-0"
                >
                  <span>Sign in to existing account</span>
                </button>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span>PDF, DOCX &amp; Text Ingestion</span>
              <span aria-hidden="true">·</span>
              <span>Adaptive Difficulty Engine</span>
              <span aria-hidden="true">·</span>
              <span>Student, Teacher &amp; Admin Roles</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_quizgen_workspace_1797065715095.jpg"
                  alt="Modern sunlit academic workspace with laptop and study tablet"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-8 text-center">
                  <BookOpen className="h-12 w-12 text-indigo-600" />
                  <p className="mt-3 font-display text-lg font-semibold text-slate-900">
                    Structured Assessment Workspace
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Workflow Strip Below Hero */}
        <div
          id="workflow"
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {[
            {
              num: '01',
              title: 'Provide Material',
              desc: 'Enter any topic, paste lecture prose, or upload PDF and DOCX documents.',
            },
            {
              num: '02',
              title: 'Customize Format',
              desc: 'Choose 5–30 questions, MCQ/True-False/Fill-in-the-Blank, difficulty, and language.',
            },
            {
              num: '03',
              title: 'Attempt & Adapt',
              desc: 'Timed single-question flow with question review flags and live adaptive difficulty.',
            },
            {
              num: '04',
              title: 'Diagnose & Master',
              desc: 'Automatic grading, AI answer explanations, and targeted practice on mistakes.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="font-mono text-xs font-semibold text-indigo-600">
                {step.num}
              </div>
              <h2 className="mt-2 font-display text-base font-semibold text-slate-900">
                {step.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section
        id="capabilities"
        className="border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              Built for rigorous self-study and classroom assessment
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every quiz is structured as clean JSON by Gemini AI, deduplicated against prior
              questions on the same subject, and persisted in your account history.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7 lg:col-span-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-slate-900">
                01. Multi-Format Document &amp; Topic Quiz Generation
              </h3>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                Upload full PDF chapters, Word (.docx) handouts, or plain text study guides.
                QuizGen AI extracts the underlying prose on the server, respects your exact
                question count (5 to 30), and prevents repetitive stems across attempts.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs font-medium text-slate-500">Question Types</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    MCQ · True/False · Blanks
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs font-medium text-slate-500">Difficulty Modes</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    Easy · Medium · Hard · Adaptive
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="text-xs font-medium text-slate-500">Multilingual</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    8+ Study Languages
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Sliders className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-slate-900">
                02. Adaptive Difficulty Engine
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                In Adaptive Mode, the server monitors your live accuracy and dynamically calibrates
                subsequent questions upward or downward so practice stays in your optimal zone.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>Live countdown timer &amp; review flags</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>Explain My Answer AI breakdown</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>One-click Practice Mode for missed items</span>
                </li>
              </ul>
            </div>

            <div
              id="analytics"
              className="rounded-2xl border border-slate-200 bg-white p-7"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-slate-900">
                03. Weak-Topic Analytics
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Track score progression across every attempt, surface subjects below 75% accuracy,
                and generate personalized study recommendations powered by your real performance.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7 lg:col-span-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-slate-900">
                04. Built-In AI Study Assistant &amp; Practice Mode
              </h3>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                Stuck on a concept after grading? Open the AI Study Assistant drawer from any
                dashboard or analytics view to ask follow-up questions, or generate a targeted
                Practice Mode quiz built exclusively around the concepts you missed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Based Workflows */}
      <section id="roles" className="border-t border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              Dedicated workspaces for Students, Teachers, and Administrators
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Select your role during registration to access tailored dashboards, permissions,
              and reporting tools.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <div className="text-xs font-semibold text-indigo-600">Student Workspace</div>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                  Practice &amp; Performance Mastery
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li>Generate custom topic &amp; document quizzes</li>
                  <li>Join teacher quizzes via 6-character share codes</li>
                  <li>Review AI explanations and track weak topics</li>
                  <li>Practice missed questions in targeted drills</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => navigate({ name: 'register' })}
                className="mt-6 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50"
              >
                Register as Student
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <div className="text-xs font-semibold text-blue-600">Teacher Workspace</div>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                  Authoring &amp; Class Analytics
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li>Upload syllabus PDFs &amp; DOCX study materials</li>
                  <li>Generate, publish, and manage classroom quizzes</li>
                  <li>Distribute share codes to enrolled students</li>
                  <li>Monitor student attempt scores and accuracy</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => navigate({ name: 'register' })}
                className="mt-6 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50"
              >
                Register as Teacher
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Admin Console</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                  Governance &amp; Platform Insights
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li>Manage user accounts, roles, and access status</li>
                  <li>Audit and moderate published quizzes</li>
                  <li>Inspect real-time platform activity logs</li>
                  <li>Track institution-wide quiz metrics</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => navigate({ name: 'login' })}
                className="mt-6 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50"
              >
                Admin Sign In / Setup
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-xs text-slate-500 sm:flex-row">
          <div className="font-display text-sm font-semibold text-slate-900">
            QuizGen AI – Smart Quiz Generator
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate({ name: 'login' })}
              className="hover:text-slate-900"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'register' })}
              className="hover:text-slate-900"
            >
              Register
            </button>
            <span>© {new Date().getFullYear()} QuizGen AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
