---
name: qa-studies-html-to-nextjs-migration
description: >
  Complete workflow for migrating static HTML pages to Next.js App Router page.tsx
  in the QA_Studies project. Covers CSS variable mapping, page-specific CSS extraction,
  globals interference resets, TDD mandatory cycle, and navigation updates.
---

# QA_Studies HTML → Next.js Migration Workflow

(最終更新日: 2026-12-28)

静的 HTML を Next.js App Router ページへ完全に移行するための標準ワークフローです。

## セッション開始時に確認するファイル

1. `docs/MIGRATION_PROGRESS.md`（現在地・残タスク）
2. `.claude/rules/tdd-mandatory-cycle.md`（TDD 必須サイクル & 分割コミット）

## 移行ワークフロー（TDD サイクル準拠）

### Phase 0: 公開範囲とページファイル名の決定

Phase 1 のテストがページファイルを参照するため、最初に次のどちらか 1 つを選びます。両方は作りません。

- 公開するガイド: `app/<page-slug>/page.tsx`
- 開発環境だけで表示するガイド: `app/<page-slug>/page.dev.tsx`（Phase 5 で `DEV_ONLY_HREFS` へ登録）

以降の手順の `page.tsx` は、ここで選んだファイル名に読み替えます。CSS の import などの内容はどちらも同じです。

### Phase 1: 構成要素インベントリ & Red テストスイート（必須 Gate Condition）

移行漏れを未然に防ぐため、元 HTML を精読して構成要素インベントリを作成し、`tests/<page-slug>/page.test.tsx` に網羅的テストスイートを作成して失敗（Red）させます。
以下 7 種の各インベントリ項目（個々の見出し・図・表・コードブロック・コールアウト・参考文献・ナビ要素）ごとに独立したアサーションを 1 つずつ書き、インベントリとアサーションを 1 対 1 で対応させます（複数項目を 1 アサーションにまとめない）。

1. 見出し（H1〜H4、セクション ID）および目次リンク
2. Mermaid 図解（FIG 番号、図種別）
3. テーブル（行・列構成、セル内コード）
4. コードブロック（言語、構文）
5. コールアウト・カード・警告ボックス
6. 参考文献（URL、`target="_blank"`、`rel="noopener noreferrer"`）
7. ナビゲーション（目次開閉、sticky）

### Phase 2: CSS 変数マッピング & テーマ設計

- **独自エディトリアルデザイン**: 温かみのある紙の背景やインク文字を持つ元 HTML は、デザインを忠実に再現します。
- **標準ダークテーマ**: `globals.css` の `@theme` トークン（`--color-bg-*`, `--color-text-*`, `--color-accent-*`）へマッピングします。

### Phase 3: ページ固有 CSS & globals.css 干渉リセット（最重要）

`app/<page-slug>/<page-slug>.css` を作成し、ページ固有クラス（例: `.my-page`）でスコープします。
作成した CSS は同じディレクトリの `app/<page-slug>/page.tsx`（開発環境専用なら `page.dev.tsx`）先頭で `import './<page-slug>.css';` として読み込みます（import しないとスコープ済みスタイルと下記リセットが適用されません）。Phase 4〜6 で作成・検証するページにも同じ import を必ず含め、ルート要素にはページ固有クラスを付けてスコープを維持します。
`globals.css` の汎用セレクタ干渉を必ずリセットします。

- [references/globals-css-reset-template.md](references/globals-css-reset-template.md): サイドバー付き 2 カラムレイアウトや、紙背景・インク文字などの独自テーマを持つページでは、下記の最小リセットに加えてこのテンプレートの干渉一覧とリセットを適用します。
- [references/css-pitfalls.md](references/css-pitfalls.md): ページ固有 CSS を書き終えた時点と、表示崩れ（テーブル文字色の消失・sticky ナビの位置ずれ・余白の二重化など）を調査する時点で、このチェックリストと突き合わせます。

```css
/* ヒーロー高さリセット（100vh 膨張防止） */
.my-page .hero {
    min-height: 0 !important;
    display: block !important;
    overflow: visible !important;
    padding-top: 0 !important; /* globals の .hero { padding-top: 60px } を打ち消す */
}

/* セクション余白・区切り線リセット */
.my-page section {
    padding-top: 0 !important;
}
.my-page section + section {
    border-top: none !important;
}

/* 本文幅リセット（globals の main { max-width: 1100px; margin: 0 auto; padding: 0 1.5rem } を明示的に上書き） */
/* ページクラスを main 自体に付ける場合（<main className="my-page">）も対象にする */
.my-page main,
main.my-page {
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
}

/* テーブル文字色・余白リセット（薄青灰色干渉防止） */
.my-page table {
    width: 100% !important;
    border-collapse: collapse !important;
}
.my-page tbody td,
.my-page td {
    color: var(--text, #1e293b) !important;
    font-size: 0.95rem !important;
}
/* globals の td strong（薄い白水色）で強調文字が消えるのを防ぐ */
.my-page td strong {
    color: var(--text, #0f172a) !important;
}
.my-page thead th {
    color: var(--text, var(--color-text-primary, #0f172a)) !important;
    white-space: normal !important;
}

/* スクロールバーの globals 干渉リセット（黒帯防止） */
.my-page *::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}
.my-page *::-webkit-scrollbar-track {
    background: transparent !important;
}
.my-page *::-webkit-scrollbar-thumb {
    background: var(--border-strong, #cbd5e1) !important;
    border-radius: 3px;
}
.my-page *::-webkit-scrollbar-thumb:hover {
    background: var(--text-faint, #94a3b8) !important;
}
```

