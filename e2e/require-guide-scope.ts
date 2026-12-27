import type { FullConfig } from '@playwright/test';
import { DEV_ONLY_HREFS } from '../lib/guide-visibility';

/**
 * 接続先の公開範囲がテスト側と一致していることを、テストの開始前に確認する。
 *
 * CI 以外では起動済みのサーバーを再利用し、webServer の GUIDE_SCOPE=all が適用されない。範囲が食い違うまま
 * 進むと、開発環境専用のガイドの 404 や件数の差で、原因の分からない失敗が並ぶ。
 * テスト側の範囲は、期待件数を決める lib/navigation.ts と同じ NEXT_PUBLIC_GUIDE_SCOPE で判定する。
 */
export default async function requireGuideScope(config: FullConfig): Promise<void> {
  const [probe] = DEV_ONLY_HREFS;
  // 開発環境専用のガイドがなければ、公開範囲による違いはない
  if (!probe) return;

  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) throw new Error('playwright.config.ts の use.baseURL が未設定です');

  const url = new URL(probe, baseURL);
  const { status } = await fetch(url);
  const isPublic = process.env.NEXT_PUBLIC_GUIDE_SCOPE === 'public';
  if (status === (isPublic ? 404 : 200)) return;

  throw new Error(
    `${url.href} が ${status} を返しました。` +
      (isPublic
        ? 'NEXT_PUBLIC_GUIDE_SCOPE=public のテストには、公開範囲のサーバーが必要です。' +
          '自動で起動するサーバーは全ガイドを配信するため、先に bun run build && bun run start で起動してください'
        : '接続先のサーバーは全ガイドを配信していません。' +
          'サーバーを停止して再実行する（GUIDE_SCOPE=all のビルドが自動で起動します）か、' +
          'bun run dev --hostname 127.0.0.1 で起動し直してください。' +
          '公開範囲のまま library を検証する場合は、NEXT_PUBLIC_GUIDE_SCOPE=public を付けて実行してください'),
  );
}
