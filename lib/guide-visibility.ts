/**
 * ガイドの公開範囲を管理する。
 *
 * ここに載せたガイドは開発サーバーだけで表示し、ビルドには含めない。
 * ルート側は `app/<slug>/page.dev.tsx` というファイル名で除外するため（next.config.ts）、
 * 一覧とファイル名を必ず同時に変更する。
 *
 * 公開へ戻す手順: この一覧から 1 行削除し、`page.dev.tsx` を `page.tsx` へ改名して、
 * テストの参照先を合わせる。両者の一致は tests/lib/navigation-e2e-sync.test.ts が検証する。
 */
export const DEV_ONLY_HREFS: readonly string[] = [
  '/istqb-ct-gt-complete-guide',
  '/appium-essentials-guide',
  '/clean-code-cookbook-guide',
  '/the-way-of-the-web-tester-guide',
  '/testing-web-apis-guide',
  '/software-test-design-guide',
  '/secure-by-design-guide',
  '/how-google-tests-software-guide',
  '/leading-quality-guide',
  '/agile-testing-practical-guide',
  '/explore-it-guide',
  '/lessons-learned-in-software-testing-guide',
  '/art-of-software-testing-guide',
  '/test-driven-development-by-example-guide',
  '/unit-testing-principles-practices-patterns-guide',
  '/component-based-testing-qa-guide',
  '/perfect-software-guide',
  '/software-testing-with-generative-ai-guide',
  '/ai-driven-software-testing-guide',
  '/testing-ai-confidence-engineering-guide',
  '/beautiful-testing-guide',
  '/langgraph-qa-agent-guide',
  '/testing-computer-software-guide',
  '/working-effectively-with-legacy-code-guide',
  '/beyond-legacy-code-guide',
  '/automating-data-quality-monitoring-guide',
  '/software-testing-craftsmans-approach-guide',
  '/specification-by-example-guide',
  '/quality-is-free-guide',
];

/**
 * 公開範囲に応じて表示するガイドを選ぶ。
 *
 * @param items - `href` を持つ一覧（ナビゲーション項目など）
 * @param scope - next.config.ts が決めた公開範囲。`public` のときだけ絞り込む
 * @returns 元の順序を保った表示対象
 */
export function selectVisible<T extends { readonly href: string }>(
  items: readonly T[],
  scope: string | undefined,
): readonly T[] {
  if (scope !== 'public') return items;
  return items.filter((item) => !DEV_ONLY_HREFS.includes(item.href));
}
