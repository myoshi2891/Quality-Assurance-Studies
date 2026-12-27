import type { FullConfig } from '@playwright/test';
import { DEV_ONLY_HREFS } from '../lib/guide-visibility';

/**
 * 接続先が全ガイドを配信していることを、テストの開始前に確認する。
 *
 * CI 以外では起動済みのサーバーを再利用し、webServer の GUIDE_SCOPE=all が適用されない。公開用のビルドを
 * 配信するサーバーのまま進むと、開発環境専用のガイドが 404 になり、原因の分からない失敗が並ぶ。
 */
export default async function requireAllGuides(config: FullConfig): Promise<void> {
  const [probe] = DEV_ONLY_HREFS;
  // 開発環境専用のガイドがなければ、公開範囲による違いはない
  if (!probe) return;

  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) throw new Error('playwright.config.ts の use.baseURL が未設定です');

  const url = new URL(probe, baseURL);
  const { status } = await fetch(url);
  if (status !== 200) {
    throw new Error(
      `${url.href} が ${status} を返しました。接続先のサーバーは全ガイドを配信していません。` +
        'サーバーを停止して再実行する（GUIDE_SCOPE=all のビルドが自動で起動します）か、' +
        'bun run dev --hostname 127.0.0.1 で起動し直してください',
    );
  }
}
