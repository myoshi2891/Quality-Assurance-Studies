import { describe, it, expect } from 'bun:test';
import { DEV_ONLY_HREFS, selectVisible } from '../../lib/guide-visibility';
import {
  NAV_ITEMS,
  groupByCategory,
  matchesQuery,
  CATEGORY_ORDER,
  CATEGORY_TITLES,
  CATEGORY_CODES,
  type NavItem,
} from '../../lib/navigation';

describe('NAV_ITEMS', () => {
  it('contains 135 entries (home + 9 foundation + 11 fdn-ext + 22 advanced + 20 specialist + 5 expert + 2 cicd-devops + 8 tools-frameworks + 27 books-practices + 30 iso)', () => {
    expect(NAV_ITEMS).toHaveLength(135);
  });

  it('every item has a unique href', () => {
    const hrefs = NAV_ITEMS.map((item: NavItem) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('every item has a non-empty Japanese label with no leading/trailing whitespace', () => {
    for (const item of NAV_ITEMS) {
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(item.label).toBe(item.label.trim());
    }
  });

  it('every item has a non-empty description with no leading/trailing whitespace', () => {
    for (const item of NAV_ITEMS) {
      expect(item.description.trim().length).toBeGreaterThan(0);
      expect(item.description).toBe(item.description.trim());
    }
  });

  it('keeps every description short enough for a card (<= 80 chars)', () => {
    for (const item of NAV_ITEMS) {
      expect(item.description.length).toBeLessThanOrEqual(80);
    }
  });

  it('classifies /istqb-ct-ai-complete-guide as istqb-specialist', () => {
    const ai = NAV_ITEMS.find((item: NavItem) => item.href === '/istqb-ct-ai-complete-guide');
    expect(ai?.category).toBe('istqb-specialist');
  });

  it('classifies /istqb-ctfl-at-complete-guide as istqb-foundation-ext', () => {
    const ctflAt = NAV_ITEMS.find((item: NavItem) => item.href === '/istqb-ctfl-at-complete-guide');
    expect(ctflAt?.category).toBe('istqb-foundation-ext');
  });

  it('pins /istqb-ctfl-complete-guide under istqb-foundation-ext (catches reorder/misclassification)', () => {
    const ctfl = NAV_ITEMS.find((item: NavItem) => item.href === '/istqb-ctfl-complete-guide');
    expect(ctfl).toBeDefined();
    expect(ctfl?.category).toBe('istqb-foundation-ext');
  });

  it('classifies /github-actions as cicd-devops', () => {
    const gha = NAV_ITEMS.find((item: NavItem) => item.href === '/github-actions');
    expect(gha).toBeDefined();
    expect(gha?.category).toBe('cicd-devops');
  });

  it('classifies /github-actions-guide as cicd-devops', () => {
    const gha = NAV_ITEMS.find((item: NavItem) => item.href === '/github-actions-guide');
    expect(gha).toBeDefined();
    expect(gha?.category).toBe('cicd-devops');
  });

  it('classifies /playwright-beginner-guide as tools-frameworks', () => {
    const pw = NAV_ITEMS.find((item: NavItem) => item.href === '/playwright-beginner-guide');
    expect(pw).toBeDefined();
    expect(pw?.category).toBe('tools-frameworks');
  });

  it('classifies /sonarqube-intermediate-guide as tools-frameworks', () => {
    const sq = NAV_ITEMS.find((item: NavItem) => item.href === '/sonarqube-intermediate-guide');
    expect(sq).toBeDefined();
    expect(sq?.category).toBe('tools-frameworks');
  });

  it('classifies /cucumber-beginner-guide as tools-frameworks', () => {
    const cuc = NAV_ITEMS.find((item: NavItem) => item.href === '/cucumber-beginner-guide');
    expect(cuc).toBeDefined();
    expect(cuc?.category).toBe('tools-frameworks');
  });

  it('classifies /cypress-beginner-guide as tools-frameworks', () => {
    const cyp = NAV_ITEMS.find((item: NavItem) => item.href === '/cypress-beginner-guide');
    expect(cyp).toBeDefined();
    expect(cyp?.category).toBe('tools-frameworks');
  });

  it('classifies /selenium-beginner-guide as tools-frameworks', () => {
    const sel = NAV_ITEMS.find((item: NavItem) => item.href === '/selenium-beginner-guide');
    expect(sel).toBeDefined();
    expect(sel?.category).toBe('tools-frameworks');
  });

  it('classifies /appium-essentials-guide as tools-frameworks', () => {
    const appium = NAV_ITEMS.find((item: NavItem) => item.href === '/appium-essentials-guide');
    expect(appium).toBeDefined();
    expect(appium?.category).toBe('tools-frameworks');
  });

  it('classifies /owasp-zap-beginner-guide as tools-frameworks', () => {
    const zap = NAV_ITEMS.find((item: NavItem) => item.href === '/owasp-zap-beginner-guide');
    expect(zap).toBeDefined();
    expect(zap?.category).toBe('tools-frameworks');
  });

  it('classifies /clean-code-cookbook-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/clean-code-cookbook-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /the-way-of-the-web-tester-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/the-way-of-the-web-tester-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /testing-web-apis-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/testing-web-apis-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /software-test-design-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/software-test-design-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /secure-by-design-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/secure-by-design-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /how-google-tests-software-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/how-google-tests-software-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /leading-quality-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/leading-quality-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /agile-testing-practical-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/agile-testing-practical-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /explore-it-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/explore-it-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /lessons-learned-in-software-testing-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/lessons-learned-in-software-testing-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /art-of-software-testing-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/art-of-software-testing-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /test-driven-development-by-example-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/test-driven-development-by-example-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /unit-testing-principles-practices-patterns-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/unit-testing-principles-practices-patterns-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /perfect-software-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/perfect-software-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /ai-driven-software-testing-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/ai-driven-software-testing-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
  });

  it('classifies /testing-ai-confidence-engineering-guide as books-practices', () => {
    const book = NAV_ITEMS.find((item: NavItem) => item.href === '/testing-ai-confidence-engineering-guide');
    expect(book).toBeDefined();
    expect(book?.category).toBe('books-practices');
    expect(book?.label).toBe('Testing AI 完全ガイド');
  });

  it('classifies /iso-29119-1-2022-guide as iso', () => {
    const item = NAV_ITEMS.find((i: NavItem) => i.href === '/iso-29119-1-2022-guide');
    expect(item).toBeDefined();
    expect(item?.category).toBe('iso');
    expect(item?.label).toBe('ISO 29119-1:2022 ガイド');
  });

  it('classifies home "/" as home category and labels it as the guide index', () => {
    const home = NAV_ITEMS.find((item: NavItem) => item.href === '/');
    expect(home).toBeDefined();
    expect(home?.category).toBe('home');
    expect(home?.label).toBe('全ガイド一覧');
  });

  it('registers the relocated 羅針盤 guide under foundation', () => {
    const rashinban = NAV_ITEMS.find(
      (item: NavItem) => item.href === '/modern-software-testing-complete-guide-2025'
    );
    expect(rashinban).toBeDefined();
    expect(rashinban?.category).toBe('foundation');
  });

  it('contains exactly one item in the home category', () => {
    const homeItems = NAV_ITEMS.filter((item: NavItem) => item.category === 'home');
    expect(homeItems).toHaveLength(1);
  });
});

describe('CATEGORY_ORDER / CATEGORY_TITLES', () => {
  it('exposes the display order including the reserved books-practices category', () => {
    expect(CATEGORY_ORDER).toEqual([
      'home',
      'foundation',
      'istqb-foundation-ext',
      'istqb-advanced',
      'istqb-specialist',
      'istqb-expert',
      'cicd-devops',
      'tools-frameworks',
      'books-practices',
      'iso',
    ]);
  });

  it('provides a non-empty title for every ordered category', () => {
    for (const category of CATEGORY_ORDER) {
      expect(CATEGORY_TITLES[category].trim().length).toBeGreaterThan(0);
    }
  });

  it('assigns every NAV_ITEMS category a slot in CATEGORY_ORDER', () => {
    for (const item of NAV_ITEMS) {
      expect(CATEGORY_ORDER).toContain(item.category);
    }
  });
});

describe('CATEGORY_CODES', () => {
  it('provides a short code for every ordered category', () => {
    for (const category of CATEGORY_ORDER) {
      expect(CATEGORY_CODES[category].trim().length).toBeGreaterThan(0);
    }
  });

  it('uses the real ISTQB abbreviations so the code carries information', () => {
    expect(CATEGORY_CODES['istqb-foundation-ext']).toBe('CTFL');
    expect(CATEGORY_CODES['istqb-advanced']).toBe('CTAL');
    expect(CATEGORY_CODES['istqb-specialist']).toBe('CT-*');
    expect(CATEGORY_CODES['istqb-expert']).toBe('CTEL');
  });

  it('keeps every code short enough for the level spine (<= 6 chars)', () => {
    for (const category of CATEGORY_ORDER) {
      expect(CATEGORY_CODES[category].length).toBeLessThanOrEqual(6);
    }
  });

  it('assigns a distinct code to every category', () => {
    const codes = CATEGORY_ORDER.map((c) => CATEGORY_CODES[c]);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe('groupByCategory', () => {
  it('returns groups in fixed display order', () => {
    const groups = groupByCategory(NAV_ITEMS);
    expect(groups.map((g) => g.category)).toEqual([
      'home',
      'foundation',
      'istqb-foundation-ext',
      'istqb-advanced',
      'istqb-specialist',
      'istqb-expert',
      'cicd-devops',
      'tools-frameworks',
      'books-practices',
      'iso',
    ]);
  });

  it('places 30 items in the iso group', () => {
    const iso = groupByCategory(NAV_ITEMS).find((g) => g.category === 'iso');
    expect(iso?.items.map(item => item.href)).toEqual(['/iso-29119-1-2022-guide', '/iec-62304-beginner-guide', '/iso-9075-1-guide', '/iso-11179-1-2023-guide', '/iso-14496-22-guide','/iso-19770-5-guide', '/iso-23009-1-2026-guide','/iso-27799-2025-guide','/iso-30130-guide','/iso-iec-tr-29138-2-2009-guide','/iso-iec-5338-guide', '/iso-14496-22-2026-beginner-guide', '/iso-iec-30141-2024-guide', '/iso-iec-ts-30149-2024-guide','/iso-iec-ieee-29119-3-2021-guide','/iso-iec-9075-1-2023-guide','/iso-iec-40500-2025-guide','/iec62304-beginner-guide','/iso-19770-1-guide','/iso-27031-2025-guide','/iso-30173-guide','/iso-iec-tr-29119-13-guide','/iso-iec-awi-ts-42119-7-guide','/iso-iec-42001-2023-beginner-guide','/iso-iec-29110-5-1-2-2025-beginner-guide','/iso-iec-2382-15-guide','/iso-33063-fdis-guide','/iso-iec-42005-2025-beginner-guide','/iso-29119-2-test-processes-guide','/iso-29119-4-test-techniques-guide']);
    expect(iso?.title).toBe('ISO 国際規格');
  });

  it('places 9 items in the foundation group', () => {
    const foundation = groupByCategory(NAV_ITEMS).find((g) => g.category === 'foundation');
    expect(foundation?.items).toHaveLength(9);
  });

  it('classifies /component-based-testing-qa-guide as books-practices', () => {
    const item = NAV_ITEMS.find((i: NavItem) => i.href === '/component-based-testing-qa-guide');
    expect(item?.category).toBe('books-practices');
  });

  it('classifies /software-testing-with-generative-ai-guide as books-practices', () => {
    const item = NAV_ITEMS.find((i: NavItem) => i.href === '/software-testing-with-generative-ai-guide');
    expect(item?.category).toBe('books-practices');
  });

  it('places 2 items in the cicd-devops group', () => {
    const cicd = groupByCategory(NAV_ITEMS).find((g) => g.category === 'cicd-devops');
    expect(cicd?.items).toHaveLength(2);
  });

  it('places 8 items in the tools-frameworks group', () => {
    const tools = groupByCategory(NAV_ITEMS).find((g) => g.category === 'tools-frameworks');
    expect(tools?.items).toHaveLength(8);
  });

  it('places 27 items in the books-practices group', () => {
    const books = groupByCategory(NAV_ITEMS).find((g) => g.category === 'books-practices');
    expect(books?.items).toHaveLength(27);
    expect(books?.title).toBe('名著・実践ガイド');
  });

  it('registers the automating-data-quality-monitoring-guide in books-practices', () => {
    const item = NAV_ITEMS.find(
      (entry: NavItem) => entry.href === '/automating-data-quality-monitoring-guide'
    );
    expect(item).toBeDefined();
    expect(item?.category).toBe('books-practices');
    expect(item?.label).toBe('データ品質モニタリング自動化ガイド');
    expect(item?.description.length).toBeGreaterThan(0);
    expect(item?.description.length).toBeLessThanOrEqual(80);
  });

  it('assigns a non-empty display title to every group', () => {
    for (const group of groupByCategory(NAV_ITEMS)) {
      expect(group.title.length).toBeGreaterThan(0);
    }
  });

  it('preserves the original item order within each group', () => {
    const advanced = groupByCategory(NAV_ITEMS).find((g) => g.category === 'istqb-advanced');
    expect(advanced?.items.map((i) => i.href)).toEqual([
      '/istqb-ctal-tae-complete-guide',
      '/istqb-ctal-tae-chapter1-introduction-and-objectives',
      '/istqb-ctal-tae-chapter2-preparing-for-test-automation',
      '/istqb-ctal-tae-chapter3-test-automation-architecture',
      '/istqb-ctal-tae-chapter4-implementing-test-automation',
      '/istqb-ctal-tae-chapter5-implementation-deployment-strategies',
      '/istqb-ctal-tae-chapter6-test-automation-reporting-and-metrics',
      '/istqb-ctal-tae-chapter7-verifying-the-test-automation-solution',
      '/istqb-ctal-tae-chapter8-continuous-improvement',
      '/istqb-ctal-ta-complete-guide',
      '/istqb-ctal-ta-chapter1-test-process',
      '/istqb-ctal-ta-chapter2-risk-based-testing',
      '/istqb-ctal-ta-chapter3-test-analysis-and-design',
      '/istqb-ctal-ta-chapter4-quality-characteristics',
      '/istqb-ctal-ta-chapter5-defect-prevention',
      '/istqb-ctal-tm-complete-guide',
      '/istqb-ctal-tm-chapter1-managing-the-test-activities',
      '/istqb-ctal-tm-chapter2-managing-the-product',
      '/istqb-ctal-tm-chapter3-managing-the-team',
      '/istqb-ctal-tta-complete-guide',
      '/istqb-ctal-att-complete-guide',
      '/istqb-ctal-atlas-complete-guide',
    ]);
  });

  it('omits empty categories from the result', () => {
    const onlyHome: NavItem[] = [
      { href: '/', label: 'Home', description: 'index', category: 'home' },
    ];
    const groups = groupByCategory(onlyHome);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.category).toBe('home');
  });
});

describe('groupByCategory extensibility', () => {
  it('absorbs a new specialist guide without code changes', () => {
    const originalCount = groupByCategory(NAV_ITEMS).find(
      (g) => g.category === 'istqb-specialist',
    )?.items.length ?? 0;
    const futureGuide: NavItem = {
      href: '/istqb-ct-future-complete-guide',
      label: '将来のスペシャリストガイド',
      description: '将来追加されるスペシャリストレベルのガイド。',
      category: 'istqb-specialist',
    };
    const extended: readonly NavItem[] = [...NAV_ITEMS, futureGuide];
    const specialist = groupByCategory(extended).find((g) => g.category === 'istqb-specialist');
    expect(specialist?.items).toHaveLength(originalCount + 1);
    expect(specialist?.items.at(-1)?.href).toBe('/istqb-ct-future-complete-guide');
  });

  it('surfaces the reserved books-practices category once it receives an item', () => {
    const withoutBooks = NAV_ITEMS.filter((i) => i.category !== 'books-practices');
    expect(groupByCategory(withoutBooks).some((g) => g.category === 'books-practices')).toBe(false);

    const book: NavItem = {
      href: '/leading-quality-guide',
      label: 'Leading Quality ガイド',
      description: '品質文化とリーダーシップを扱う名著ガイド。',
      category: 'books-practices',
    };
    const groups = groupByCategory([...withoutBooks, book]);
    expect(groups.map((g) => g.category)).toEqual([
      'home',
      'foundation',
      'istqb-foundation-ext',
      'istqb-advanced',
      'istqb-specialist',
      'istqb-expert',
      'cicd-devops',
      'tools-frameworks',
      'books-practices',
      'iso',
    ]);
  });
});

describe('matchesQuery', () => {
  const item: NavItem = {
    href: '/playwright-beginner-guide',
    label: 'Playwright 入門ガイド',
    description: 'ブラウザ自動化フレームワーク Playwright の基礎。',
    category: 'tools-frameworks',
  };

  it('matches every item when the query is empty or whitespace only', () => {
    expect(matchesQuery(item, '')).toBe(true);
    expect(matchesQuery(item, '   ')).toBe(true);
  });

  it('matches on the label', () => {
    expect(matchesQuery(item, '入門')).toBe(true);
  });

  it('matches on the description', () => {
    expect(matchesQuery(item, 'ブラウザ自動化')).toBe(true);
  });

  it('matches on the href slug', () => {
    expect(matchesQuery(item, 'beginner-guide')).toBe(true);
  });

  it('is case-insensitive for ASCII queries', () => {
    expect(matchesQuery(item, 'PLAYWRIGHT')).toBe(true);
    expect(matchesQuery(item, 'playwright')).toBe(true);
  });

  it('ignores surrounding whitespace in the query', () => {
    expect(matchesQuery(item, '  Playwright  ')).toBe(true);
  });

  it('returns false when nothing matches', () => {
    expect(matchesQuery(item, 'zzzz-no-such-guide')).toBe(false);
  });

  it('narrows NAV_ITEMS to the CTFL chapter guides for the query "ctfl v4"', () => {
    const hits = NAV_ITEMS.filter((i) => matchesQuery(i, 'ctfl-v4'));
    expect(hits.length).toBeGreaterThan(0);
    for (const hit of hits) {
      expect(hit.href).toContain('ctfl-v4');
    }
  });

  it('matches CT-GenAI Chapter 1 with queries "生成AI", "第1章", and "CT-GenAI"', () => {
    const ch1 = NAV_ITEMS.find((i) => i.href === '/istqb-ct-genai-chapter1-introduction');
    expect(ch1).toBeDefined();
    expect(matchesQuery(ch1!, '生成AI')).toBe(true);
    expect(matchesQuery(ch1!, '第1章')).toBe(true);
    expect(matchesQuery(ch1!, 'CT-GenAI')).toBe(true);
  });
});

it('registers ISO/IEC TR 29138-2 under ISO', () => {
  expect(NAV_ITEMS.find(item => item.href === '/iso-iec-tr-29138-2-2009-guide')).toEqual({ href: '/iso-iec-tr-29138-2-2009-guide', label: 'ISO/IEC TR 29138-2:2009 初学者ガイド', description: 'アクセシビリティ規格インベントリの7分類と、実務での利用方法を学ぶ。', category: 'iso' });
});

it('registers ISO/IEC TS 30149 under ISO', () => {
  expect(NAV_ITEMS.find(item => item.href === '/iso-iec-ts-30149-2024-guide')).toEqual({ href: '/iso-iec-ts-30149-2024-guide', label: 'ISO/IEC TS 30149:2024 初学者ガイド', description: 'IoTの信頼に足る性質を、5特性・管理・保証・実務チェックから段階的に学ぶ。', category: 'iso' });
});

it('registers ISO IEC IEEE 29119-3 under ISO with its learning summary', () => {
  expect(NAV_ITEMS.find(item => item.href === '/iso-iec-ieee-29119-3-2021-guide')).toEqual({ href: '/iso-iec-ieee-29119-3-2021-guide', label: 'ISO/IEC/IEEE 29119-3:2021 初学者ガイド', description: 'テスト文書の役割・記載項目・適合とテーラリングを、実務例から段階的に学ぶ。', category: 'iso' });
});

it('registers ISO/IEC 27031:2025 under ISO', () => {
  expect(NAV_ITEMS.find(item => item.href === '/iso-27031-2025-guide')).toEqual({ href: '/iso-27031-2025-guide', label: 'ISO/IEC 27031:2025 初学者ガイド', description: '事業継続のためのICTの準備（IRBC）のガイダンスとクラウドDR方式の解説。', category: 'iso' });
});

it('registers ISO/IEC 30173:2023 under ISO', () => {
  expect(NAV_ITEMS.find(item => item.href === '/iso-30173-guide')).toEqual({ href: '/iso-30173-guide', label: 'ISO/IEC 30173:2023 初学者ガイド', description: 'デジタルツインの概念・用語・システムコンテキスト・関係者と実務活用を学ぶ。', category: 'iso' });
});


it('registers ISO/IEC TR 29119-13 biometric testing under ISO', () => {
  expect(NAV_ITEMS.find(item => item.href === '/iso-iec-tr-29119-13-guide')).toEqual({ href: '/iso-iec-tr-29119-13-guide', label: 'ISO/IEC TR 29119-13 生体認証テストガイド', description: '生体認証の性能指標・全品質特性・リスクベースドテストと29119シリーズの適用を学ぶ。', category: 'iso' });
});

describe('selectVisible', () => {
  it.each([undefined, 'all', ''])('returns every guide in order for scope %p', (scope) => {
    expect(selectVisible(NAV_ITEMS, scope)).toEqual(NAV_ITEMS);
  });

  it('removes only the dev-only guides from the public scope and keeps the order', () => {
    const visible = selectVisible(NAV_ITEMS, 'public');
    expect(visible).toEqual(NAV_ITEMS.filter((item) => !DEV_ONLY_HREFS.includes(item.href)));
    expect(visible).toHaveLength(NAV_ITEMS.length - DEV_ONLY_HREFS.length);
  });

  it('drops the books category from the public index because all of its guides are dev-only', () => {
    const categories = groupByCategory(selectVisible(NAV_ITEMS, 'public')).map((group) => group.category);
    expect(categories).toEqual(CATEGORY_ORDER.filter((category) => category !== 'books-practices'));
  });
});

describe('NAV_ITEMS under a build scope', () => {
  // NAV_ITEMS は読み込み時に確定するため、クエリ付き import で別インスタンスとして評価する
  const loadNavigation = async (scope: 'all' | 'public'): Promise<readonly NavItem[]> => {
    const original = process.env.NEXT_PUBLIC_GUIDE_SCOPE;
    process.env.NEXT_PUBLIC_GUIDE_SCOPE = scope;
    try {
      const specifier = `../../lib/navigation?scope=${scope}`;
      const loaded: { NAV_ITEMS: readonly NavItem[] } = await import(specifier);
      return loaded.NAV_ITEMS;
    } finally {
      if (original === undefined) delete process.env.NEXT_PUBLIC_GUIDE_SCOPE;
      else process.env.NEXT_PUBLIC_GUIDE_SCOPE = original;
    }
  };

  it('exposes only published guides to the header and the index in a public build', async () => {
    expect(await loadNavigation('public')).toEqual(selectVisible(NAV_ITEMS, 'public'));
  });

  it('exposes every guide when the scope is all', async () => {
    expect(await loadNavigation('all')).toEqual(NAV_ITEMS);
  });
});