### Phase 4: HTML から TSX への変換（Green フェーズ）

1. `<html>`, `<head>`, `<body>`, `<style>`, `<script>` を除去
2. グローバルナビは除去し、ページ固有目次ナビは `NavBar.tsx`（`'use client'`）へ移行。スクロールスパイの `IntersectionObserver` は `useEffect` 内で設定し、クリーンアップで `obs.disconnect()` する
3. 属性変換: `class` → `className`, `for` → `htmlFor`, 自己終了タグ閉じ（`<br />`, `<hr />`）
4. `.code-block` 内の改行: `{"\n"}` は使わず `<div className="code-line">` で各行をラップ
5. Mermaid 図解: `components/Mermaid.tsx` を使用し、`.claude/skills/fix-mermaid/SKILL.md` に従って `MERMAID_CONFIG` を適用

### Phase 5: ナビゲーション & E2E テスト整合性の更新

1. `lib/navigation.ts` の `ALL_NAV_ITEMS` に新規ページを追加（80文字以内の `description` 必須）
2. `tests/lib/navigation.test.ts` と `e2e/pages.ts`（`PAGES` 配列および `EXPECTED_PAGE_COUNT`）を同期
   - 同じ変更で `tests/lib/navigation-e2e-sync.test.ts` の件数も更新する。総ルート数（`expect(EXPECTED_PAGE_COUNT).toBe(N)`）は常に、`PUBLISHED_ROUTE_COUNT` は公開ページ（`page.tsx`）を追加したときに増やす
   - 開発環境だけで表示するページ（`page.dev.tsx`）では `PUBLISHED_ROUTE_COUNT` を変えず、`lib/guide-visibility.ts` の `DEV_ONLY_HREFS` へ登録し、同テストの `DEV_ONLY_HREFS` の件数を増やす
   - 原本比較のブラウザー検証（`e2e/<slug>-layout.e2e.ts`）は専用の `playwright.<slug>.config.ts` を作らず、`playwright.layout.config.ts` の `LAYOUT_SUITES` に 1 件追加し `bun run e2e:layout --project=<slug>` で実行する（`.claude/rules/playwright-config-consolidation.md`）
3. 元 HTML を `archive/html-archive/` へ移動
4. `docs/MIGRATION_PROGRESS.md` の移行テーブル・現在地を更新し、進捗記録としてコミットする（`.claude/rules/migration-progress-sync.md` 参照）

### Phase 6: 検証 & PII 検査（Gate Condition）

> [!IMPORTANT]
> サンドボックス保護のため、AI エージェントは `bun run build` を自律実行してはなりません。

