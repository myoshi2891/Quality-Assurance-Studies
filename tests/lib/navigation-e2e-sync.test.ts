import { describe, it, expect, afterEach } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from 'next/constants';
import { createValidFileMatcher } from 'next/dist/server/lib/find-page-file';
import ts from 'typescript';
import nextConfig from '../../next.config';
import { DEV_ONLY_HREFS, selectVisible } from '../../lib/guide-visibility';
import { NAV_ITEMS } from '../../lib/navigation';
import { PAGES, EXPECTED_PAGE_COUNT } from '../../e2e/pages';

/**
 * lib/navigation.ts（グローバルナビ）と e2e/pages.ts（スモーク E2E 対象）は
 * どちらもルートの単一情報源であり、手動同期されている。
 * 片方だけ更新された場合に E2E を回さずとも `bun test` で検知できるようにする。
 */
describe('navigation registry ↔ e2e page registry', () => {
  const navHrefs = NAV_ITEMS.map((item) => item.href);
  const e2ePaths = PAGES.map((page) => page.path);

  it('contains no duplicate hrefs in the navigation registry', () => {
    expect(new Set(navHrefs).size).toBe(navHrefs.length);
  });

  it('contains no duplicate paths in the e2e page registry', () => {
    expect(new Set(e2ePaths).size).toBe(e2ePaths.length);
  });

  it('tracks the expected total route count', () => {
    expect(EXPECTED_PAGE_COUNT).toBe(135);
  });

  it('keeps EXPECTED_PAGE_COUNT in sync with the PAGES array', () => {
    expect(PAGES).toHaveLength(EXPECTED_PAGE_COUNT);
  });

  it('registers every navigation href as a smoke-tested page', () => {
    const missing = navHrefs.filter((href) => !e2ePaths.includes(href));
    expect(missing).toEqual([]);
  });

  it('registers every smoke-tested page in the global navigation', () => {
    const missing = e2ePaths.filter((path) => !navHrefs.includes(path));
    expect(missing).toEqual([]);
  });

  it('covers the same number of routes in both registries', () => {
    expect(navHrefs).toHaveLength(EXPECTED_PAGE_COUNT);
  });
});

/**
 * 公開範囲（GUIDE_SCOPE）の契約。
 * ルートは page.dev.tsx と pageExtensions、一覧は DEV_ONLY_HREFS で決まるため、
 * 片方だけの変更で「一覧にあるのに 404」「一覧にないのに開ける」状態になるのを防ぐ。
 */
