import { afterEach, describe, expect, it, mock } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

let pathname = '/';
mock.module('next/navigation', () => ({ usePathname: () => pathname }));

import { cleanup, render, screen, within } from '@testing-library/react';
import postcss from 'postcss';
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

/**
 * 出典の左余白の契約。
 * 目次が本文の左に並ぶ幅はガイドごとに違うため、各ガイドの実際の CSS から求めて出典の余白と照合する。
 */
describe('source credit offset', () => {
  const ROOT = join(import.meta.dir, '../..');
  const CREDIT_CSS = readFileSync(join(ROOT, 'components/source-credit.css'), 'utf8');
  const SIDE_COLUMN_CLASSES = ['sidebar', 'sidebar-nav', 'toc'];
  const PLACEMENT_PROPERTIES = ['display', 'position', 'transform', 'left'];
  const { happyDOM } = window as unknown as {
    happyDOM: { setViewport: (size: { width: number; height: number }) => void };
  };
  const originalSize = { width: window.innerWidth, height: window.innerHeight };

  // 文書と幅は他のテストファイルと共有するため、必ず元へ戻す
  const restore = () => {
    happyDOM.setViewport(originalSize);
    document.body.innerHTML = '';
  };
  afterEach(restore);

  const styleOf = (selector: string) => {
    const element = document.querySelector(selector);
    if (!element) throw new Error(`要素がない: ${selector}`);
    return window.getComputedStyle(element);
  };

  const readGuide = (href: string) => {
    const page = ['page.tsx', 'page.dev.tsx'].map((file) => join(ROOT, 'app', href, file)).find((file) => existsSync(file));
    if (!page) throw new Error(`ページがない: ${href}`);
    const source = readFileSync(page, 'utf8');
    const styles = postcss.parse(
      [...source.matchAll(/import ['"](\.[^'"]+\.css)['"]/g)]
        .map((match) => join(dirname(page), match[1] ?? ''))
        .filter((file) => !file.includes('app/fonts/'))
        .map((file) => readFileSync(file, 'utf8'))
        .join('\n'),
    );
    // happy-dom は自己参照の CSS 変数で無限再帰するため、目次の配置に関わる宣言だけを残す
    styles.walkDecls((declaration) => {
      if (!PLACEMENT_PROPERTIES.includes(declaration.prop)) declaration.remove();
    });
    const css = styles.toString();
    const rootClass = source.match(/return \(?\s*<(?:div|main)[^>]*className="([^"]+)"/)?.[1] ?? '';
    return { css, rootClass };
  };

  /** 指定した幅で、目次が本文の左に並ぶかどうかと、出典の左右の余白を求める。 */
  const layoutAt = (guide: { css: string; rootClass: string }, sideClass: string, width: number) => {
    // happy-dom は計算済みスタイルを幅の変更後も使い回すため、幅ごとに文書を作り直す
    happyDOM.setViewport({ width, height: 900 });
    document.body.innerHTML = `<style>${guide.css}</style><style>${CREDIT_CSS}</style><div class="layout-content"><div class="${guide.rootClass}"><div class="layout"><div id="side" class="${sideClass}"></div></div></div><aside class="source-credit"></aside></div>`;
    const side = styleOf('#side');
    const credit = styleOf('.source-credit');
    // 画面外へ退避したモバイル目次は、fixed のままでも本文の横には並ばない
    const offscreen = side.transform.includes('translateX(-') || Number.parseFloat(side.left) < 0;
    return {
      beside: side.display !== 'none' && ['fixed', 'sticky'].includes(side.position) && !offscreen,
      padding: [credit.paddingLeft, credit.paddingRight],
    };
  };

  const guides = SYLLABUS_BASED.map(({ href }) => {
    const guide = readGuide(href);
    const sideClass = SIDE_COLUMN_CLASSES.find((name) => layoutAt(guide, name, 1440).beside);
    return { href, guide, sideClass };
  }).flatMap(({ href, guide, sideClass }) => (sideClass ? [{ href, guide, sideClass }] : []));
  restore();

  it('finds the side column of every guide that has one', () => {
    expect(guides).toHaveLength(32);
  });

  it.each(guides.map((entry) => [entry.href, entry] as const))('follows the side column of %s', (_, { guide, sideClass }) => {
    const breakpoints = [...guide.css.matchAll(/max-width:\s*(\d+)px\s*\)/g)].map((match) => Number(match[1]));
    const widths = [900, ...breakpoints.filter((width) => width > 700 && width < 1200)].flatMap((width) => [width, width + 1]);
    for (const width of new Set(widths)) {
      const { beside, padding } = layoutAt(guide, sideClass, width);
      expect(padding, `${width}px`).toEqual(beside ? ['352px', '32px'] : ['20px', '20px']);
    }
  });
});