```bash
# 1. テスト実行
bun test tests/<page-slug>/page.test.tsx
bun test tests/lib/navigation.test.ts tests/lib/navigation-e2e-sync.test.ts

# 2. JSX の class 属性漏れ検査（grep の終了コード: 0 = 検出 / 1 = 未検出 / 2 以上 = 読み取り失敗）
# grep を if の条件にし、set -e 下でも未検出（1）で case 判定前にサブシェルが終了しないようにする
# サブシェル内で exit し、対話シェルを終了させずに検査結果を終了コード（1 = 検出 / 2 = 読み取り失敗）で返す
# 呼び出し元でサブシェルの終了コードを捕捉し、失敗時は後続の PII 検査へ進まない
class_rc=0
(
  # page.tsx だけでなく NavBar.tsx 等を含むページ配下の全 TSX を対象にし、= 前後の空白と単・二重引用符の両方を検出する
  # 直前を属性名の構成文字以外に限定し、className や data-class を誤検出しない
  if grep -rnE --include='*.tsx' "(^|[^A-Za-z0-9_-])class[[:space:]]*=[[:space:]]*[\"']" app/<page-slug>; then grep_rc=0; else grep_rc=$?; fi
  case $grep_rc in
    0) echo "❌ class 属性が残っています（className へ変換してください）" >&2; exit 1 ;;
    1) echo "class 属性漏れなし" ;;
    *) echo "❌ app/<page-slug> 配下の TSX を読み取れません" >&2; exit 2 ;;
  esac
) || class_rc=$?
if [ "$class_rc" -ne 0 ]; then
  echo "❌ class 属性検査に合格しなかったため、PII 検査を実行せず中止します" >&2; false
else

  # 3. PII 検査（絶対パス混入の完全防止）: PR ベースからの全差分（コミット済み + staged + unstaged）と未追跡ファイルを走査
  # 未追跡のシンボリックリンクは cat でリンク先を辿らず、readlink でリンク先パス自体を検査する
  # 収集（ベース・差分・未追跡ファイル）と走査を分離し、各コマンドの終了ステータスを個別に確認する。
  # どれか 1 つでも失敗したら、走査対象が欠けたまま「passed」にならないよう検査自体を中止する（fail closed）
  (
    abort() { echo "❌ $1 ため PII 検査を中止します" >&2; exit 2; }
    UNTRACKED=$(mktemp) && SCAN=$(mktemp) || abort "一時ファイルを作成できない"
    trap 'rm -f "$UNTRACKED" "$SCAN"' EXIT
    BASE=$(git merge-base origin/main HEAD 2>/dev/null || git merge-base main HEAD) || abort "merge-base を取得できない"
    # --text でバイナリファイルも内容を差分として出力させる（既定の "Binary files differ" では中身が走査されない）
    DIFF=$(git diff --text --no-color "$BASE") || abort "git diff に失敗した"
    # ベース差分は作業ツリーとの比較のため、作業ツリーで打ち消された staged 変更も別途走査する
    CACHED=$(git diff --cached --text --no-color) || abort "git diff --cached に失敗した"
    # diff ヘッダー（diff --git 〜 最初の @@）だけを除外し、ハンク内の追加行は "++" で始まる内容でも取りこぼさない
    printf '%s\n%s\n' "$DIFF" "$CACHED" | awk '/^diff --/{h=1; next} /^@@/{h=0; next} h{next} /^\+/{print substr($0, 2)}' > "$SCAN" || abort "差分の抽出に失敗した"
    git ls-files --others --exclude-standard -z > "$UNTRACKED" || abort "未追跡ファイルを収集できない"
    while IFS= read -r -d '' f; do
      if [ -L "$f" ]; then readlink -- "$f"; elif [ -f "$f" ]; then cat -- "$f"; fi || abort "$f を読み取れない"
    done < "$UNTRACKED" >> "$SCAN"
    # ホーム以外（作業ルート直下のユーザー名ディレクトリや D ドライブ配下等）の絶対パスも検出するため、
    # 実行ユーザー名をパス区切りで挟んだセグメントも検査する（ユーザー名は ERE 用にエスケープ）
    PII_USER=$(id -un) && [ -n "$PII_USER" ] || abort "実行ユーザー名を取得できない"
    PII_USER_RE=$(printf '%s' "$PII_USER" | sed 's/[][\.*^$+?(){}|]/\\&/g') || abort "ユーザー名をエスケープできない"
    # 実行ユーザー以外のユーザー名を含む非ホーム絶対パスも検出するため、ユーザー名に依存しない規則も併用する:
    # Windows のドライブ絶対パス全般 / macOS の外部ボリューム / WSL のドライブマウント /
    # ユーザー名ディレクトリを置きがちな非ホームのルート（opt・srv・workspace 直下の任意の名前のディレクトリ）
    # 後者はパスの先頭にある場合だけ対象にし、/usr/local 配下の opt 等は誤検出しない（homebrew 等の共有ディレクトリも検出されるため、該当時は目視で判断する）
# ディレクトリ名の直後で終わるパス（例: "/opt/alice"）も検出するため、終端は / に加えて空白・引用符・バッククォート・行末も境界として扱う
    # grep の終了コード: 0 = 検出 / 1 = 未検出 / 2 以上 = 走査自体の失敗
    grep -iE "(/Us[e]rs/|/ho[m]e/|[A-Za-z]:\\\\[Uu][Ss][Ee][Rr][Ss]\\\\|[/\\\\]${PII_USER_RE}([/\\\\]|\$)|(^|[^A-Za-z0-9])[A-Za-z]:\\\\[^\\\\[:space:]]+\\\\|/Volume[s]/[^/[:space:]]+/|/mnt/[a-z]/|(^|[^A-Za-z0-9._~/-])/(op[t]|sr[v]|workspac[e])/[^/[:space:]\"'\`]+([/[:space:]\"'\`]|\$))" "$SCAN"
    case $? in
      0) echo "❌ PII detected" >&2; exit 1 ;;
      1) echo "PII check passed" ;;
      *) abort "grep による走査に失敗した" ;;
    esac
  )
fi
```
