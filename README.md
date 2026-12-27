# ソフトウェアテスト実施概要

最終更新日: 2026-12-28

本プロジェクトにおいて、システムの品質（正しく動くか・快適に使えるか）を担保するために実施するテスト項目の概要と目的を以下に定義します。

## 2026-11-15: ISO/IEC/IEEE 29119-2:2021 テストプロセスガイドの移行

* `/iso-29119-2-test-processes-guide`へ14カテゴリーを個別コミットして移行。134ルート・ISO29件へ同期。
* 73見出し・55目次・27表・17図・10チェック・全57 CSSルールを原本と照合。対象405件、原本CSS・SVGのブラウザー比較49件、型検査・lintで検証。
* 元HTML・Markdownは同一内容でアーカイブ。ビルド未実施、目視確認はユーザー担当。

## 2026-11-14: ISO/IEC 42005:2025 初学者ガイドの移行

* `/iso-iec-42005-2025-beginner-guide`をISOカテゴリーへ登録。133ルート（ホーム＋132ガイド）、ISOは28件へ同期。
* 導入＋第0〜15章の17カテゴリーを順番に実装し、各カテゴリーの原本比較テスト成功後に個別コミット。79見出し、67階層目次、47表の全セル、12図、15注記、13用語欄、14外部リンク、13チェック項目、全72 CSSルールを固定インベントリと照合。通常のコードブロックと開閉回答は原本どおり0件。
* `app/iso-iec-42005-2025-beginner-guide/`に`page.tsx`・`guide.css`・`Section00.tsx`〜`Section16.tsx`・`NavBar.tsx`・`toc.ts`・`Checklist.tsx`・`Diagram.tsx`・`diagrams.ts`・`diagram-layouts.ts`・`restoreDiagramLayout.ts`を配置。290px固定目次、900px/600px境界、ダーク配色、ヒーロー装飾、表・注記・用語欄・チェックの配色と余白を保持。モバイル目次のキーボード循環・背景inert・共有スクロールロック、動的免責高さを反映。
* 図はHTML内SVGのノード・分岐・接続を優先し、Markdownと異なる第5章の分岐も原本HTMLへ一致。Mermaidの再計測による配置・折り返しの変化はページ側の座標復元で補正し、共有コンポーネントは変更しない。描画失敗時は可視の説明を表示。チェックは既存の`iso42005-cl-1`で保存・復元・リセットし、不正な保存値や保存拒否にも対応。
* 原本は`archive/html-archive/iso/Iso-iec-42005-2025-beginner-guide.html`と`archive/md-archive/iso/Iso-iec-42005-2025-beginner-guide.md`へ同一内容で移動。SHA-256、Git追跡、rename 100%、棚卸し再現性を検証。
* npm経由で対象446件（page:406、interactions:36、integration:4）、共有Mermaid契約265件、原本ブラウザー比較39件が成功。ブラウザー比較は5幅×CSS読込2順序、12実SVG×2幅、5幅×免責高さ3条件を含む。図の横スクロール両端は実スクロール領域で再検証済み。全体15,134件（249ファイル）、全体ESLint、対象ソース・テスト・E2E型検査、Markdown lintが成功。全体型検査には対象外テストの既存診断が残る。ビルド未実施、目視確認はユーザー担当。

## 2026-11-13: FDIS 33063 の ELK 循環参照エラー修正

* ELK 0.2.0 の D3 selection が React 管理下の `<html>` を保持し、内部の JSON 化で Fiber の循環参照をたどる不具合を再現。不要なデバッグ用 JSON 化を除き、グループ複製では DOM を除外。
* `patches/@mermaid-js%2Flayout-elk@0.2.0.patch` を `package.json` と `bun.lock` の `patchedDependencies` に登録。通常の `bun install` で修正を再適用する。対象はページが使用する core エントリーで、独立した CDN 用 ESM/min ビルドは対象外。
* 既存ブラウザー比較はページと同じ core エントリーをバンドルし、React Fiber 相当の循環参照を持つ DOM で全9図を2幅で検証する。修正前は階層図で同じ TypeError を再現。共有 Mermaid コンポーネントと図の定義は変更なし。 Bunで全体14,676件（246ファイル、失敗0）、関連ユニット547件、ブラウザー比較33件、全体lint、変更文書のMarkdown lint、frozen-lockfileでのBunインストール確認は成功。

## 2026-11-13: ISO/IEC FDIS 33063 初学者ガイドの移行

