import { useState } from 'react';
import type { QuizResult, UserPerformance } from '../types';

export function ScoreTrendChart({ results }: { results: QuizResult[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const chronological = [...results].slice(0, 12).reverse();

  if (chronological.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-sm text-slate-500">
        Complete quizzes to visualize your score trend over time.
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padLeft = 38;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = chronological.map((r, i) => {
    const x =
      chronological.length === 1
        ? padLeft + innerW / 2
        : padLeft + (i / (chronological.length - 1)) * innerW;
    const y = padTop + innerH - (r.percentage / 100) * innerH;
    return { x, y, result: r };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padTop + innerH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const gridLevels = [0, 25, 50, 75, 100];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="Quiz score trend over time"
      >
        <defs>
          <linearGradient id="scoreTrendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridLevels.map((lvl) => {
          const y = padTop + innerH - (lvl / 100) * innerH;
          return (
            <g key={lvl}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px] tabular-nums"
              >
                {lvl}%
              </text>
            </g>
          );
        })}

        {points.length > 1 && <path d={areaPath} fill="url(#scoreTrendFill)" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#4f46e5"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={pt.result.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6.5 : 4.5}
                fill={pt.result.percentage >= 75 ? '#4f46e5' : '#2563eb'}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                #{idx + 1}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <span className="font-medium text-slate-900">
            {points[hoveredIdx].result.quizTitle}
          </span>
          <span className="font-mono tabular-nums text-indigo-700">
            {points[hoveredIdx].result.percentage}% ({points[hoveredIdx].result.correctCount}/
            {points[hoveredIdx].result.totalQuestions})
          </span>
        </div>
      )}
    </div>
  );
}

export function TopicMasteryChart({
  performances,
}: {
  performances: UserPerformance[];
}) {
  if (performances.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-sm text-slate-500">
        Topic mastery bars appear once you complete your first quiz.
      </div>
    );
  }

  const sorted = [...performances]
    .sort((a, b) => a.averageScore - b.averageScore)
    .slice(0, 8);

  return (
    <div className="space-y-3.5">
      {sorted.map((perf) => {
        const statusLabel =
          perf.averageScore >= 75
            ? 'Proficient'
            : perf.averageScore >= 55
            ? 'Developing'
            : 'Needs Focus';
        const barColor =
          perf.averageScore >= 75
            ? 'bg-emerald-600'
            : perf.averageScore >= 55
            ? 'bg-amber-500'
            : 'bg-rose-600';
        const textColor =
          perf.averageScore >= 75
            ? 'text-emerald-700'
            : perf.averageScore >= 55
            ? 'text-amber-700'
            : 'text-rose-700';

        return (
          <div key={perf.id} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0 truncate font-medium text-slate-900">
                {perf.topic}
              </div>
              <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                <span className={textColor}>{statusLabel}</span>
                <span className="text-slate-400">·</span>
                <span className="font-semibold text-slate-900">
                  {perf.averageScore}%
                </span>
              </div>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${Math.max(4, Math.min(100, perf.averageScore))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
