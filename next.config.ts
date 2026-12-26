import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

type GuideScope = "all" | "public";

const PAGE_EXTENSIONS = ["tsx", "ts", "jsx", "js"];

/**
 * ガイドの公開範囲を決める。
 *
 * 開発サーバーは全画面、ビルドは公開対象だけを既定とする。GUIDE_SCOPE で上書きできるが、
 * 想定外の値では公開範囲を広げず、フェーズごとの既定に従う。
 */
function resolveGuideScope(phase: string): GuideScope {
  const requested = process.env.GUIDE_SCOPE;
  if (requested === "all" || requested === "public") return requested;
  return phase === PHASE_DEVELOPMENT_SERVER ? "all" : "public";
}

export default function nextConfig(phase: string): NextConfig {
  const scope = resolveGuideScope(phase);
  // 全画面のビルドを公開用の成果物と分け、後の next start が開発環境専用のガイドを配信しないようにする。
  // build と start の両方がこの設定を読むため、同じ GUIDE_SCOPE なら同じ出力先になる。
  const isFullBuild = scope === "all" && phase !== PHASE_DEVELOPMENT_SERVER;
  return {
    reactStrictMode: true,
    distDir: isFullBuild ? ".next/all" : ".next",
    // 本番ビルドの型検査は tests/ を除いた設定で行う（各 tsconfig のコメント参照）。
    typescript: { tsconfigPath: isFullBuild ? "tsconfig.build.all.json" : "tsconfig.build.json" },
    // page.dev.tsx は範囲が all のときだけルートになる。public では読み込まれず、成果物に残らない。
    pageExtensions: scope === "all" ? ["dev.tsx", ...PAGE_EXTENSIONS] : PAGE_EXTENSIONS,
    // ナビゲーションの絞り込み（lib/navigation.ts）にも同じ範囲を渡し、ルートとの食い違いを防ぐ。
    env: { NEXT_PUBLIC_GUIDE_SCOPE: scope },
    // output: "standalone" は本番ビルド専用。
    // next dev（開発サーバー）と組み合わせると RSC Flight ペイロードに
    // 404 が混入してハイドレーションが失敗するため、開発時は無効化する。
    ...(process.env.NODE_ENV === "production" && { output: "standalone" }),
  };
}