* `/iso-33063-fdis-guide`をISOカテゴリーへ登録し、132ルート（ホーム＋131ガイド）へ同期。
* 導入と第1〜14章の全15カテゴリーを順番に実装・照合し、個別コミット。51見出し、14目次リンク、24表の全セル、9図、16コールアウト、22外部リンク、5ネイティブ回答、3メタ情報、全50 CSSルールを固定インベントリと一対一照合。通常のコードブロックは原本どおり0件。
* `app/iso-33063-fdis-guide/`に`page.tsx`、`guide.css`、`Section00.tsx`〜`Section14.tsx`、`NavBar.tsx`、`toc.ts`、`Diagram.tsx`、`diagrams.ts`、`elk-layout.d.ts`を配置。280px固定目次、900px境界、ダーク配色、装飾、表の中央揃え、回答欄を保持し、ヘッダー・動的免責高さを回避。目次の開閉・キーボード操作・現在位置追従を検証。
* 原本SVGとMarkdownを照合して、グループ枠・色分け・点線・分岐・シーケンス図を復元。neo描画、120px固定ラベル、40pxのノード・ランク間隔、書体・配色・改行を保持。現行Mermaidによるグループ内の経路長再計算は、線種・矢印端余白・接続方向と区別して検証。循環フィードバックを含む複合階層図だけ公式ELK拡張を使い、他の図の方向も保持。`@mermaid-js/layout-elk@0.2.0`を固定し、`bun.lock`を同期。共有Mermaidは変更せず、拡張をページ側で遅延ロードする。参加者名を使う代替説明と可視エラーフォールバックを付与。
* 原本は`archive/html-archive/iso/Iso-33063-fdis-guide.html`、`archive/md-archive/iso/Iso-33063-fdis-guide.md`へ同一内容で移動。SHA-256・Git追跡・rename 100%と、アーカイブからの棚卸し再現性を検証。
* npm経由で対象274件（page:255、interactions:14、integration:5）、共有Mermaid契約263件、ブラウザー自動比較33件、対象型検査、lint、Markdown lintを検証。全体14,676件（246ファイル）。ブラウザー比較は5幅×CSS読込2順序、9図×2幅、5幅でのヘッダーオフセット・回答のキーボード操作を含む。ビルド未実施、目視確認はユーザー担当。

## 2026-11-13: ISO/IEC 2382-15:1999 初学者ガイドの移行

* `/iso-iec-2382-15-guide`をISOカテゴリーへ登録し、131ルート（ホーム＋130ガイド）へ同期。
* 導入と第1〜9章の全10カテゴリーを順に実装・テストし、カテゴリーごとに個別コミット。49見出し、43階層目次リンク、18表の全セル、14図、9コード例、13コールアウト、15用語欄、26外部リンク、5チェック、5ネイティブ回答、3メタ情報、全87 CSSルールを固定インベントリと一対一照合。
* `app/iso-iec-2382-15-guide/`に`page.tsx`、`guide.css`、`Section00.tsx`〜`Section09.tsx`、`NavBar.tsx`、`toc.ts`、`Diagram.tsx`、`diagrams.ts`、`Checklist.tsx`を配置。288px固定目次、960px境界、ダーク配色、装飾、コード強調、チェック進捗、目次内の現在項目追従を保持。ヘッダー・動的免責高さと重ならない位置へ調整。
* 図はHTML内SVGからノードと全接続を抽出し、原本の書体・配色・図形・矢印方向を維持。共有Mermaidは変更せず、代替説明と可視エラーフォールバックを付与。
* 原本は`archive/html-archive/iso/Iso-iec-2382-15-guide.html`、`archive/md-archive/iso/Iso-iec-2382-15-guide.md`へ同一内容で移動。SHA-256、Git追跡、rename 100%、アーカイブからの棚卸し再現性を検証。
* npm経由で対象349件（page:321、interactions:24、integration:4）、共有Mermaid契約261件、ブラウザー自動比較44件、対象型検査、lint、Markdown lintを検証。全体14,400件（243ファイル）。ブラウザー比較は5幅×CSS読込2順序、14図×2幅、5幅でのヘッダーオフセット・回答のキーボード操作、全9コード例の原本強調トークン・配色・空白比較を含む。ビルド未実施、目視確認はユーザー担当。

## 2026-11-12: ISO/IEC 29110-5-1-2:2025 Basicプロファイルガイドの移行

* `/iso-iec-29110-5-1-2-2025-beginner-guide`をISOカテゴリーに登録。130ルート（ホーム＋129ガイド）へ同期。
* 導入＋17章の全18カテゴリーを順番に実装・原本照合し、個別コミット。47見出し、46階層目次リンク、28表の全セル、13図、17注記、14用語、8チェック項目、10個のネイティブ回答、16外部リンク、142 CSSルールを固定インベントリと一対一照合。通常のコードブロックは0件。
* `app/iso-iec-29110-5-1-2-2025-beginner-guide/`に`page.tsx`・`guide.css`・`Section00.tsx`〜`Section17.tsx`・`NavBar.tsx`・`toc.ts`・`Diagram.tsx`・`diagrams.ts`・`Glossary.tsx`・`Checklist.tsx`を配置。300px固定目次、980px/640px境界、ダーク配色、ヒーロー装飾、用語検索、FAQ一括開閉、チェック進捗を保持。ヘッダーと動的免責高さに追従。
* 図はMarkdownと異なる文言・ノード・接続・方向もHTML内SVGを優先。共有Mermaidは変更せず、書体・線色・ラベル色の設定をページ側に保存。全接続・分岐・点線を伝える代替説明と描画失敗時の可視フォールバックを付与。
* 原本HTML・Markdownは`archive/html-archive/iso/Iso-iec-29110-5-1-2-2025-beginner-guide.html`・`archive/md-archive/iso/Iso-iec-29110-5-1-2-2025-beginner-guide.md`へ同一内容で移動。SHA-256一致・Git追跡・rename 100%を確認。
* npm経由で対象451件（page:419件、interactions:29件、integration:3件）・共有Mermaid契約259件・ブラウザー比較41件・対象型検査・lint・Markdown lintが成功。全体14,049件（240ファイル）がすべて成功。全体型検査には従来の対象外テストエラーが残るが、対象ソース・テスト・E2Eの型検査は成功。ビルド未実施、目視確認はユーザー担当（`http://localhost:3000/iso-iec-29110-5-1-2-2025-beginner-guide`）。

## 2026-11-12: ISO/IEC 42001:2023 初学者ガイドの移行

