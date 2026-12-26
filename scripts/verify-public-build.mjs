// ビルド成果物のページ一覧が、公開対象（app/ 以下の page.tsx）と完全に一致することを検査する。
// 開発環境専用の page.dev.tsx が成果物へ入った場合と、公開ページが欠けた場合の両方で失敗させる。
//
// 使い方: bun scripts/verify-public-build.mjs [distDir] [appDir]
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';

const [distDir = '.next', appDir = 'app'] = process.argv.slice(2);

function fail(message) {
  console.error(`公開ルートの検査に失敗: ${message}`);
  process.exit(1);
}

/** next build が書き出すマニフェストからページのルートを読む（/_not-found と metadata ルートは除く）。 */
function builtRoutes() {
  const path = join(distDir, 'app-path-routes-manifest.json');
  if (!existsSync(path)) fail(`${path} がありません。先に next build を実行してください`);
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`${path} を JSON として読めません（${error instanceof Error ? error.message : error}）`);
  }
  if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) fail(`${path} の形式が想定と異なります`);
  return Object.entries(manifest)
    .filter(([key, route]) => key.endsWith('/page') && !String(route).startsWith('/_'))
    .map(([, route]) => String(route));
}

/** app/ から公開対象のルートを求める。 */
function publishedRoutes() {
  return readdirSync(appDir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file === 'page.tsx' || file.endsWith(`${sep}page.tsx`))
    .map((file) => (file === 'page.tsx' ? '/' : `/${dirname(file).split(sep).join('/')}`));
}

const built = new Set(builtRoutes());
const published = new Set(publishedRoutes());
const unexpected = [...built].filter((route) => !published.has(route)).sort();
const missing = [...published].filter((route) => !built.has(route)).sort();

if (published.size === 0) fail(`${appDir} に page.tsx がありません`);
if (unexpected.length > 0) fail(`公開対象ではないページが含まれています\n  ${unexpected.join('\n  ')}`);
if (missing.length > 0) fail(`公開対象のページが含まれていません\n  ${missing.join('\n  ')}`);

console.log(`公開ルートの検査に成功: ${built.size} routes`);
