"use client";

import { useState } from "react";
import { formatDay } from "@/lib/dates";
import { percent } from "@/lib/modes";
import type { HistoryEntry } from "@/lib/types";

const WIDTH = 320;
const HEIGHT = 170;
const LEFT = 44;
const RIGHT = 24;
const TOP = 24;
const BOTTOM = 26;
const SHOWN = 10;

/** Part A mock scores, oldest to newest. */
export function ScoreTrend({ mocks }: { mocks: HistoryEntry[] }) {
  const shown = mocks.slice(-SHOWN);
  const [active, setActive] = useState<number | null>(null);
  const last = shown.length - 1;
  const labelled = active !== null && active <= last ? active : last;

  const y = (value: number) => TOP + (1 - value / 100) * (HEIGHT - TOP - BOTTOM);
  const points = shown.map((entry, index) => ({
    id: entry.id,
    day: formatDay(entry.date),
    score: percent(entry.score),
    x: last === 0 ? (LEFT + WIDTH - RIGHT) / 2 : LEFT + 12 + (index / last) * (WIDTH - LEFT - RIGHT - 12),
  }));
  const point = points[labelled];

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full max-w-md text-ink"
        role="group"
        aria-label="Part A mock scores in percent, oldest to newest"
        onPointerLeave={() => setActive(null)}
      >
        {[0, 50, 100].map((value) => (
          <g key={value} aria-hidden="true">
            <line x1={LEFT} x2={WIDTH - 8} y1={y(value)} y2={y(value)} className="stroke-sage/60" />
            <text x={LEFT - 6} y={y(value) + 4} textAnchor="end" fontSize="13" fill="currentColor">
              {value}%
            </text>
          </g>
        ))}
        <polyline
          points={points.map(({ x, score }) => `${x},${y(score)}`).join(" ")}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          className="stroke-olive"
        />
        {points.map(({ id, x, score, day }, index) => (
          <g
            key={id}
            role="img"
            tabIndex={0}
            aria-label={`${day}: ${score}%`}
            onPointerEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
          >
            <circle cx={x} cy={y(score)} r="14" fill="transparent" />
            <circle cx={x} cy={y(score)} r="5" strokeWidth="2" className="fill-olive stroke-card" />
          </g>
        ))}
        <g aria-hidden="true" pointerEvents="none" fill="currentColor" textAnchor="middle">
          <text x={point.x} y={y(point.score) - 11} fontSize="15" fontWeight="700">
            {point.score}%
          </text>
          <text x={point.x} y={HEIGHT - 6} fontSize="13">
            {point.day}
          </text>
        </g>
      </svg>
      <details>
        <summary className="cursor-pointer py-2 text-sm font-semibold text-olive-dark">Show as a table</summary>
        <table className="w-full max-w-md text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="py-1">
                Date
              </th>
              <th scope="col" className="py-1">
                Score
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((entry) => (
              <tr key={entry.id} className="border-t border-sage/50">
                <td className="py-1">{formatDay(entry.date)}</td>
                <td className="py-1">
                  {entry.score.correct} of {entry.score.total} ({percent(entry.score)}%)
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