* `/iso-iec-42001-2023-beginner-guide`をISOカテゴリーに登録。129ルート（ホーム＋128ガイド）に同期。
* 導入＋20章を原本照合後にカテゴリー単位で個別コミット。121見出し、目次20リンク、45表の全セル、9図、25注記、19用語欄、外部23リンク、6グループ22チェック項目と全76 CSSルールを固定インベントリと一対一照合。コードブロックは原本どおり0件。
* `app/iso-iec-42001-2023-beginner-guide/`に`page.tsx`・`guide.css`・`Section00.tsx`〜`Section20.tsx`・`NavBar.tsx`・`toc.ts`・`Diagram.tsx`・`diagrams.ts`を配置。290px目次、900px境界、青い配色、装飾、チェック状態・全体進捗・保存復元・リセットを維持。固定ヘッダーと動的免責高さに追従。
* HTML内SVGを基準に9図のラベル・接続・形・配色・方向・書体を検証。Markdownと異なる導入ロードマップの認証申込ラベルはHTMLを優先。共有Mermaidコンポーネントは変更せずページ側で設定。
* 原本HTML・Markdownを`archive/html-archive/iso/Iso-iec-42001-2023-beginner-guide.html`・`archive/md-archive/iso/Iso-iec-42001-2023-beginner-guide.md`へ移動。SHA-256一致・Git追跡・rename 100%を確認。
* npm経由で検証。ビルド未実施、目視確認はユーザー担当（`http://localhost:3000/iso-iec-42001-2023-beginner-guide`）。対象415件（page:410件、interactions:2件、integration:3件）、共有Mermaid契約255件、ブラウザー比較33件、対象型検査・lint・Markdown lint成功。全体13594件（237ファイル）すべて成功。全体型検査には既存の対象外テストエラーあり。ビルド未実施、目視確認はユーザー担当。

## 2026-11-11: ISO/IEC AWI TS 42119-7 レッドチーミングガイドの移行

* `/iso-iec-awi-ts-42119-7-guide`をISOカテゴリーへ追加し、ナビ・E2E一覧を128ルート（ホーム＋127ガイド）へ同期。
* 導入と第0〜17章の全19カテゴリーを順に移行し、それぞれ原本照合後に個別コミット。79見出し、階層目次78リンク、33表の全セル、8図、26コールアウト、14用語欄、8凡例、外部16リンク、チェック16項目（8・4・4）、全82 CSSルールを固定インベントリと一対一照合。通常のコードブロックは原本どおり0件。
* `app/iso-iec-awi-ts-42119-7-guide/`へ`page.tsx`・`guide.css`・`Section00.tsx`〜`Section18.tsx`・`NavBar.tsx`・`toc.ts`・`Checklist.tsx`・`Diagram.tsx`・`diagrams.ts`を配置。青いダーク配色、290px目次、960px境界、ヒーロー装飾、表、注記、凡例、チェック進捗を保持。共通・残留CSSの文字サイズ・色・表・装飾干渉を補正。
* MermaidはHTML内SVGを基準にラベル・接続・配色・グラデーションを保存。Markdownと異なる図1・図5・図6のTB方向、図3のLR方向を保持。共有レンダラーとその初期設定・SVG補正を含めて検証し、全図へ代替説明・描画失敗時の可視説明を付与。
* 目次の開閉・修飾キー・Escape・フォーカス復帰・本文の`inert`・78見出し追従・Observer解除、全チェックの選択/解除・独立進捗・フォーカス、SWC開発/本番DOM・全文・SSR hydration、33表のキーボード操作と名前を検証。
* 原本は`archive/html-archive/iso/Iso-iec-awi-ts-42119-7-guide.html`・`archive/md-archive/iso/Iso-iec-awi-ts-42119-7-guide.md`へ移動。SHA-256一致、Git追跡、rename 100%を確認。
* 対象426件（page:407件、interactions:16件、integration:3件）、共有Mermaid契約253件、ブラウザー比較31件（5幅×CSS前後2順序、8実SVG×2幅、5幅×免責高さ3条件）、全体13178件（234ファイル）、対象型検査・lint・Markdown lintが成功。全体型検査には既存の対象外エラーが残る。npm経由、本番ビルド未実施・目視確認はユーザー担当（`http://localhost:3000/iso-iec-awi-ts-42119-7-guide`）。

## 2026-11-10: ISO/IEC TR 29119-13:2022 生体認証テストガイド

`/iso-iec-tr-29119-13-guide`を追加。20カテゴリーを個別に移行・検証・コミットし、57見出し、26表、17図、注記13件、目次19リンク、チェック10項目、全67 CSSルールを原本と照合済みです。対象383件・ブラウザー比較49件・対象型検査・lintが成功。HTML・Markdownは同一内容でアーカイブ済み。ビルド未実施、目視確認はユーザー担当です。

* `npm test -- tests/iso-iec-tr-29119-13-guide` — 原本DOM・CSS・図・目次・チェックリスト・ハイドレーション・登録・アーカイブの照合。
* `npm run e2e:layout -- --project=iso-29119-13` — ビルド・サーバー不要。5幅×CSS読込2順序、17図×2幅の実SVG、5幅の固定ヘッダー・免責表示の余白を比較。

## 2026-11-09: ISO/IEC 27031:2025ガイド