describe('guide publication scope', () => {
  const APP_DIR = join(import.meta.dir, '../../app');
  const PUBLISHED_ROUTE_COUNT = 106;
  const originalScope = process.env.GUIDE_SCOPE;

  const setScope = (value: string | undefined) => {
    if (value === undefined) delete process.env.GUIDE_SCOPE;
    else process.env.GUIDE_SCOPE = value;
  };
  afterEach(() => setScope(originalScope));

  const configFor = (phase: string, requested?: string) => {
    setScope(requested);
    return nextConfig(phase);
  };

  /** Next.js 自身の照合関数でページと認識されるルートを求める（metadata ファイルは除く）。 */
  const discoveredRoutes = (pageExtensions: string[] | undefined): string[] => {
    if (!pageExtensions) throw new Error('pageExtensions が未設定');
    const matcher = createValidFileMatcher(pageExtensions, APP_DIR);
    return readdirSync(APP_DIR, { recursive: true, encoding: 'utf8' })
      .filter((file) => /(^|\/)page\.[^/]+$/.test(file) && matcher.isAppRouterPage(join(APP_DIR, file)))
      .map((file) => `/${file.split('/').slice(0, -1).join('/')}`)
      .sort();
  };

  it('lists each dev-only guide once and only for registered routes', () => {
    const navHrefs = NAV_ITEMS.map((item) => item.href);
    expect(DEV_ONLY_HREFS).toHaveLength(29);
    expect(new Set(DEV_ONLY_HREFS).size).toBe(DEV_ONLY_HREFS.length);
    expect(DEV_ONLY_HREFS.filter((href) => !navHrefs.includes(href))).toEqual([]);
  });

  it('keeps page.dev.tsx directories identical to the dev-only list', () => {
    const devPages = readdirSync(APP_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(APP_DIR, entry.name, 'page.dev.tsx')))
      .map((entry) => `/${entry.name}`);
    expect(devPages.sort()).toEqual([...DEV_ONLY_HREFS].sort());
  });

  it('never keeps both a published and a dev-only page file for one route', () => {
    const duplicated = DEV_ONLY_HREFS.filter((href) => existsSync(join(APP_DIR, href, 'page.tsx')));
    expect(duplicated).toEqual([]);
  });

  it.each([
    [PHASE_DEVELOPMENT_SERVER, undefined, 'all'],
    [PHASE_PRODUCTION_BUILD, undefined, 'public'],
    [PHASE_PRODUCTION_SERVER, undefined, 'public'],
    [PHASE_DEVELOPMENT_SERVER, 'public', 'public'],
    [PHASE_PRODUCTION_BUILD, 'all', 'all'],
    // 想定外の値で公開範囲が広がらないよう、フェーズごとの既定へ戻す
    [PHASE_PRODUCTION_BUILD, 'ALL', 'public'],
    [PHASE_PRODUCTION_BUILD, '1', 'public'],
    [PHASE_DEVELOPMENT_SERVER, '', 'all'],
  ])('resolves %s with GUIDE_SCOPE=%s to %s', (phase, requested, expected) => {
    expect(configFor(phase, requested).env?.NEXT_PUBLIC_GUIDE_SCOPE).toBe(expected);
  });

  // 全画面のビルドを .next に残すと、次の next start が開発環境専用のガイドを配信してしまう
  it.each([
    [PHASE_PRODUCTION_BUILD, undefined, '.next'],
    [PHASE_PRODUCTION_SERVER, undefined, '.next'],
    [PHASE_PRODUCTION_BUILD, 'ALL', '.next'],
    [PHASE_PRODUCTION_BUILD, 'all', '.next/all'],
    [PHASE_PRODUCTION_SERVER, 'all', '.next/all'],
    // 開発サーバーは Next.js が .next/dev へ分けるため、範囲によらず既定のまま使う
    [PHASE_DEVELOPMENT_SERVER, undefined, '.next'],
    [PHASE_DEVELOPMENT_SERVER, 'all', '.next'],
  ])('keeps the %s output with GUIDE_SCOPE=%s in %s', (phase, requested, expected) => {
    expect(configFor(phase, requested).distDir).toBe(expected);
  });

  // 別の出力先に残った古い型を検査すると、ページの改名後にビルドが失敗する
  it.each([undefined, 'all'])('type-checks only its own generated types with GUIDE_SCOPE=%s', (requested) => {
    const { distDir, typescript } = configFor(PHASE_PRODUCTION_BUILD, requested);
    const root = join(import.meta.dir, '../..');
    const { config, error } = ts.readConfigFile(join(root, typescript?.tsconfigPath ?? ''), ts.sys.readFile);
    expect(error).toBeUndefined();
    // include を省いた設定は継承元の tsconfig.json の値を使う
    const include: string[] = config.include ?? ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile).config.include;
    // 公開用のビルドが .next/dev/types も対象にする点は、出力先の分離とは別の従来からの挙動なので問わない
    const generated = include.filter((glob) => glob.startsWith('.next/') && glob !== `${distDir}/dev/types/**/*.ts`);
    expect(generated).toEqual([`${distDir}/types/**/*.ts`]);
  });

  it('serves every registered route from the development server', () => {
    const routes = discoveredRoutes(configFor(PHASE_DEVELOPMENT_SERVER).pageExtensions);
    expect(routes).toEqual(NAV_ITEMS.map((item) => item.href).sort());
    expect(routes).toHaveLength(EXPECTED_PAGE_COUNT);
  });

  it('builds only the published routes, in step with the public navigation', () => {
    const routes = discoveredRoutes(configFor(PHASE_PRODUCTION_BUILD).pageExtensions);
    expect(routes).toEqual(selectVisible(NAV_ITEMS, 'public').map((item) => item.href).sort());
    expect(routes).toHaveLength(PUBLISHED_ROUTE_COUNT);
    expect(routes.filter((route) => DEV_ONLY_HREFS.includes(route))).toEqual([]);
  });
});
