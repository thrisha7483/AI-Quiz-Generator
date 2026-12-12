import React, { useEffect, useState } from 'react';
import {
  FileText,
  FileUp,
  Loader2,
  Trash2,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { AppRoute, StudyMaterial } from '../types';

export function DocumentUploadPage({
  route,
  navigate,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [isShared, setIsShared] = useState(
    user?.role === 'teacher' || user?.role === 'admin'
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [selectedPreview, setSelectedPreview] = useState<StudyMaterial | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  async function loadDocuments() {
    try {
      const res = await api.listDocuments();
      setMaterials(res.materials);
    } catch {
      // Handle quietly
    }
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError('Please select a .pdf, .docx, or .txt file to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    if (title.trim()) formData.append('title', title.trim());
    formData.append('isShared', String(isShared));

    setUploading(true);
    try {
      const res = await api.uploadDocument(formData);
      setMaterials((prev) => [res.material, ...prev]);
      setSelectedPreview(res.material);
      setFile(null);
      setTitle('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to extract text from document.'
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteDocument(id);
      setMaterials((prev) => prev.filter((m) => m.id !== id));
      if (selectedPreview?.id === id) setSelectedPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete document.');
    }
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="Document Upload & Study Library"
      subtitle="Upload PDF, DOCX, or TXT files to extract study text and generate AI quizzes"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload Form */}
        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            Upload Study Material
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Supported formats: PDF (.pdf), Word (.docx), and Plain Text (.txt) up to 10 MB.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Material Title (optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Microeconomics Chapter 4 Notes"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Select File
              </label>
              <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/30">
                <FileUp className="h-8 w-8 text-indigo-600" />
                <span className="mt-2 text-sm font-semibold text-slate-900">
                  {file ? file.name : 'Click to choose a PDF, DOCX, or TXT file'}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  {file
                    ? `${(file.size / 1024).toFixed(1)} KB selected`
                    : 'Text is extracted securely on the server'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={(e) => {
                    const picked = e.target.files?.[0] || null;
                    setFile(picked);
                    if (picked && !title) {
                      setTitle(picked.name.replace(/\.[^/.]+$/, ''));
                    }
                  }}
                  className="sr-only"
                />
              </label>
            </div>

            {(user?.role === 'teacher' || user?.role === 'admin') && (
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Share this study material with students</span>
              </label>
            )}

            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Extracting document text...</span>
                </>
              ) : (
                <span>Upload &amp; Process Document</span>
              )}
            </button>
          </div>
        </form>

        {/* Visual + Extracted Preview */}
        <div className="space-y-6 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {!imgFailed ? (
              <img
                src="/src/assets/images/doc_upload_visual_1797065716358.jpg"
                alt="Printed lecture notes and textbook ready for quiz extraction"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-48 w-full object-cover"
              />
            ) : (
              <div className="flex h-48 items-center justify-center bg-indigo-50 text-indigo-700">
                <FileText className="h-10 w-10" />
              </div>
            )}
            <div className="p-5">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {selectedPreview
                  ? `Extracted Preview: ${selectedPreview.title}`
                  : 'Automatic Document Parsing'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {selectedPreview
                  ? (
                      selectedPreview.extractedText ||
                      selectedPreview.extractedTextPreview ||
                      ''
                    ).slice(0, 420) + '...'
                  : 'Upload lecture handouts or research PDFs to inspect extracted text and convert them directly into customized quizzes.'}
              </p>
              {selectedPreview && (
                <button
                  type="button"
                  onClick={() =>
                    navigate({
                      name: 'generate',
                      initialTopic: selectedPreview.title,
                      materialId: selectedPreview.id,
                    })
                  }
                  className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Generate Quiz from This Document
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Saved Materials List */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Processed Study Documents ({materials.length})
        </h2>
        {materials.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-sm text-slate-500">
            No study materials uploaded yet.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {materials.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {m.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{m.fileName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase">{m.fileType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {m.wordCount} words
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Uploaded by {m.uploaderName}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPreview(m)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Preview Text
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigate({
                        name: 'generate',
                        initialTopic: m.title,
                        materialId: m.id,
                      })
                    }
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Generate Quiz
                  </button>
                  {(m.uploadedBy === user?.id || user?.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${m.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