`/iso-27031-2025-guide`を追加し、125ルートへ同期しました。全21カテゴリーを個別に移行・コミットし、見出し37件・階層目次33リンク・26表・14図・チェックリスト9項目・全76 CSSルールを原本と照合。対象299件、原本CSS・実SVG・見出し位置とサイドバー余白のChrome比較40件、型検査・lintが成功しています。元HTML・Markdownはハッシュを保持してアーカイブ済みです。ビルド未実施、目視確認はユーザー担当です。

* `npm exec -- bun test tests/iso-27031-2025-guide` — 原本DOM・CSS・図・目次・チェックリスト進捗・ハイドレーション・アーカイブの照合。
* `npm run e2e:layout -- --project=iso-27031-2025` — ビルド・サーバー不要の原本CSS・実SVG・見出し位置・サイドバー余白の比較。

## 2026-11-07: ISO/IEC 19770-1:2017ガイド

`/iso-19770-1-guide`を追加し、124ルートへ同期しました。14カテゴリーを個別に移行・コミットし、見出し31件・階層目次30リンク・16表・10図・注記7件・外部リンク18件・回答6件・全66 CSSルールを原本と照合。対象261件、原本CSS・実SVG・回答開閉・見出し位置のChrome比較34件、型検査・lintが成功しています。元HTML・Markdownはハッシュを保持してアーカイブ済みです。ビルド未実施、目視確認はユーザー担当です。

* `npm exec -- bun test tests/iso-19770-1-guide` — 原本DOM・CSS・図・目次・ハイドレーション・アーカイブの照合。
* `npm run e2e:layout -- --project=iso-19770-1` — ビルド・サーバー不要の原本CSS・実SVG・回答開閉・見出し位置の比較。

## 移行検証（2026-11-03）

`/iso-iec-ieee-29119-3-2021-guide`を追加し、120ルートへ同期しました。57見出し・目次16リンク・39表・12図・注記10件・理解度8問・全47 CSSルールを原本と照合。17カテゴリーを個別にテスト・コミットし、元HTML・MDを同一内容でアーカイブ済み。npm経由で対象257件・関連550件・既存一覧同期724件・全体9899件（208ファイル）・Chrome37件・lint・対象ソース/E2E型検査が成功。図は共有レンダラーの実際の後処理も含めて原本の寸法・配色と比較しています。ビルド未実施、目視確認はユーザー担当です。

* `npm exec -- bun test tests/iso-iec-ieee-29119-3-2021-guide` — 原本DOM・CSS・図・目次・SSR復元・SVG寸法復元・アーカイブの検証。
* `npm run e2e:layout -- --project=iso-29119-3` — ビルド・サーバー不要の原本CSS・実SVG・クイズ開閉・見出し位置の比較。付属Chromium未導入時は`PLAYWRIGHT_CHROMIUM_EXECUTABLE`で利用可能なChromeを指定。

`/iso-iec-ts-30149-2024-guide`を追加し、119ルートへ同期しました。34見出し・階層目次33リンク・23表・11図・注記9件・理解度5問・自己点検7項目・全79 CSSルールを原本と照合。17カテゴリーを個別にテスト・コミットし、元HTML・MDを同一内容でアーカイブ済み。npm経由で対象275件（移行完了時点。レビュー修正後の現時点件数は`docs/MIGRATION_PROGRESS.md`の「現在地」を参照）・関連563件・既存一覧同期723件・全体9637件（204ファイル）・Chrome35件・lint・対象ソース/E2E型検査が成功。ビルド未実施、目視確認はユーザー担当です。

* `npm exec -- bun test tests/iso-iec-ts-30149-2024-guide` — 原本DOM・CSS・図・目次・進捗・SSR復元・アーカイブの検証。
* `npm run e2e:layout -- --project=iso-30149` — ビルド・サーバー不要の原本CSS・実SVG・クイズ開閉・見出し位置の比較。付属Chromium未導入時は`PLAYWRIGHT_CHROMIUM_EXECUTABLE`で利用可能なChromeを指定。

## 直近の移行検証（2026-11-02）

`/iso-iec-tr-29138-2-2009-guide`を追加し、118ルートへ同期しました。43見出し・階層目次42リンク・19表・5図・YAML1件・注記13件・全59 CSSルールを原本と照合。本文15カテゴリーを個別にテスト・コミットし、元HTML・MDを同一内容でアーカイブ済み。npm経由で対象263件・関連546件・全体9314件（200ファイル）・Chrome20件・lint・対象TypeScript検査が成功。ビルド未実施、目視確認はユーザー担当です。

* `npm test -- tests/iso-iec-tr-29138-2-2009-guide` — 全文DOM・CSS・図・目次操作・アーカイブの検証。
* `npm run e2e:layout -- --project=iso-29138-2` — ビルド・サーバー不要の原本CSS・実SVG・YAML比較。付属Chromium未導入時は`PLAYWRIGHT_CHROMIUM_EXECUTABLE`で利用可能なChromeを指定。

`/iso-iec-30141-2024-guide`を追加し、117ルートへ同期しました。45見出し・目次44リンク・21表・11図・9注記・理解度8問・全68 CSSルールを原本と照合し、HTML・MDは同一内容でアーカイブ済み。npm経由で対象305件・関連579件・全体9065件（198ファイル）・Chromium32件・lint・対象型検査が成功。ビルド未実施、目視確認はユーザー担当です。

* `npm exec -- bun test tests/iso-iec-30141-2024-guide` — 原本内容・CSS・目次操作・アーカイブの検証。
* `npm run e2e:layout -- --project=iso-30141` — ビルド・サーバー不要の原本CSS・実SVG・回答開閉比較。

## 直近の移行検証（2026-10-31）

