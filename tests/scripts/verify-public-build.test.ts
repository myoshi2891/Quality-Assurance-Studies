import { afterEach, describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SCRIPT = resolve(import.meta.dir, '../../scripts/verify-public-build.mjs');
const workspaces: string[] = [];

afterEach(() => {
  for (const directory of workspaces.splice(0)) rmSync(directory, { recursive: true, force: true });
});

/** 公開 2 ルート（/ と /open-guide）と開発環境専用 1 ルートを持つ app/ を用意する。 */
function createWorkspace(manifest?: string): { distDir: string; appDir: string } {
  const root = mkdtempSync(join(tmpdir(), 'verify-public-build-'));
  workspaces.push(root);
  const appDir = join(root, 'app');
  const distDir = join(root, 'dist');
  for (const directory of ['open-guide', 'hidden-guide', 'fonts']) mkdirSync(join(appDir, directory), { recursive: true });
  mkdirSync(distDir);
  writeFileSync(join(appDir, 'page.tsx'), '');
  writeFileSync(join(appDir, 'open-guide/page.tsx'), '');
  writeFileSync(join(appDir, 'hidden-guide/page.dev.tsx'), '');
  if (manifest !== undefined) writeFileSync(join(distDir, 'app-path-routes-manifest.json'), manifest);
  return { distDir, appDir };
}

function verify(manifest?: Record<string, string> | string): { status: number | null; output: string } {
  const content = typeof manifest === 'object' ? JSON.stringify(manifest) : manifest;
  const { distDir, appDir } = createWorkspace(content);
  const result = Bun.spawnSync([process.execPath, SCRIPT, distDir, appDir]);
  return { status: result.exitCode, output: `${result.stdout}${result.stderr}` };
}

// Next.js が必ず加える内部ページと metadata ルート。ガイドの公開判定には含めない
const BUILT_IN = { '/_not-found/page': '/_not-found', '/_global-error/page': '/_global-error', '/favicon.ico/route': '/favicon.ico' };
const PUBLISHED = { '/page': '/', '/open-guide/page': '/open-guide' };

describe('verify-public-build.mjs', () => {
  it('passes when the build contains exactly the published pages', () => {
    const { status, output } = verify({ ...BUILT_IN, ...PUBLISHED });
    expect(output).toContain('2 routes');
    expect(status).toBe(0);
  });

  it('fails and names a dev-only page that reached the build', () => {
    const { status, output } = verify({ ...BUILT_IN, ...PUBLISHED, '/hidden-guide/page': '/hidden-guide' });
    expect(output).toContain('/hidden-guide');
    expect(status).toBe(1);
  });

  it('fails and names a published page that is missing from the build', () => {
    const { status, output } = verify({ ...BUILT_IN, '/page': '/' });
    expect(output).toContain('/open-guide');
    expect(status).toBe(1);
  });

  // 検査対象を読めなかった場合に、漏れなしと誤って判定しないこと
  it.each([
    ['is missing', undefined],
    ['is empty', '{}'],
    ['is not valid JSON', '{'],
    ['is not an object', '[]'],
  ])('fails closed when the route manifest %s', (_, manifest) => {
    expect(verify(manifest).status).toBe(1);
  });
});

describe('CI wiring', () => {
  const workflow = readFileSync(resolve(import.meta.dir, '../../.github/workflows/ci.yml'), 'utf8');

  it('verifies the routes right after the build', () => {
    const commands = [...workflow.matchAll(/^\s+run: (.+)$/gm)].map((match) => match[1]);
    expect(commands[commands.indexOf('bun run build') + 1]).toBe('bun scripts/verify-public-build.mjs');
  });

  it('builds with the default public scope', () => {
    expect(workflow).not.toContain('GUIDE_SCOPE');
  });
});
