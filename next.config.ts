import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from "next/constants";
import { DEV_ONLY_HREFS } from "./lib/guide-visibility";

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

/** next build が書き出すルート一覧（ページのファイル → "/" で始まるルート）として、全項目が読めるかを判定する。 */
function isRouteManifest(value: unknown): value is Record<string, string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const routes: unknown[] = Object.values(value);
  return routes.length > 0 && routes.every((route) => typeof route === "string" && route.startsWith("/"));
}

/**
 * 公開用に起動する成果物へ、開発環境専用のガイドが含まれていないことを確認する。
 *
 * 出力先は範囲を示すだけで、中身は保証しない。出力先を分ける前の全画面ビルドなどが残っていれば起動を止める。
 * 成果物がない場合の案内は Next.js に任せ、あるのに内容を確認できない場合は公開できないものとして扱う。
 */
function assertPublicArtifact(distDir: string): void {
  // カレントディレクトリではなく、Next.js が配信するプロジェクト（設定ファイルの場所）の成果物を見る
  const artifact = join(__dirname, distDir);
  if (!existsSync(join(artifact, "BUILD_ID"))) return;

  const advice = "bun run build で再ビルドしてから起動してください";
  const unreadable = `${distDir}/app-path-routes-manifest.json から公開範囲を確認できません。${advice}`;
  let manifest: unknown;
  try {
    manifest = JSON.parse(readFileSync(join(artifact, "app-path-routes-manifest.json"), "utf8"));
  } catch (cause) {
    throw new Error(unreadable, { cause });
  }
  if (!isRouteManifest(manifest)) throw new Error(unreadable);

  const routes = Object.values(manifest);
  const withheld = DEV_ONLY_HREFS.filter((href) => routes.includes(href));
  if (withheld.length > 0) {
    throw new Error(`${distDir} に開発環境専用のガイドが含まれています。${advice}\n  ${withheld.join("\n  ")}`);
  }
}

export default function nextConfig(phase: string): NextConfig {
  const scope = resolveGuideScope(phase);
  // 全画面のビルドを公開用の成果物と分け、後の next start が開発環境専用のガイドを配信しないようにする。
  // build と start の両方がこの設定を読むため、同じ GUIDE_SCOPE なら同じ出力先になる。
  const isFullBuild = scope === "all" && phase !== PHASE_DEVELOPMENT_SERVER;
  // next build は自分の出力先を消してから書き出すため、.next の中には置かず、互いの成果物を消さないようにする。
  const distDir = isFullBuild ? ".next-all" : ".next";
  // ビルドでは検査しない。古い成果物が残っていても、再ビルドで置き換えられるようにする。
  if (scope === "public" && phase === PHASE_PRODUCTION_SERVER) assertPublicArtifact(distDir);
  return {
    reactStrictMode: true,
    distDir,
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