`/iso-14496-22-2026-beginner-guide`へISO/IEC 14496-22:2026（Open Font Format 第5版）初学者向け解説ガイドを移行しました。全16見出し・42サブ見出し・目次16リンク・23表・11図・15コールアウト・18注記・15用語集・Pythonコード例を照合し、HTML・MDをISOアーカイブへ同名で移動。npm経由で全11テストファイル・22テスト（443 expect calls）・ナビゲーション73テスト・Mermaid契約テストが成功しました。ビルド未実施、目視確認はユーザー担当です。

## 直近の移行検証（2026-10-30）

`/iso-iec-5338-guide`へAIライフサイクルガイドを移行しました。46見出し・14目次リンク・23表・10図・8注記・67 CSSルールを照合し、HTML・MDをISOアーカイブへ同一内容で移動。npm経由で対象237件・関連503件・全体8725件（169ファイル）・Chromium28件・lint・対象型検査が成功しました。全体型検査には既存エラーがあります。ビルド未実施、目視確認はユーザー担当です。

`/iso-27799-2025-guide`へ医療情報セキュリティガイドを移行しました。46見出し・19目次リンク・31表・11図・チェック10項目・89 CSSルールを照合し、HTML・MDをISOアーカイブへ同一内容で移動。npm経由で対象321件・関連581件・全体8263件（165ファイル）・Chromium80件・lint・対象型検査が成功しました。ビルド未実施、目視確認はユーザー担当です。

`/iso-23009-1-2026-guide`へMPEG-DASH第6版ガイドを移行しました。41見出し・40目次リンク・24表・6図・XML2例・71 CSSルールを照合し、HTML・MDをISOアーカイブへ同一内容で移動。npm経由で対象269件・関連525件・全体7938件（158ファイル）・Chromium36件・lint・対象型検査が成功しました。ビルド未実施、目視確認はユーザー担当です。

`/iso-19770-5-guide`へIT資産管理の概要と用語ガイドを移行しました。原本の30見出し・29目次リンク・19表・9図・チェック8項目・86 CSSルールを照合し、原本HTML・MDをISOアーカイブへ移動しました。npm経由で対象282件・全体7662件（153ファイル）・Chromium46件・lint・対象型検査が成功。ビルドは未実施、目視確認はユーザー担当です。

`/specification-by-example-guide`を追加。対象446件・関連692件・全体7067件（142ファイル）が成功。原本の11セクション・31見出し・CSS87ルール・6図・7表・Gherkin1例・保存チェック8項目を照合し、HTML・Markdownを同名でアーカイブしました。Chromium22件で原本スタイル・SVG・コード・チェック表示を比較。lintと対象型検査も成功しています。全体型検査の既存エラーは従来どおり対象外です。サンドボックスではユーザー指定によりnpmを使用し、本番ビルドは行っていません。目視確認はユーザー担当です。

* `npm exec -- bun test` — ユニットテスト。
* `npm exec -- playwright test --config=playwright.layout.config.ts --project=iso-27799-2025` — ISO 27799のCSS比較12件、実SVG検証66件、チェック完了・リセット表示2件（ビルド・サーバー不要）。
* `npm exec -- playwright test --config=playwright.layout.config.ts --project=iso-23009-1-2026` — DASHのCSS比較8件、実SVG検証24件、XML表示4件（ビルド・サーバー不要）。
* `npm run lint` — ESLint。
* `npm exec -- playwright test --config=playwright.layout.config.ts --project=sbe` — サーバー・ビルド不要の原本スタイル比較8件・実SVG検証12件・コード/チェック表示2件。
* `npm exec -- playwright test --config=playwright.layout.config.ts --project=craftsman` — Craftsmanの原本スタイル比較8件と実SVG検証22件。
* `npm exec -- playwright test --config=playwright.layout.config.ts --project=tcs` — Testing Computer Softwareの原本スタイル比較8件と実SVG検証18件。
* `npm exec -- playwright test --config=playwright.layout.config.ts --project=wewlc` — Working Effectively with Legacy Codeの原本スタイル比較12件と実SVG検証22件。

## 1. 機能テスト

（Functional Testing）
システムが要件定義書および設計書通りに正しく機能するかを検証します。

* **単体テスト (Unit Testing)**
  * **概要:** 関数やクラスなど、プログラムの最小単位を対象としたテスト。
  * **目的・解決する課題:** 開発の初期段階でロジックの誤りを検知し、バグの修正コストを最小限に抑えます。
* **結合テスト (Integration Testing)**
  * **概要:** 複数のモジュールやデータベースなどを組み合わせた際の連携を検証するテスト。
  * **目的・解決する課題:** コンポーネント間のインターフェースの不整合や、データの受け渡しエラーを防ぎます。
* **E2Eテスト / 総合テスト (End-to-End Testing)**
  * **概要:** 実際のユーザー操作と同じシナリオで、システム全体を通しで検証するテスト。
  * **目的・解決する課題:** ビジネスロジック全体が正しく完了するかを確認し、ユーザー体験を損なう致命的な欠陥を防ぎます。
* **回帰テスト (Regression Testing)**
  * **概要:** コードの追加・修正が、既存の機能に悪影響（デグレ）を与えていないかを確認するテスト。
  * **目的・解決する課題:** 予期せぬサイドエフェクトによる既存機能の破壊を防ぎ、システムの安定性を継続的に担保します。
