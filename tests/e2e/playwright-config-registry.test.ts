import { describe, it, expect } from 'bun:test';
import { readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { isAbsolute, join } from 'node:path';
import { Glob } from 'bun';
import type { PlaywrightTestConfig } from '@playwright/test';
import serverConfig from '../../playwright.config';
import layoutConfig from '../../playwright.layout.config';
import { DEV_ONLY_HREFS } from '../../lib/guide-visibility';

/**
 * Playwright 設定は「サーバー必須」と「サーバー不要のレイアウト回帰」の 2 ファイルに限定する。
 * ページ単位の設定ファイル追加を `bun test` で検知し、新しい e2e ファイルが
 * どのプロジェクトからも実行されない（または二重実行される）状態を防ぐ。
 */
const ROOT = join(import.meta.dir, '../..');
const ALLOWED_CONFIGS = ['playwright.config.ts', 'playwright.layout.config.ts'];

type Matcher = string | RegExp | ReadonlyArray<string | RegExp> | undefined;

const toList = (matcher: Matcher): ReadonlyArray<string | RegExp> => {
  if (matcher === undefined) return [];
  if (typeof matcher === 'string' || matcher instanceof RegExp) return [matcher];
  return matcher;
};

// Playwright と同じく絶対パスに対して照合する。文字列は glob として扱い、
// 絶対パスでも `**/` 始まりでもなければ `**/` を前置して任意の深さで一致させる。
const toGlob = (pattern: string): Glob =>
  new Glob(isAbsolute(pattern) || pattern.startsWith('**/') ? pattern : `**/${pattern}`);

const matches = (absolutePath: string, matcher: Matcher): boolean =>
  toList(matcher).some((m) => {
    if (typeof m === 'string') return toGlob(m).match(absolutePath);
    m.lastIndex = 0;
    return m.test(absolutePath);
  });

// プロジェクトの testMatch が未指定ならトップレベルの testMatch を継承する
const projectMatchers = (config: PlaywrightTestConfig, label: string) =>
  (config.projects ?? []).map((project) => ({
    name: `${label}:${project.name ?? ''}`,
    testMatch: (project.testMatch ?? config.testMatch) as Matcher,
  }));

describe('Playwright config registry', () => {
  const configs = readdirSync(ROOT).filter((f) => /^playwright\..*config\.ts$/.test(f)).sort();
  const e2eFiles = readdirSync(join(ROOT, 'e2e')).filter((f) => f.endsWith('.e2e.ts')).sort();
  const projects = [
    ...projectMatchers(serverConfig, 'server'),
    ...projectMatchers(layoutConfig, 'layout'),
  ];

  it('keeps only the server and layout configs at the repository root', () => {
    expect(configs).toEqual(ALLOWED_CONFIGS);
  });

  it('assigns every e2e file to exactly one project', () => {
    const owners = e2eFiles.map((file) => ({
      file,
      projects: projects.filter((p) => matches(join(ROOT, 'e2e', file), p.testMatch)).map((p) => p.name),
    }));
    expect(owners.filter((o) => o.projects.length !== 1)).toEqual([]);
  });

  // 既定のビルドは公開対象だけを含むため、全ページを検証する E2E では範囲を明示する
  it('builds every guide for the server-backed tests', () => {
    const server = serverConfig.webServer;
    if (!server || Array.isArray(server)) throw new Error('webServer は 1 件で定義する');
    expect(server.env?.GUIDE_SCOPE).toBe('all');
  });

  // CI 以外では起動済みのサーバーを再利用し、上の GUIDE_SCOPE が適用されないため、開始前に公開範囲を確かめる
  describe('scope check for a reused server', () => {
    // status は開発環境専用のガイドへの応答、scope はテスト側の公開範囲（lib/navigation.ts の件数を決める）
    const runGlobalSetup = async (status: number, scope?: 'public'): Promise<void> => {
      if (typeof serverConfig.globalSetup !== 'string') throw new Error('globalSetup は 1 件のパスで定義する');
      const loaded: { default: (config: unknown) => Promise<void> } = await import(join(ROOT, serverConfig.globalSetup));
      // happy-dom は Response と fetch を置き換えるため、node:http と Bun.fetch で実際に通信する
      const server = createServer((request, response) => {
        response.writeHead(DEV_ONLY_HREFS.includes(request.url ?? '') ? status : 200).end();
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const address = server.address();
      if (address === null || typeof address === 'string') throw new Error('スタブのポートを取得できません');
      const original = globalThis.fetch;
      const originalScope = process.env.NEXT_PUBLIC_GUIDE_SCOPE;
      globalThis.fetch = Bun.fetch;
      if (scope === undefined) delete process.env.NEXT_PUBLIC_GUIDE_SCOPE;
      else process.env.NEXT_PUBLIC_GUIDE_SCOPE = scope;
      try {
        await loaded.default({ projects: [{ use: { baseURL: `http://127.0.0.1:${address.port}` } }] });
      } finally {
        globalThis.fetch = original;
        if (originalScope === undefined) delete process.env.NEXT_PUBLIC_GUIDE_SCOPE;
        else process.env.NEXT_PUBLIC_GUIDE_SCOPE = originalScope;
        server.closeAllConnections();
        server.close();
      }
    };

    it('accepts a server that serves the dev-only guides', async () => {
      await runGlobalSetup(200);
    });

    it('rejects a public-scope server and explains how to start the right one', async () => {
      const failure = await runGlobalSetup(404).then(() => '', String);
      expect(failure).toContain('GUIDE_SCOPE=all');
      expect(failure).toContain('404');
    });

    // library は件数を公開範囲から求めるため、テスト側も public なら公開用の成果物をそのまま検証できる
    it('accepts a public-scope server when the tests also use the public scope', async () => {
      await runGlobalSetup(404, 'public');
    });

    it('rejects an all-guide server when the tests use the public scope', async () => {
      const failure = await runGlobalSetup(200, 'public').then(() => '', String);
      expect(failure).toContain('NEXT_PUBLIC_GUIDE_SCOPE=public');
      expect(failure).toContain('200');
    });
  });

  it('starts no web server for layout regression tests', () => {
    expect(layoutConfig.webServer).toBeUndefined();
  });

  it('runs every layout project in a single worker', () => {
    expect(layoutConfig.workers).toBe(1);
  });
});
