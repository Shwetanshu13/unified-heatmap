/// <reference types="vitest" />
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { UnifiedHeatmap } from '../src/UnifiedHeatmap.js';
import { UnifiedHeatmapResult } from '../src/types.js';

const mockData: UnifiedHeatmapResult = {
  generatedAt: '2023-10-02T12:00:00Z',
  sources: [],
  days: [
    {
      date: '2023-10-01',
      total: 2,
      breakdown: { github: 2 }
    },
    {
      date: '2023-10-02',
      total: 5,
      breakdown: { github: 3, codeforces: 2 }
    }
  ]
};

describe('UnifiedHeatmap', () => {
  it('renders SVG with correct number of days', () => {
    const { container } = render(<UnifiedHeatmap data={mockData} />);
    const rects = container.querySelectorAll('rect');
    expect(rects).toHaveLength(2);
  });

  it('renders native <title> tooltips for each cell', () => {
    const { container } = render(
      <UnifiedHeatmap 
        data={mockData} 
        labels={{ github: 'Commits', codeforces: 'CF' }} 
      />
    );
    const titles = Array.from(container.querySelectorAll('title'));
    
    expect(titles[0].textContent).toBe('2 Commits on 2023-10-01');
    expect(titles[1].textContent).toBe('3 Commits · 2 CF on 2023-10-02');
  });

  it('cells have proper aria-labels and are focusable', () => {
    const { container } = render(<UnifiedHeatmap data={mockData} />);
    const rects = container.querySelectorAll('rect');
    
    expect(rects[0].getAttribute('tabindex')).toBe('0');
    expect(rects[0].getAttribute('aria-label')).toBe('2 github on 2023-10-01');
  });
});