* **受入テスト (UAT: User Acceptance Testing)**
  * **概要:** 実際のユーザーや発注者が、要求を満たしているかを最終確認するテスト。
  * **目的・解決する課題:** 開発者目線ではなくユーザー目線での「本当に使えるシステム」になっているかを検証し、要件のズレを防ぎます。

## 2. 非機能テスト

（Non-Functional Testing）
システムの性能、セキュリティ、操作性など、機能面以外の品質基準を満たしているかを検証します。

* **パフォーマンステスト (Performance / Load Testing)**
  * **概要:** 大量アクセスや高負荷時におけるシステムの応答速度や耐久性を検証するテスト。
  * **目的・解決する課題:** アクセス集中時のシステムダウンやレスポンス遅延による機会損失を防ぎます。
* **セキュリティテスト (Security Testing)**
  * **概要:** システムの脆弱性を洗い出し、悪意のある攻撃への耐性を検証するテスト。
  * **目的・解決する課題:** 個人情報の漏洩やデータの改ざんなど、致命的なセキュリティインシデントを未然に防ぎます。
* **互換性テスト (Compatibility Testing)**
  * **概要:** 異なるOS、ブラウザ、デバイス環境で正常に動作・表示されるかを検証するテスト。
  * **目的・解決する課題:** ユーザーの利用環境への依存による表示崩れや機能不全を防ぎます。
* **ユーザビリティ＆アクセシビリティテスト**
  * **概要:** 直感的な操作性や、多様なユーザー（身体的制約を持つ方を含む）にとっての使いやすさを検証するテスト。
  * **目的・解決する課題:** 特定のユーザーがシステムを利用できなくなる事態を防ぎ、誰もが快適に使えるUI/UXを実現します。

## 3. 開発ツール

（Migration Tools）
既存の静的 HTML ページを Next.js 環境へ安全に移行するためのスクリプト群です。

* **CSS 抽出・変換 (`scripts/extract-css.mjs`)**
  * HTML からスタイルブロックを抽出し、プロジェクトのデザイントークン（Tailwind v4 変数）へ自動マッピングします。
* **HTML to JSX 変換 (`scripts/html-to-tsx.mjs`)**
  * HTML 構造を JSX に変換し、属性の置換（`class` → `className` 等）やプロジェクト標準クラスへのリネームを行います。

## Docker での起動

```sh
# 本番イメージをビルドして起動
make build
make up
# ブラウザで http://localhost:3002 を開く

# 開発環境（HMR 有効）
make dev

# 停止
make down
```

詳細は [Makefile](./Makefile) を参照。

## qa_studies

To install dependencies:

```bash
bun install
```

To enable the tracked Git pre-commit hook (`.githooks/pre-commit`):

```bash
git config core.hooksPath .githooks
```

To run:

```bash
bun run dev
```

This project was created using `bun init` in bun v1.3.5. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

## CT-GenAI完全学習ガイド

`/istqb-ct-genai-study-guide`を既存のCT-GenAI画面に追加しています。元HTML・Markdownは`archive/`に保管しています。移行テストは本文・全表・図13件・全55CSSルール・目次操作・既存画面のハッシュを検証します。

今回のサンドボックス検証は`bun test`と`bun run lint`で実施します。ビルドとブラウザの目視確認はユーザーが実施します。

Mermaidの左右スクロールは、`bunx playwright test --config=playwright.layout.config.ts --project=mermaid-css`でサーバー・ビルドなしに検証できます。実際のChromiumで画面幅390/880/881/1440pxと図幅240/1800/3200pxの12ケースを検証します。これは共有・ページ固有CSSと描画済みSVGの構造を用いるレイアウト検証で、実ページの目視確認は別途行います。

## Beyond Legacy Code実践ガイド

`/beyond-legacy-code-guide`に移行しました。元の紙色・藍色テーマ、階層目次18リンク、Mermaid図6件、全87CSSルールを保持しています。元HTML・Markdownは`archive/html-archive/books/`と`archive/md-archive/books/`で追跡管理しています。

`bun test tests/beyond-legacy-code-guide/page.test.tsx`で501テストを実行し、本文全文・DOM順序・表の全セル・図ソースと配置・CSS宣言・モバイル目次・アーカイブのハッシュを照合します。ビルドと目視確認は今回実施していません。

## CTAL-TAE 第7章の移行検証（2026-10-17）

`/istqb-ctal-tae-chapter7-verifying-the-test-automation-solution`を追加。58見出し・30表・11図・コード例7件・全99 CSSルールを固定インベントリと照合しました。構文色は原本と同じhighlight.js 11.10.0で事前生成し、全文とトークン、Atom One Lightの配色を検証しています。元HTML・MDは各アーカイブの`ctal/`へ移動しハッシュ一致を確認済みです。

サンドボックスでは`bun test`と`bun run lint`で検証し、全3894件のテスト（123ファイル）とlintが成功（当時は`npm exec -- bun test`と`npm run lint`経由で実行。Bun-only規約の例外として記録）。ビルドは実行せず、目視確認はユーザーが担当します。型検査には既存エラーが残っていますが、エラー位置・メッセージは移行対象を除外した基準と一致し、新規ファイルの診断はありません。

## 2026-10-17: CTAL-TAE第7章 Mermaid黒塗りの修正

