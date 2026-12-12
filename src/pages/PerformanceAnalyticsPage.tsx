import { useEffect, useState } from 'react';
import { BookOpen, Loader2, RefreshCw, Target } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ScoreTrendChart, TopicMasteryChart } from '../components/Charts';
import { StudyAssistantDrawer } from '../components/StudyAssistantDrawer';
import { api } from '../lib/api';
import type {
  AppRoute,
  LearningRecommendations,
  QuizResult,
  UserPerformance,
} from '../types';

export function PerformanceAnalyticsPage({
  route,
  navigate,
}: {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [performances, setPerformances] = useState<UserPerformance[]>([]);
  const [recommendations, setRecommendations] =
    useState<LearningRecommendations | null>(null);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getStudentDashboard()
      .then((data) => {
        if (!active) return;
        setResults(data.recentResults);
        setPerformances(data.performances);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleGenerateRecommendations() {
    setLoadingRecs(true);
    setError(null);
    try {
      const res = await api.getRecommendations();
      setRecommendations(res.recommendations);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load AI learning recommendations.'
      );
    } finally {
      setLoadingRecs(false);
    }
  }

  return (
    <AppShell
      route={route}
      navigate={navigate}
      title="Smart Learning Analytics"
      subtitle="Score progression, subject mastery, weak-topic diagnostics, and personalized study recommendations"
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Score Progress Over Time
              </h2>
              <p className="text-xs text-slate-500">
                Hover over any attempt point to inspect quiz accuracy
              </p>
            </div>
          </div>
          {loading ? (
            <div className="h-56 animate-pulse rounded-xl bg-slate-100" />
          ) : (
            <ScoreTrendChart results={results} />
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Topic Mastery Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Topics sorted from lowest to highest average score
            </p>
          </div>
          {loading ? (
            <div className="h-56 animate-pulse rounded-xl bg-slate-100" />
          ) : (
            <TopicMasteryChart performances={performances} />
          )}
        </section>
      </div>

      {/* Personalized AI Recommendations + Study Assistant CTA */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-indigo-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                AI Topic Recommendations &amp; Improvement Plan
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Analyze your quiz history with Gemini AI to identify weak areas and get next-step practice topics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <BookOpen className="h-4 w-4 text-indigo-600" />
              <span>Open AI Study Assistant</span>
            </button>

            <button
              type="button"
              disabled={loadingRecs}
              onClick={handleGenerateRecommendations}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loadingRecs ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Performance...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  <span>Generate AI Study Plan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {!recommendations ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-sm text-slate-600">
            Click &ldquo;Generate AI Study Plan&rdquo; to receive personalized weak-topic
            explanations and recommended practice quizzes based on your real attempt data.
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5 text-sm leading-relaxed text-slate-800">
              <div className="text-xs font-semibold text-indigo-700">
                Overall Learning Assessment
              </div>
              <p className="mt-1.5">{recommendations.overallAssessment}</p>
            </div>

            {recommendations.weakTopicsAnalysis.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Weak Topic Diagnostics
                </h3>
                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  {recommendations.weakTopicsAnalysis.map((wt, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200 p-4 text-sm"
                    >
                      <div className="font-semibold text-slate-900">{wt.topic}</div>
                      <p className="mt-1.5 text-xs text-slate-600">{wt.reason}</p>
                      <p className="mt-2 text-xs font-medium text-indigo-700">
                        Action: {wt.actionPlan}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Improvement Suggestions
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {recommendations.improvementSuggestions.map((s, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Recommended Next Quizzes
                </h3>
                <div className="mt-3 space-y-2.5">
                  {recommendations.recommendedTopics.map((rt, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900">
                          {rt.topic} · {rt.difficulty}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {rt.rationale}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigate({ name: 'generate', initialTopic: rt.topic })
                        }
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        Practice
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <StudyAssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        defaultTopic={performances[0]?.topic || 'General Studies'}
      />
    </AppShell>
  );
}
