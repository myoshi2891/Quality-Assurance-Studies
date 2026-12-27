import { describe, it, expect, afterEach, beforeEach, mock } from 'bun:test';
import { NAV_ITEMS } from '../../lib/navigation';

let mockPathname = '/';
mock.module('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import Header from '../../components/Header';
import Nav33063 from '../../app/iso-33063-fdis-guide/NavBar';
import Nav2382 from '../../app/iso-iec-2382-15-guide/NavBar';
import Nav29119Part4 from '../../app/iso-29119-4-test-techniques-guide/NavBar';

afterEach(() => {
  cleanup();
  mockPathname = '/';
});

const openDrawer = () => {
  render(<Header />);
  fireEvent.click(screen.getByRole('button', { name: 'ガイドを探す' }));
  return screen.getByRole('dialog');
};

const searchInput = () => screen.getByRole('searchbox', { name: 'ガイドを検索' });

const sectionFor = (category: string) =>
  document.querySelector<HTMLDetailsElement>(`details[data-category="${category}"]`);

describe('Header hamburger button', () => {
  it('uses the visible label "ガイドを探す" as its accessible name', () => {
    render(<Header />);
    const btn = screen.getByRole('button', { name: 'ガイドを探す' });
    expect(btn.textContent).toBe('ガイドを探す');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  it('exposes aria-controls pointing to the drawer panel id', () => {
    render(<Header />);
    const btn = screen.getByRole('button', { name: 'ガイドを探す' });
    expect(btn.getAttribute('aria-controls')).toBe('global-nav-panel');
  });

  it('flips aria-expanded to true after a click', () => {
    render(<Header />);
    const btn = screen.getByRole('button', { name: 'ガイドを探す' });
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
  });

  it('keeps the visible label as its name when open and signals state only via aria-expanded', () => {
    render(<Header />);
    fireEvent.click(screen.getByRole('button', { name: 'ガイドを探す' }));
    const btn = screen.getByRole('button', { name: 'ガイドを探す', expanded: true });
    expect(btn.hasAttribute('aria-label')).toBe(false);
  });
});

describe('Header drawer panel', () => {
  it('does not render the dialog when closed', () => {
    render(<Header />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders 9 category headings (excluding home) when opened', () => {
    const dialog = openDrawer();
    const headings = within(dialog).getAllByRole('heading', { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual([
      '基礎テスト手法',
      'ISTQB Foundation Extension',
      'ISTQB Advanced',
      'ISTQB Specialist',
      'ISTQB Expert',
      'CI/CD & DevOps',
      'テストツール & フレームワーク',
      '名著・実践ガイド',
      'ISO 国際規格',
    ]);
  });

  it(`renders ${NAV_ITEMS.length} navigation links inside the dialog`, () => {
    const dialog = openDrawer();
    expect(within(dialog).getAllByRole('link')).toHaveLength(NAV_ITEMS.length);
  });

  it('includes a link to /istqb-ct-ai-complete-guide in the dialog', () => {
    const dialog = openDrawer();
    const link = within(dialog).getByRole('link', { name: 'AIテスト(CT-AI)ガイド' });
    expect(link.getAttribute('href')).toBe('/istqb-ct-ai-complete-guide');
  });

  it('pins the guide index link above the category sections', () => {
    const dialog = openDrawer();
    const pinned = within(dialog).getByRole('link', { name: '全ガイド一覧' });
    expect(pinned.getAttribute('href')).toBe('/');
  });
});

describe('Header drawer accordion', () => {
  it('renders each category as a collapsible details element', () => {
    openDrawer();
    const sections = document.querySelectorAll('details[data-category]');
    expect(sections).toHaveLength(9);
  });

  it('collapses every category by default on the index route', () => {
    openDrawer();
    const sections = document.querySelectorAll<HTMLDetailsElement>('details[data-category]');
    for (const section of sections) {
      expect(section.open).toBe(false);
    }
  });

  it('auto-expands only the category containing the current path', () => {
    mockPathname = '/istqb-ct-ai-complete-guide';
    openDrawer();
    expect(sectionFor('istqb-specialist')?.open).toBe(true);
    expect(sectionFor('foundation')?.open).toBe(false);
  });

  it('toggles a category open when its summary is clicked', () => {
    const dialog = openDrawer();
    const summary = within(dialog).getByRole('heading', { level: 2, name: '基礎テスト手法' })
      .closest('summary');
    if (!summary) throw new Error('expected the heading to be wrapped in a summary');
    expect(sectionFor('foundation')?.open).toBe(false);
    fireEvent.click(summary);
    expect(sectionFor('foundation')?.open).toBe(true);
    fireEvent.click(summary);
    expect(sectionFor('foundation')?.open).toBe(false);
  });

  it('exposes the item count on the summary for the CSS badge', () => {
    const dialog = openDrawer();
    const summary = within(dialog).getByRole('heading', { level: 2, name: 'ISTQB Specialist' })
      .closest('summary');
    expect(summary?.getAttribute('data-count')).toBe(String(NAV_ITEMS.filter(item => item.category === 'istqb-specialist').length));
  });
});

describe('Header drawer search', () => {
  it('renders a search box inside the drawer', () => {
    openDrawer();
    expect(searchInput()).toBeDefined();
  });

  it('filters the drawer links down to the matching guides', () => {
    const dialog = openDrawer();
    fireEvent.change(searchInput(), { target: { value: 'cypress' } });
    const links = within(dialog).getAllByRole('link');
    const hrefs = links.map((l) => l.getAttribute('href'));
    expect(hrefs).toContain('/cypress-beginner-guide');
    expect(hrefs).not.toContain('/istqb-ct-ai-complete-guide');
  });

  it('expands every remaining category while a query is active', () => {
    openDrawer();
    fireEvent.change(searchInput(), { target: { value: 'テスト' } });
    const sections = document.querySelectorAll<HTMLDetailsElement>('details[data-category]');
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) {
      expect(section.open).toBe(true);
    }
  });

  it('hides categories with no matching guide', () => {
    openDrawer();
    fireEvent.change(searchInput(), { target: { value: 'cypress' } });
    expect(sectionFor('istqb-specialist')).toBeNull();
    expect(sectionFor('tools-frameworks')).not.toBeNull();
  });

  it('shows an empty state when nothing matches', () => {
    const dialog = openDrawer();
    fireEvent.change(searchInput(), { target: { value: 'zzzz-no-such-guide' } });
    expect(within(dialog).getByText('該当するガイドがありません')).toBeDefined();
  });

  it('keeps the pinned guide index link visible while filtering', () => {
    const dialog = openDrawer();
    fireEvent.change(searchInput(), { target: { value: 'zzzz-no-such-guide' } });
    expect(within(dialog).getByRole('link', { name: '全ガイド一覧' })).toBeDefined();
  });

  it('resets the query when the drawer is reopened', () => {
    render(<Header />);
    fireEvent.click(screen.getByRole('button', { name: 'ガイドを探す' }));
    fireEvent.change(searchInput(), { target: { value: 'cypress' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'ガイドを探す' }));
    expect((searchInput() as HTMLInputElement).value).toBe('');
  });
});

describe('Header drawer close behavior', () => {
  it('closes when Escape key is pressed', () => {
    openDrawer();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes when a link inside the drawer is clicked', () => {
    const dialog = openDrawer();
    const firstLink = within(dialog).getAllByRole('link')[0];
    if (!firstLink) throw new Error('expected at least one link in drawer');
    fireEvent.click(firstLink);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes when the overlay is clicked', () => {
    openDrawer();
    const overlay = document.querySelector('.nav-overlay');
    if (!overlay) throw new Error('expected nav-overlay element');
    fireEvent.click(overlay);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Header active link (aria-current)', () => {
  beforeEach(() => {
    mockPathname = '/istqb-ct-ai-complete-guide';
  });

  it('marks the matching drawer link with aria-current="page"', () => {
    const dialog = openDrawer();
    const active = within(dialog).getByRole('link', { name: 'AIテスト(CT-AI)ガイド' });
    expect(active.getAttribute('aria-current')).toBe('page');
  });

  it('does not mark non-matching drawer links with aria-current', () => {
    const dialog = openDrawer();
    const home = within(dialog).getByRole('link', { name: '全ガイド一覧' });
    expect(home.getAttribute('aria-current')).toBeNull();
  });
});

describe('Header legacy cleanup', () => {
  it('no longer renders the legacy .nav-links container', () => {
    render(<Header />);
    expect(document.querySelector('.nav-links')).toBeNull();
  });

  it('no longer renders the "Next.js SPA" badge', () => {
    render(<Header />);
    expect(screen.queryByText('Next.js SPA')).toBeNull();
  });
});

describe('Header CSS class hooks', () => {
  it('hamburger button carries the nav-hamburger class', () => {
    render(<Header />);
    const btn = screen.getByRole('button', { name: 'ガイドを探す' });
    expect(btn.classList.contains('nav-hamburger')).toBe(true);
  });

  it('drawer carries the nav-drawer class when open', () => {
    const dialog = openDrawer();
    expect(dialog.classList.contains('nav-drawer')).toBe(true);
  });
});

describe('Header body scroll lock and focus', () => {
  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('locks body scroll while the drawer is open', () => {
    render(<Header />);
    expect(document.body.style.overflow).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'ガイドを探す' }));
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('restores body scroll after the drawer is closed', () => {
    render(<Header />);
    fireEvent.click(screen.getByRole('button', { name: 'ガイドを探す' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.body.style.overflow).toBe('');
  });

  it('focuses the search box when the drawer opens', () => {
    openDrawer();
    expect(document.activeElement).toBe(searchInput());
  });
});

describe('Library menu refinement', () => {
  it('announces filtered results and allows resetting an empty search', () => {
    const dialog = openDrawer();
    expect(within(dialog).getByRole('status').textContent).toBe(`${NAV_ITEMS.length - 1} 件のガイド / カテゴリから探す`);
    fireEvent.change(searchInput(), { target: { value: 'zzzz-no-such-guide' } });
    expect(within(dialog).getByRole('status').textContent).toBe('0 件のガイドが見つかりました');
    fireEvent.click(within(dialog).getByRole('button', { name: '検索をクリア' }));
    expect((searchInput() as HTMLInputElement).value).toBe('');
    expect(document.activeElement).toBe(searchInput());
  });

  it('keeps keyboard focus inside the modal in both directions', () => {
    const dialog = openDrawer();
    const close = within(dialog).getByRole('button', { name: 'ナビゲーションを閉じる' });
    const summaries = dialog.querySelectorAll('summary');
    const last = summaries[summaries.length - 1] as HTMLElement;
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('pulls focus back into the modal when Tab is pressed from outside the panel', () => {
    const dialog = openDrawer();
    const close = within(dialog).getByRole('button', { name: 'ナビゲーションを閉じる' });
    const summaries = dialog.querySelectorAll('summary');
    const last = summaries[summaries.length - 1] as HTMLElement;
    // 失敗時に DOM 要素の差分出力が極端に遅くなるため、要素の比較は真偽値で行う
    const hamburger = document.querySelector('.nav-hamburger') as HTMLElement;
    hamburger.focus();
    fireEvent.keyDown(hamburger, { key: 'Tab' });
    expect(document.activeElement === close).toBe(true);
    hamburger.focus();
    fireEvent.keyDown(hamburger, { key: 'Tab', shiftKey: true });
    expect(document.activeElement === last).toBe(true);
    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document.body, { key: 'Tab', shiftKey: true });
    expect(document.activeElement === last).toBe(true);
    (document.activeElement as HTMLElement).blur();
    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(document.activeElement === close).toBe(true);
  });

  it('provides descriptions without changing link accessible names', () => {
    const dialog = openDrawer();
    const link = within(dialog).getByRole('link', { name: 'AIテスト(CT-AI)ガイド' });
    const id = link.getAttribute('aria-describedby');
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)?.textContent).toBe(NAV_ITEMS.find(i => i.href === '/istqb-ct-ai-complete-guide')?.description);
  });
});

for (const [name, NavBar, className] of [
  ['33063', Nav33063, 'iso33063-page'],
  ['2382', Nav2382, 'iso2382-page'],
] as const) {
  for (const openGlobalFirst of [false, true]) {
    for (const closeGlobalFirst of [false, true]) {
      it(`${name}: overlapping drawers preserve overflow (open global first=${openGlobalFirst}, close global first=${closeGlobalFirst})`, () => {
        const matchMedia = window.matchMedia;
        const overflow = document.body.style.overflow;
        window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
        const r = render(<><Header /><div className={className}><NavBar /><main className="main" /></div></>);
        try {
          document.body.style.overflow = 'auto';
          const globalToggle = r.getByRole('button', { name: 'ガイドを探す' });
          const tocToggle = r.container.querySelector<HTMLButtonElement>('#navtoggle, .sidebar-toggle')!;
          fireEvent.click(openGlobalFirst ? globalToggle : tocToggle);
          fireEvent.click(openGlobalFirst ? tocToggle : globalToggle);
          expect(document.body.style.overflow).toBe('hidden');
          fireEvent.click(closeGlobalFirst ? globalToggle : tocToggle);
          expect(document.body.style.overflow).toBe('hidden');
          fireEvent.click(closeGlobalFirst ? tocToggle : globalToggle);
          expect(document.body.style.overflow).toBe('auto');
        } finally {
          r.unmount();
          window.matchMedia = matchMedia;
          document.body.style.overflow = overflow;
        }
      });
    }
  }
}

it('2382: global drawer owns Tab and Escape while the TOC remains open', () => {
  const matchMedia = window.matchMedia;
  window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  const r = render(<><Header /><div className="iso2382-page"><Nav2382 /><main className="main" /></div></>);
  try {
    const tocToggle = r.container.querySelector<HTMLButtonElement>('.sidebar-toggle')!;
    fireEvent.click(tocToggle);
    fireEvent.click(r.getByRole('button', { name: 'ガイドを探す' }));
    const close = r.getByRole('button', { name: 'ナビゲーションを閉じる' });
    const summaries = r.getByRole('dialog', { name: 'ナビゲーションメニュー' }).querySelectorAll<HTMLElement>('summary');
    const last = summaries[summaries.length - 1]!;
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement === close).toBe(true);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement === last).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(r.queryByRole('dialog', { name: 'ナビゲーションメニュー' })).toBeNull();
    expect(r.getByRole('dialog', { name: '目次' })).toBeTruthy();
    expect(tocToggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement === r.container.querySelector('aside a')).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(tocToggle.getAttribute('aria-expanded')).toBe('false');
  } finally {
    r.unmount();
    window.matchMedia = matchMedia;
  }
});

it('29119-4: opening the TOC takes modal ownership from the global menu', () => {
  const matchMedia = window.matchMedia;
  const overflow = document.body.style.overflow;
  window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  document.body.style.overflow = 'auto';
  const r = render(<><Header /><div className="iso29119-4-page"><Nav29119Part4 /><main className="main" /></div></>);
  // 失敗時に DOM ツリー全体が出力されないよう、要素ではなく真偽値で比較する
  const globalMenuOpen = () => document.getElementById('global-nav-panel') !== null;
  const tocOpen = () => r.container.querySelector('[role="dialog"][aria-label="目次"]') !== null;
  try {
    const globalToggle = r.getByRole('button', { name: 'ガイドを探す' });
    const tocToggle = r.container.querySelector<HTMLButtonElement>('#tg')!;
    fireEvent.click(globalToggle);
    expect(globalMenuOpen()).toBe(true);

    // 目次を開くとグローバルメニューは閉じ、フォーカスとスクロールロックは目次が引き継ぐ
    fireEvent.click(tocToggle);
    expect(globalMenuOpen()).toBe(false);
    expect(tocOpen()).toBe(true);
    expect(document.activeElement === r.container.querySelector('#sb a')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    // Escape 1 回で閉じるのは目次だけで、フォーカスは目次ボタンへ戻る
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(tocOpen()).toBe(false);
    expect(document.activeElement === tocToggle).toBe(true);
    expect(document.body.style.overflow).toBe('auto');

    // 横取りで閉じた後も、次に Escape で閉じたときはハンバーガーへフォーカスが戻る
    fireEvent.click(globalToggle);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(globalMenuOpen()).toBe(false);
    expect(document.activeElement === globalToggle).toBe(true);

    // 逆順でも占有者は常に 1 つ
    fireEvent.click(tocToggle);
    fireEvent.click(globalToggle);
    expect(tocOpen()).toBe(false);
    expect(globalMenuOpen()).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
  } finally {
    r.unmount();
    window.matchMedia = matchMedia;
    document.body.style.overflow = overflow;
  }
});