* 原因: ページのライト設定は共通Mermaidの`themeVariables`とマージされるため、`primaryColor`だけでは共通の`mainBkg: #0f2040`が残る。文字色`#1c2536`とのコントラストは約1.05となり判読困難だった。
* 対応: 第7章のページ設定に`mainBkg: #eaf0ff`を追加。共通コンポーネントと図の内容は変更しない。
* 回帰検証: `e2e/ctal-tae-ch7-mermaid-colors.e2e.ts`で共通の初期設定・実Mermaid・ページCSSを組み合わせ、390px／1440pxの全11図を検査。背景色と実際の文字を描くSVG／HTML要素のコントラスト比4.5以上を確認。シーケンス図は親`text`と子`tspan`の描画色を区別する。
* 結果: `playwright.layout.config.ts`（`--project=mermaid-css`）によるビルド・サーバー不要のブラウザ検証34件（第7章22件＋既存レイアウト12件）、関連ユニット555件、lintが成功。ページ全体の目視確認と本番ビルドは未実施。

## 2026-10-17: CTAL-TAE第7章 チェックリストとコード表示の改善

* 原因: 他ルートの未スコープ`.code-block code`が残ると、コードに`white-space: pre-wrap`と異なる文字サイズ・行高が適用される。第7章内で明示的に上書きし、字下げ・改行を保持して外側の`pre`で横スクロールする。
* チェックリスト: 全6項目の文章・状態管理を保持し、行全体を押せるカード、2段の進捗表示、完了時の読みやすい緑色、キーボードフォーカスを追加。
* 検証: `e2e/ctal-tae-ch7-learning-ui.e2e.ts`で390px／1440px、他ルートCSSの前後両順序、全7コード、チェックリストの操作領域・完了色・フォーカスを検査。Playwrightテストケース6件で対象項目40件（コード例28件＋チェックリスト12件）を検証、全体ユニット3894件（123ファイル）、lint成功。ビルド・サーバー起動・ページ全体の目視確認は未実施。

## 2026-10-18: CTAL-TAE第6章 Mermaid色検証の追加

* 対応: 第6章のページ設定に`mainBkg: #dbeafe`を追加。共通コンポーネントと図の内容は変更しない。
* 回帰検証: `e2e/ctal-tae-ch6-mermaid-colors.e2e.ts`で共通の初期設定・実Mermaid・CSSを組み合わせ、ページCSSあり／初期設定のみの2バリアント×390px／1440px×全11図の44ケースを検査。classDefのないノードは`#dbeafe`、classDefのあるノードは原本の塗り色を保ち、文字のコントラスト比4.5以上を確認。
* 結果: `playwright.layout.config.ts`（`--project=mermaid-css`）によるビルド・サーバー不要のブラウザ検証で、Playwrightテストケース84件（第6章44件＋第7章22件＋第7章学習UI 6件＋既存レイアウト12件）が成功。第7章学習UIはテストケース6件で対象項目40件（コード例28件＋チェックリスト12件）を検証。ページ全体の目視確認と本番ビルドは未実施。

## 2026-10-20: CTAL-TAE第8章 継続的改善の移行

* 移行先: `/istqb-ctal-tae-chapter8-continuous-improvement`。Advancedカテゴリーの第7章直後に登録し、ナビ・E2E一覧を101ルートへ同期。
* 原本71見出し・目次70リンク・36表の全セル・16図・Python/YAMLコード6例・注記8件・解答6件・確認問題6件・参考URL13件・全本文・フッターを固定インベントリと出現順で照合。
* 原本CSS全77ルールとAtom One Light配色14ルールを照合。ライト背景・ヒーロー装飾・900px条件・余白を保持し、共通CSSの疑似要素・表・リスト・コード・固定要素の干渉を補正。
* コードは原本と同じhighlight.js 11.9.0で事前生成。全文・空白・改行・言語・全構文トークンを検証し、追加の実行時依存やCDNスクリプトなし。
* 全16図を実Mermaidパーサーで検証。ページ専用ライト設定でフロー・シーケンス・XYチャートを維持し、黒背景・文字切れ・縮小を保護。目次70リンクの開閉・追従・Escape・スクリム・Observer解除を検証。外部出典13リンクのtarget・relと、共有Mermaidの横スクロール・フッター干渉の追加回帰検証も実施。
* Red先行後、デザイン、構文色、本文8カテゴリー、Mermaid、目次、ナビ、アーカイブを分割コミット。全コミット前にPII検査を実施。
* HTMLは`archive/html-archive/ctal/Ctal-tae-ch8-continuous-improvement.html`、MDは`archive/md-archive/ctal/Ctal-tae-ch8-continuous-improvement.md`へ移動。双方のSHA-256一致を検証。既存のarchive除外設定を維持。
* 検証: ページ445件＋登録・アーカイブ6件の計451件成功。全体4386件（125ファイル）成功、lint成功。ユーザー指定により`npm exec -- bun test`と`npm run lint`で実行。第8章のコード・テストの型検査も成功。全体型検査は既存ファイルのエラーで失敗（第8章の診断なし）。ビルド・ブラウザE2Eは未実施、目視確認はユーザーが担当。

## 2026-10-20: CTAL-TAE第7・8章のコード改行・インデント修正

* 原因: 各行末のJSX改行エンティティ`&#10;`がNext.js/SWCで除去され、インラインの行要素が連結。従来のBun・TypeScriptによる変換では再現せず、DOM照合とCSS検証だけでは検知できなかった。
* 修正: 両章の`CodeExample.tsx`でLFを実行時に生成する`CodeLine`へ変更。13コードの全文・改行・空行・インデント・構文トークンを保持。第8章はハイライトCSSの詳細度による余白二重化と内側スクロールも解消し、`pre`へ横スクロールを集約。
* 回帰検証: Next.js/SWCの開発・本番変換26ケースを追加し、修正前の全26失敗を確認。ブラウザー側もTypeScript変換からSWCへ変更。
* 実ブラウザー: 全13コード×390px/1440px×CSS読込3条件の78ケース、第7章学習UI6ケース、起動済みNext.jsの実ページ4ケースの計88件が成功。実ページでも全コードの改行・字下げ・行位置を原本と照合。
* 検証: 両章関連902件、全体4419件（125ファイル）、lintが成功。ユーザー指定によりnpm経由で実行。本番ビルドは未実施。

