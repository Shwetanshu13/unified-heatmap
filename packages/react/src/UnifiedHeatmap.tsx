import React, { useState } from 'react';
import { UnifiedHeatmapProps, UnifiedDay } from './types.js';

const DEFAULT_COLOR_SCALE = [
  '#ebedf0',
  '#9be9a8',
  '#40c463',
  '#30a14e',
  '#216e39'
];

function getColor(total: number, scale: string[]): string {
  if (total === 0) return scale[0];
  if (total <= 3) return scale[1];
  if (total <= 6) return scale[2];
  if (total <= 9) return scale[3];
  return scale[4] || scale[scale.length - 1];
}

function formatTooltip(day: UnifiedDay, labels: Record<string, string> = {}): string {
  if (day.total === 0) return `No activity on ${day.date}`;
  
  const parts = Object.entries(day.breakdown)
    .filter(([_, count]) => count > 0)
    .map(([platform, count]) => {
      const label = labels[platform] || platform;
      return `${count} ${label}`;
    });

  return `${parts.join(' · ')} on ${day.date}`;
}

export function UnifiedHeatmap({ data, labels, colorScale = DEFAULT_COLOR_SCALE }: UnifiedHeatmapProps) {
  const [activeCell, setActiveCell] = useState<{ x: number, y: number, text: string } | null>(null);

  // Group days by week (columns)
  // Assuming data.days is sorted and continuous.
  // We align columns to start on Sunday.
  const weeks: UnifiedDay[][] = [];
  let currentWeek: UnifiedDay[] = [];

  for (const day of data.days) {
    const dateObj = new Date(`${day.date}T00:00:00Z`); // treat as UTC for day of week logic
    const dayOfWeek = dateObj.getUTCDay();

    if (dayOfWeek === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(day);
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  const cellSize = 12;
  const cellGap = 4;
  const width = weeks.length * (cellSize + cellGap) + 20;
  const height = 7 * (cellSize + cellGap) + 20;

  return (
    <div style={{ position: 'relative', display: 'inline-block', fontFamily: 'sans-serif' }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label="Unified Activity Heatmap"
      >
        {weeks.map((week, weekIndex) => (
          <g key={weekIndex} transform={`translate(${weekIndex * (cellSize + cellGap)}, 0)`}>
            {week.map((day) => {
              const dateObj = new Date(`${day.date}T00:00:00Z`);
              const dayOfWeek = dateObj.getUTCDay();
              const y = dayOfWeek * (cellSize + cellGap);
              
              const tooltipText = formatTooltip(day, labels);
              const color = getColor(day.total, colorScale);

              return (
                <rect
                  key={day.date}
                  width={cellSize}
                  height={cellSize}
                  y={y}
                  fill={color}
                  rx={2}
                  ry={2}
                  tabIndex={0}
                  aria-label={tooltipText}
                  onMouseEnter={(e) => {
                    const rect = (e.target as SVGRectElement).getBoundingClientRect();
                    setActiveCell({ x: rect.left + rect.width / 2, y: rect.top, text: tooltipText });
                  }}
                  onMouseLeave={() => setActiveCell(null)}
                  onFocus={(e) => {
                    const rect = (e.target as SVGRectElement).getBoundingClientRect();
                    setActiveCell({ x: rect.left + rect.width / 2, y: rect.top, text: tooltipText });
                  }}
                  onBlur={() => setActiveCell(null)}
                  style={{ outline: 'none', cursor: 'pointer', transition: 'fill 0.2s' }}
                >
                  <title>{tooltipText}</title>
                </rect>
              );
            })}
          </g>
        ))}
      </svg>
      {activeCell && (
        <div
          style={{
            position: 'fixed',
            top: activeCell.y - 8,
            left: activeCell.x,
            transform: 'translate(-50%, -100%)',
            background: 'rgba(0,0,0,0.8)',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            zIndex: 1000,
          }}
          aria-hidden="true"
        >
          {activeCell.text}
        </div>
      )}
    </div>
  );
}
