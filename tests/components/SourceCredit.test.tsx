import { afterEach, describe, expect, it, mock } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let pathname = '/';
mock.module('next/navigation', () => ({ usePathname: () => pathname }));

import { cleanup, render, screen, within } from '@testing-library/react';
import { SourceCredit } from '../../components/SourceCredit';
import { selectVisible } from '../../lib/guide-visibility';
import { findSyllabusCredit } from '../../lib/istqb-credits';
import { NAV_ITEMS } from '../../lib/navigation';

afterEach(cleanup);

const SYLLABUS_BASED = NAV_ITEMS.filter((item) => item.category === 'foundation' || item.category.startsWith('istqb-'));

const creditFor = (href: string) => {
  const credit = findSyllabusCredit(href);
  if (!credit) throw new Error(`出典が未登録: ${href}`);
  return credit;
};

describe('syllabus credit registry', () => {
  it('covers every syllabus-based guide', () => {
    expect(SYLLABUS_BASED).toHaveLength(67);
    expect(SYLLABUS_BASED.filter((item) => !findSyllabusCredit(item.href)).map((item) => item.href)).toEqual([]);
  });

  it('names a versioned syllabus, its authors and an official document for every guide', () => {
    for (const { href } of SYLLABUS_BASED) {
      const { syllabi } = creditFor(href);
      expect(syllabi.length, href).toBeGreaterThan(0);
      for (const syllabus of syllabi) {
        expect(syllabus.title, href).toMatch(/^ISTQB® Certified Tester .*Syllabus \((v\d|Version \d)/);
        expect(syllabus.authors.length, href).toBeGreaterThanOrEqual(3);
        expect(new Set(syllabus.authors).size, href).toBe(syllabus.authors.length);
        expect(syllabus.authors.filter((name) => name.trim() !== name || name.length < 5), href).toEqual([]);
        expect(new URL(syllabus.url).hostname, href).toMatch(/^(istqb|astqb)\.org$/);
      }
    }
  });

  // 接頭辞が似た資格（CTFL と CTFL-AT、CTAL-TA と CTAL-TAE など）を取り違えないこと
  it.each([
    ['/istqb-ctfl-complete-guide', 'Foundation Level Syllabus (v4.0.1'],
    ['/istqb-ctfl-v4-chapter6-test-tools', 'Foundation Level Syllabus (v4.0.1'],
    ['/istqb-ctfl-at-chapter2-fundamental-agile-testing-principles', 'Agile Tester Syllabus (Version 2014'],
    ['/istqb-ctal-tae-chapter3-test-automation-architecture', 'Test Automation Engineering Syllabus (v2.0'],
    ['/istqb-ctal-ta-chapter1-test-process', 'Test Analyst Syllabus (v4.0'],
    ['/istqb-ctal-tm-chapter2-managing-the-product', 'Test Management Syllabus (v3.0'],
    ['/istqb-ctal-tta-complete-guide', 'Technical Test Analyst Syllabus (v4.0'],
    ['/istqb-ctal-att-complete-guide', 'Agile Technical Tester Syllabus (v1.1'],
    ['/istqb-ctal-atlas-complete-guide', 'Agile Test Leadership at Scale Syllabus (v2.0'],
    ['/istqb-ct-ai-complete-guide', 'AI Testing Syllabus (v1.0'],
    ['/istqb-ct-genai-chapter1-introduction', 'Testing with Generative AI Syllabus (v1.0 / v1.1'],
    ['/istqb-ct-mbt-complete-guide', 'Model-Based Testing Syllabus (v1.1'],
    ['/istqb-ct-aut-complete-guide', 'Automotive Software Tester Syllabus (v2.1.1'],
    ['/istqb-ct-act-complete-guide', 'Acceptance Testing Syllabus (Version 2019'],
    ['/istqb-ct-mat-complete-guide', 'Mobile Application Testing Syllabus (Version 2019'],
    ['/istqb-ct-sec-complete-guide', 'Security Tester Syllabus (Version 2016'],
    ['/istqb-ct-ste-complete-guide', 'Security Test Engineer Syllabus (v1.0.1'],
    ['/istqb-ct-game-complete-guide', 'Game Testing Syllabus (v1.0.1'],
    ['/istqb-ct-tas-complete-guide', 'Test Automation Strategy Syllabus (v1.0'],
    ['/istqb-ct-pt-complete-guide', 'Performance Testing Syllabus (Version 2018'],
    ['/istqb-ct-ut-complete-guide', 'Usability Testing Syllabus (Version 2018'],
    ['/istqb-ct-gt-complete-guide', 'Gambling Industry Tester Syllabus (Version 2019'],
    ['/istqb-ct-ft-complete-guide', 'Finance Testing Syllabus (v1.0'],
    ['/istqb-ctel-itp-atp-complete-guide', 'Improving the Testing Process Syllabus (Version 2011'],
    ['/istqb-ctel-tm-otm-complete-guide', 'Test Management Syllabus (Version 2011'],
    ['/bdd-testing-guide', 'Foundation Level Syllabus (v4.0.1'],
  ])('credits %s to %s', (href, title) => {
    const { syllabi } = creditFor(href);
    expect(syllabi).toHaveLength(1);
    expect(syllabi[0]?.title).toContain(title);
  });

  it('credits both AI syllabi for the AI testing guide', () => {
    expect(creditFor('/ai-test-guide').syllabi.map((syllabus) => syllabus.title)).toEqual([
      expect.stringContaining('AI Testing Syllabus (v1.0'),
      expect.stringContaining('Testing with Generative AI Syllabus (v1.0 / v1.1'),
    ]);
  });

  it('credits the official sample exam only where a guide draws on it', () => {
    const withExam = SYLLABUS_BASED.filter((item) => creditFor(item.href).sampleExam).map((item) => item.href);
    expect(withExam.sort()).toEqual([
      '/istqb-ct-gt-complete-guide',
      '/istqb-ct-mat-complete-guide',
      '/istqb-ctal-ta-chapter4-quality-characteristics',
      '/istqb-ctal-ta-chapter5-defect-prevention',
    ]);
  });

  it('returns nothing for guides that are not syllabus-based or are not registered', () => {
    const others = NAV_ITEMS.filter((item) => !SYLLABUS_BASED.includes(item)).map((item) => item.href);
    expect([...others, '/istqb-ct-ai-unknown', '/_not-found'].filter((href) => findSyllabusCredit(href))).toEqual([]);
  });

  it('returns nothing for a dev-only guide in the public scope, where its URL is a 404 page', () => {
    const published = selectVisible(NAV_ITEMS, 'public');
    expect(findSyllabusCredit('/istqb-ct-gt-complete-guide', published)).toBeUndefined();
    expect(findSyllabusCredit('/istqb-ct-mat-complete-guide', published)).toBeDefined();
  });
});

describe('SourceCredit', () => {
  const show = (href: string) => {
    pathname = href;
    return render(<SourceCredit />);
  };

  it('acknowledges the authors and ISTQB as the source and copyright owners', () => {
    show('/istqb-ctal-tae-chapter1-introduction-and-objectives');
    const credit = screen.getByRole('complementary', { name: '出典と著作権' });
    expect(credit.textContent).toContain('著作権は、著者および International Software Testing Qualifications Board（ISTQB®）に帰属します');
    expect(credit.textContent).toContain('Andrew Pollner、Péter Földházi、Patrick Quilter、Gergely Ágnecz、László Szikszai');
    expect(credit.textContent).toContain('非公式');
  });

  it('mentions the Japanese edition and the sample exam when they apply', () => {
    show('/istqb-ctal-ta-chapter5-defect-prevention');
    const credit = screen.getByRole('complementary', { name: '出典と著作権' });
    expect(within(credit).getByRole('link', { name: /JSTQB.*日本語版/ })).toBeDefined();
    expect(within(credit).getByRole('link', { name: /Sample Exam/ })).toBeDefined();
  });

  it('opens every source in a new tab without exposing the opener', () => {
    show('/istqb-ctal-ta-chapter4-quality-characteristics');
    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThanOrEqual(3);
    for (const link of links) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
  });

  it.each(['/', '/iso-30173-guide', '/playwright-beginner-guide', '/no-such-page'])('renders nothing on %s', (href) => {
    expect(show(href).container.innerHTML).toBe('');
  });

  it('is placed once, after the page inside the layout content', () => {
    const layout = readFileSync(join(import.meta.dir, '../../app/layout.tsx'), 'utf8');
    expect(layout.match(/<SourceCredit \/>/g)).toHaveLength(1);
    expect(layout).toMatch(/<div className="layout-content">\s*\{children\}\s*<SourceCredit \/>\s*<\/div>/);
  });
});