## 2026-10-20: Quality Is Free入門ガイドの移行

* 移行先: `/quality-is-free-guide`。名著・実践ガイドの末尾へ登録し、ナビ・E2E一覧を102ルート、書籍カテゴリーを23件へ同期。
* 原本の16セクション・22見出し・目次15リンク・6表全セル・図8件と全キャプション・チェック11項目・参考文献16カード・外部リンク6件・アイコン31個・引用2件・タグ6件・全本文とフッターを固定インベントリと出現順で照合。コードブロックはなし。
* 原本全79 CSSルールと960px条件を保存。紙色・セリフ体・紫のヒーローを保持し、共有CSS・残留CSSによる文字色、リスト余白、表の罫線・フォント・大文字化・最小幅、入力装飾を補正。既存のフォント・アイコン読み込みを再利用。
* 目次の追従・開閉・リンク選択・Escape・スクリム・Observer解除、11チェックの選択と解除・件数・完了装飾を検証。全8図は原本のノード・接続・classDefと紙色設定を保持して共有Mermaidへ接続。
* 原本との実スタイル・寸法・ホバー比較8ケース（390/960/961/1440px×CSS読込2順序）、実SVGの配色・スクロール端検証32ケース、起動済みNext.jsの操作・図描画2ケースが成功。実ページは`QIF_ORIGIN=http://localhost:3000`で検証し、サーバー起動・本番ビルドは行わない。
* Red先行、デザイン、各16セクション、図、目次、登録、アーカイブ、実ブラウザーで発見した補正、仕様書を分割コミット。コミットごとにPII検査。
* 原本HTMLは`archive/html-archive/books/Quality-is-free-guide.html`、MDは`archive/md-archive/books/Quality-is-free-guide.md`へ同名で移動し、双方のSHA-256一致を確認。archiveの既存Git除外設定を維持。
* 検証: ページ289件＋登録・アーカイブ6件の計295件、全体4718件（127ファイル）、ブラウザー42件、対象型検査、lint、変更Markdownのlintが成功。ユーザー指定によりnpm経由で実行。目視確認はユーザー担当、本番ビルドは未実施。

## 2026-10-21: IEC 62304初学者向けガイドの移行

* 移行先は`/iec-62304-beginner-guide`。国際規格カテゴリーへ追加し、ナビ・E2E一覧を103ルートへ同期。
* 全22セクション・59見出し・階層目次50リンク・37表の全セル・図18件・コールアウト13件・外部リンク30件・全本文とフッターを固定インベントリと照合。コードブロックなし。QAチェック表の13項目は原本の静的な記号を保持。
* 原本全65 CSSルールと960px条件を保存。ダーク配色・ヒーロー装飾・固定目次を維持し、共有/他ルートCSSによる書体・文字塗り・本文色・表・注記余白・疑似要素の干渉を補正。原本のNoto Sans JP 800ウェイトを追加読み込み。
* HTML内の実SVGからノード・判断形状・接続・ラベル・グループを抽出し、共通Mermaidで再描画。Markdownと形式が異なる版履歴・改訂動向・導入ロードマップはHTMLの形式を採用。縦配置と分離図の方向、配色、横スクロールの両端を検証。
* 目次のモバイル開閉・リンク選択・Escape・フォーカス復帰・全50アンカーのObserver追従・親グループ展開・目次内スクロール・Observer解除を検証。全本文はNext.js/SWCの開発/本番変換後も照合。
* Red先行、デザイン、図、目次、基礎解説、Step 1〜3、Step 4、Step 5〜7、実務、改訂/FAQ/参考資料、登録、アーカイブ、補正、リファクタリング、仕様書を分割コミット。各コミット前にPII検査。
* HTMLとMDはGit追跡下の`tests/fixtures/source-html/Iec-62304-beginner-guide.html`・`.md`へ同名で移動し、クリーンなチェックアウトでもSHA-256一致を常に検証。
* 検証はnpm経由。対象351件、全体5075件（129ファイル）、ビルド/サーバー不要のブラウザー80件（4幅×18図＋CSS読込2順序×4幅）、lint成功。対象型検査成功。全体型検査には既存エラーが残存。ビルド未実施、目視確認はユーザー担当。

## ホームとグローバルメニューの検証

`bunx playwright test --project=library` は320・390・768・1440pxの検索・カテゴリ絞り込み・メニュー操作とアクセシビリティを検証します。`playwright.config.ts`の本番サーバー（127.0.0.1:3000）を再利用し、未起動なら全ガイドをビルドして起動します。設計・ガイド追加時の反映範囲は [ホーム・メニュー設計](docs/LIBRARY_DESIGN.md) を参照してください。

公開用の成果物を検証する場合は、`bun run build && bun run start` で起動してから `NEXT_PUBLIC_GUIDE_SCOPE=public bunx playwright test --project=library` を実行します。公開範囲で実行できるのは `library` だけです。接続先とテスト側の公開範囲が異なる場合は、開始前に理由を示して中止します。
