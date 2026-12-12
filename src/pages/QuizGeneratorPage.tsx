import React, { useEffect, useState } from 'react';
import { ArrowRight, FileText, Loader2, Sliders } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type {
  AppRoute,
  DifficultyLevel,
  QuestionType,
  StudyMaterial,
} from '../types';

export function QuizGeneratorPage({
  route,
  navigate,
  initialTopic = '',
  initialMaterialId = '',
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  initialTopic?: string;
  initialMaterialId?: string;
}) {
  const { user } = useAuth();
  const [sourceMode, setSourceMode] = useState<'topic' | 'text' | 'document'>(
    initialMaterialId ? 'document' : 'topic'
  );
  const [topic, setTopic] = useState(initialTopic);
  const [title, setTitle] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [materialId, setMaterialId] = useState(initialMaterialId);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);

  const [numQuestions, setNumQuestions] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [questionType, setQuestionType] = useState<QuestionType>('mcq');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(10);
  const [language, setLanguage] = useState<string>(
    user?.preferredLanguage || 'English'
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    user?.role === 'teacher' || user?.role === 'admin'
  );

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listDocuments()
      .then((res) => setMaterials(res.materials))
      .catch(() => {});
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (sourceMode === 'topic' && topic.trim().length < 2) {
      setError('Please enter a topic or subject (e.g., Cell Biology, Linear Algebra).');
      return;
    }
    if (sourceMode === 'text' && sourceText.trim().length < 40) {
      setError('Please paste at least 40 characters of study text to generate meaningful questions.');
      return;
    }
    if (sourceMode === 'document' && !materialId) {
      setError('Please select an uploaded document, or upload a new PDF/DOCX file.');
      return;
    }

    setGenerating(true);
    try {
      const res = await api.generateQuiz({
        topic: topic.trim() || undefined,
        title: title.trim() || undefined,
        sourceType: sourceMode,
        sourceText: sourceMode === 'text' ? sourceText.trim() : undefined,
        materialId: sourceMode === 'document' ? materialId : undefined,
        numQuestions,
        difficulty,
        questionType,
        timeLimitMinutes,
        language,
        isPublished,
      });
      navigate({ name: 'instructions', quizId: res.quiz.id });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to generate quiz. Please check your inputs and try again.'
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="AI Quiz Generator"
      subtitle="Generate non-repetitive, structured quizzes from any topic, study text, or uploaded document"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleGenerate}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-8"
        >
          {/* Source Selector Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSourceMode('topic')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  sourceMode === 'topic'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                From Topic
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('text')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  sourceMode === 'text'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                From Pasted Text
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('document')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  sourceMode === 'document'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                From Document
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate({ name: 'upload' })}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              Upload new PDF / DOCX →
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Topic or Subject
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Quantum Mechanics, World War II, React Hooks"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Custom Quiz Title (optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Leave blank to auto-title with AI"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {sourceMode === 'text' && (
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Paste Study Text or Lecture Notes
                </label>
                <textarea
                  rows={6}
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Paste textbook paragraphs, article excerpts, or revision notes here..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            )}

            {sourceMode === 'document' && (
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Select Uploaded Document
                </label>
                {materials.length === 0 ? (
                  <div className="mt-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-600">
                    No documents uploaded yet.{' '}
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'upload' })}
                      className="font-semibold text-indigo-600 underline"
                    >
                      Upload a PDF or DOCX file first
                    </button>
                    .
                  </div>
                ) : (
                  <select
                    value={materialId}
                    onChange={(e) => {
                      setMaterialId(e.target.value);
                      const found = materials.find((m) => m.id === e.target.value);
                      if (found && !topic) setTopic(found.title);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="">Choose a study document...</option>
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.fileType.toUpperCase()} · {m.wordCount} words)
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Customization Controls */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Number of Questions
                </label>
                <select
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                  <option value={20}>20 Questions</option>
                  <option value={30}>30 Questions</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Difficulty Level
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Adaptive">Adaptive (Dynamic)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Question Type
                </label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as QuestionType)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                >
                  <option value="mcq">Multiple Choice (MCQ)</option>
                  <option value="true_false">True / False</option>
                  <option value="fill_blank">Fill in the Blanks</option>
                  <option value="mixed">Mixed Format</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Time Limit
                </label>
                <select
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                >
                  <option value={5}>5 Minutes</option>
                  <option value={10}>10 Minutes</option>
                  <option value={15}>15 Minutes</option>
                  <option value={20}>20 Minutes</option>
                  <option value={30}>30 Minutes</option>
                  <option value={45}>45 Minutes</option>
                  <option value={60}>60 Minutes</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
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

            {(user?.role === 'teacher' || user?.role === 'admin') && (
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  Publish immediately so students can access this quiz via share code
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={generating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating {numQuestions} structured questions with AI...</span>
                </>
              ) : (
                <>
                  <span>Generate Quiz with Gemini AI</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Smart Generator Info Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2.5">
              <Sliders className="h-4 w-4 text-indigo-600" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Smart Question Engine
              </h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li>
                <span className="font-semibold text-slate-900">Deduplication:</span>{' '}
                Automatically compares against previous questions on the same topic to avoid repeats.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Adaptive Mode:</span>{' '}
                Monitors live accuracy during your attempt and dynamically tunes follow-up question difficulty.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Structured Output:</span>{' '}
                Generates verified answer keys, concept tags, and pedagogical explanations for every question.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-blue-600" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Have Course Slides or PDFs?
              </h2>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Upload your PDF or Word (.docx) study guide to generate questions grounded directly in your syllabus.
            </p>
            <button
              type="button"
              onClick={() => navigate({ name: 'upload' })}
              className="mt-4 w-full rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Go to Document Upload
            </button>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
