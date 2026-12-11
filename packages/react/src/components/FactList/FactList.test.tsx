import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FactList } from './FactList';

describe('FactList', () => {
  it('is a description list of names and values', () => {
    const { container } = render(<FactList facts={[{ label: 'Size', value: '4.2 GB' }, { label: 'Picture', value: '3840 × 2160' }]} />);
    const list = container.firstElementChild as HTMLElement;
    expect(list.tagName).toBe('DL');
    expect(list.className).toBe('ps-fact-list ps-fact-list--beside');
    expect(screen.getByText('Size').tagName).toBe('DT');
    expect(screen.getByText('Size').nextElementSibling?.textContent).toBe('4.2 GB');
    expect(screen.getByText('3840 × 2160').tagName).toBe('DD');
  });

  it('shows several values under one name', () => {
    render(<FactList facts={[{ label: 'Sound', value: ['English, 5.1', 'Spanish, stereo'] }]} />);
    const values = screen.getByText('Sound').parentElement?.querySelectorAll('dd');
    expect(Array.from(values ?? []).map((v) => v.textContent)).toEqual(['English, 5.1', 'Spanish, stereo']);
  });

  it('comes in rows, and forwards its ref, className and other attributes', () => {
    const ref = createRef<HTMLDListElement>();
    render(<FactList ref={ref} variant="rows" className="mine" aria-label="About the file" facts={[{ label: 'Type', value: 'PNG image' }]} />);
    expect(ref.current?.className).toBe('ps-fact-list ps-fact-list--rows mine');
    expect(ref.current?.getAttribute('aria-label')).toBe('About the file');
  });
});
