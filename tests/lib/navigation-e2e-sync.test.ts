import { describe, it, expect, afterAll, afterEach, beforeAll } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from 'next/constants';
import { createValidFileMatcher } from 'next/dist/server/lib/find-page-file';
import ts from 'typescript';
import type nextConfig from '../../next.config';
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
  const ROOT = join(import.meta.dir, '../..');
  const APP_DIR = join(ROOT, 'app');
  const PUBLISHED_ROUTE_COUNT = 106;
  const originalScope = process.env.GUIDE_SCOPE;

  const setScope = (value: string | undefined) => {
    if (value === undefined) delete process.env.GUIDE_SCOPE;
    else process.env.GUIDE_SCOPE = value;
  };
  afterEach(() => setScope(originalScope));

  const workspaces: string[] = [];
  afterAll(() => {
    for (const directory of workspaces) rmSync(directory, { recursive: true, force: true });
  });

  /**
   * next.config.ts を一時プロジェクトへ複製して読み込む。
   * 起動時の検査は設定ファイルと同じ場所の .next を読むため、開発機に残った成果物で結果が変わらないようにする。
   */
  const loadConfig = async (artifact: Record<string, string> = {}): Promise<typeof nextConfig> => {
    const project = mkdtempSync(join(tmpdir(), 'guide-scope-'));
    workspaces.push(project);
    for (const directory of ['lib', '.next']) mkdirSync(join(project, directory));
    for (const file of ['next.config.ts', 'lib/guide-visibility.ts']) copyFileSync(join(ROOT, file), join(project, file));
    symlinkSync(join(ROOT, 'node_modules'), join(project, 'node_modules'));
    for (const [file, content] of Object.entries(artifact)) writeFileSync(join(project, '.next', file), content);
    const loaded: { default: typeof nextConfig } = await import(join(project, 'next.config.ts'));
    return loaded.default;
  };

  let configWithoutBuild: typeof nextConfig;
  beforeAll(async () => {
    configWithoutBuild = await loadConfig();
  });

  const configFor = (phase: string, requested?: string) => {
    setScope(requested);
    return configWithoutBuild(phase);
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
    [PHASE_PRODUCTION_BUILD, 'all', '.next-all'],
    [PHASE_PRODUCTION_SERVER, 'all', '.next-all'],
    // 開発サーバーは Next.js が .next/dev へ分けるため、範囲によらず既定のまま使う
    [PHASE_DEVELOPMENT_SERVER, undefined, '.next'],
    [PHASE_DEVELOPMENT_SERVER, 'all', '.next'],
  ])('keeps the %s output with GUIDE_SCOPE=%s in %s', (phase, requested, expected) => {
    expect(configFor(phase, requested).distDir).toBe(expected);
  });

  // next build は自分の出力先を消してから書き出すため、入れ子にすると一方のビルドがもう一方の成果物を消す
  it('never nests one build output inside the other', () => {
    const outputs = [undefined, 'all'].map((requested) => configFor(PHASE_PRODUCTION_BUILD, requested).distDir ?? '');
    const nested = outputs.filter((output) => outputs.some((other) => output.startsWith(`${other}/`)));
    expect(nested).toEqual([]);
  });

  // 出力先の名前を変えたときに、成果物が Git・Docker・ESLint の対象へ紛れ込まないようにする
  it.each(['.gitignore', '.dockerignore'])('ignores both build outputs in %s', (file) => {
    const patterns = readFileSync(join(ROOT, file), 'utf8').split('\n').map((line) => line.trim());
    expect(patterns).toEqual(expect.arrayContaining(['.next', '.next-all']));
  });

  // 出力先を分ける前の全画面ビルドが .next に残っていると、範囲の指定だけでは開発環境専用のガイドを除外できない
  describe('artifact served by the public start', () => {
    const MANIFEST = 'app-path-routes-manifest.json';
    const artifactOf = (hrefs: readonly string[]) => ({
      BUILD_ID: 'test-build',
      [MANIFEST]: JSON.stringify(Object.fromEntries(hrefs.map((href) => [href === '/' ? '/page' : `${href}/page`, href]))),
    });
    const publicBuild = artifactOf(selectVisible(NAV_ITEMS, 'public').map((item) => item.href));
    const legacyFullBuild = artifactOf(NAV_ITEMS.map((item) => item.href));

    const start = async (artifact: Record<string, string>, phase: string, requested?: string) => {
      const config = await loadConfig(artifact);
      setScope(requested);
      return () => config(phase);
    };

    it('accepts a build that contains only the published guides', async () => {
      expect(await start(publicBuild, PHASE_PRODUCTION_SERVER)).not.toThrow();
    });

    it.each([undefined, 'public', 'ALL'])('refuses a build with every guide when GUIDE_SCOPE=%s', async (requested) => {
      expect(await start(legacyFullBuild, PHASE_PRODUCTION_SERVER, requested)).toThrow('bun run build');
    });

    it('names every dev-only guide found in the build', async () => {
      expect(await start(legacyFullBuild, PHASE_PRODUCTION_SERVER)).toThrow(DEV_ONLY_HREFS.join('\n  '));
    });

    it('refuses a build that contains a single dev-only guide', async () => {
      expect(await start(artifactOf(['/', '/quality-is-free-guide']), PHASE_PRODUCTION_SERVER)).toThrow('/quality-is-free-guide');
    });

    // 内容を確認できない成果物を、漏れなしと誤って判定しない
    it.each([
      ['is missing', undefined],
      ['is empty', '{}'],
      ['is not valid JSON', '{'],
      ['is not an object', 'null'],
      ['is an array of routes', '["/"]'],
      ['is an array containing null', '[null]'],
      ['has a null route', '{"/page":"/","/quality-is-free-guide/page":null}'],
      ['has a route without a leading slash', '{"/page":"/","/quality-is-free-guide/page":"quality-is-free-guide"}'],
    ])('refuses a build whose route manifest %s', async (_, manifest) => {
      const artifact = { BUILD_ID: 'test-build', ...(manifest !== undefined && { [MANIFEST]: manifest }) };
      expect(await start(artifact, PHASE_PRODUCTION_SERVER)).toThrow(MANIFEST);
    });

    // 再ビルドで直せるよう、古い成果物が残っていてもビルドと開発サーバーは止めない。全画面の起動は .next-all を使う
    it.each([
      [PHASE_PRODUCTION_BUILD, undefined],
      [PHASE_DEVELOPMENT_SERVER, undefined],
      [PHASE_DEVELOPMENT_SERVER, 'public'],
      [PHASE_PRODUCTION_SERVER, 'all'],
    ])('leaves %s with GUIDE_SCOPE=%s unaffected by an old build', async (phase, requested) => {
      expect(await start(legacyFullBuild, phase, requested)).not.toThrow();
    });
  });

  // 別の出力先に残った古い型を検査すると、ページの改名後にビルドが失敗する
  it.each([undefined, 'all'])('type-checks only its own generated types with GUIDE_SCOPE=%s', (requested) => {
    const { distDir, typescript } = configFor(PHASE_PRODUCTION_BUILD, requested);
    const { config, error } = ts.readConfigFile(join(ROOT, typescript?.tsconfigPath ?? ''), ts.sys.readFile);
    expect(error).toBeUndefined();
    // include を省いた設定は継承元の tsconfig.json の値を使う
    const include: string[] = config.include ?? ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile).config.include;
    // 公開用のビルドが .next/dev/types も対象にする点は、出力先の分離とは別の従来からの挙動なので問わない
    const generated = include.filter((glob) => glob.startsWith('.next') && glob !== `${distDir}/dev/types/**/*.ts`);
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
