import { selectVisible } from './guide-visibility';

/**
 * グローバルヘッダーのドロワーとガイドライブラリ index 画面（`/`）が共有する
 * ルートの Single Source of Truth。
 *
 * 新しいガイドページを追加するときは、以下 1 件を `ALL_NAV_ITEMS` 配列の該当カテゴリへ
 * 追加するだけで、ドロワー・index 画面・検索の 3 箇所に自動で反映される。
 * 開発環境だけで表示するガイドは `lib/guide-visibility.ts` にも登録する。
 *
 *   { href: '/istqb-ct-tas-complete-guide',
 *     label: 'テスト自動化戦略(CT-TAS)ガイド',
 *     description: 'テスト自動化を組織戦略として設計・維持する観点を扱う。',
 *     category: 'istqb-specialist' },
 *
 * `category` は下記 9 種類から選ぶ。新カテゴリが必要な場合は、`NavCategory`・
 * `CATEGORY_ORDER`・`CATEGORY_TITLES` の 3 箇所を同期して拡張する。
 * カテゴリ値はそのまま index 画面のセクション ID（`/#istqb-advanced` 等）になる。
 */
export type NavCategory =
  | 'home'
  | 'foundation'
  | 'istqb-foundation-ext'
  | 'istqb-advanced'
  | 'istqb-specialist'
  | 'istqb-expert'
  | 'cicd-devops'
  | 'tools-frameworks'
  | 'books-practices'
  | 'iso';

export interface NavItem {
  href: string;
  label: string;
  /** index 画面のカード本文および検索対象となる 1 行説明（80 文字以内）。 */
  description: string;
  category: NavCategory;
  badge?: string;
}

export interface NavGroup {
  category: NavCategory;
  title: string;
  items: NavItem[];
}

/** 登録済みの全ガイド。画面側は公開範囲を反映した `NAV_ITEMS` を使う。 */
const ALL_NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: '全ガイド一覧', description: '全ガイドをカテゴリ別に一覧できるライブラリ画面。', category: 'home' },

  { href: '/modern-software-testing-complete-guide-2025', label: '現代ソフトウェアテスト完全ガイド 2025', description: 'テスト戦略の全体像を、ピラミッドから非機能・資格まで通しで俯瞰する。', category: 'foundation' },
  { href: '/software-testing-methodologies-guide', label: 'テスト手法ガイド', description: 'ブラックボックス・ホワイトボックス・経験ベースの技法体系を整理する。', category: 'foundation' },
  { href: '/ai-test-guide', label: 'AIテストガイド', description: 'AIシステム特有の非決定性・データ品質・評価指標へのテスト戦略。', category: 'foundation' },
  { href: '/unit-testing-guide', label: 'ユニットテストガイド', description: 'テスト容易な設計、テストダブル、境界値までの単体テスト実践。', category: 'foundation' },
  { href: '/integration-functional-testing-guide', label: '統合/機能テストガイド', description: 'コンポーネント統合と機能要求の検証、契約テストまでを扱う。', category: 'foundation' },
  { href: '/integration-system-testing-guide', label: '統合/システムテストガイド', description: 'システム全体としての振る舞いを検証するテストレベルの設計。', category: 'foundation' },
  { href: '/e2e-testing-guide', label: 'E2Eテストガイド', description: 'ユーザーシナリオ全体を通した検証と、不安定さを抑える設計指針。', category: 'foundation' },
  { href: '/acceptance-testing-guide', label: '受入テストガイド', description: 'ビジネス価値の合意形成としての受入基準とUATの進め方。', category: 'foundation' },
  { href: '/bdd-testing-guide', label: 'BDDガイド', description: 'Given-When-Then による仕様の共有と、実行可能仕様への落とし込み。', category: 'foundation' },

  { href: '/istqb-ctfl-complete-guide', label: 'ISTQB CTFL v4.0 ガイド', description: 'Foundation Level シラバス v4.0 の全6章を横断する総合ガイド。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-v4-chapter1-fundamentals', label: 'CTFL v4.0 第1章 テストの基礎', description: 'テストの必要性・7原則・テストプロセス・必要なスキル。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-v4-chapter2-sdlc-and-testing', label: 'CTFL v4.0 第2章 SDLCとテスト', description: '開発ライフサイクルとテストレベル・テストタイプの対応関係。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-v4-chapter3-static-testing', label: 'CTFL v4.0 第3章 静的テスト', description: 'レビューと静的解析による、実行前の欠陥検出プロセス。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-v4-chapter4-test-analysis-and-design', label: 'CTFL v4.0 第4章 テスト分析・設計', description: '同値分割・境界値・デシジョンテーブルなどのテスト技法。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-v4-chapter5-test-management', label: 'CTFL v4.0 第5章 テスト活動の管理', description: 'テスト計画・リスクベースドテスト・監視と制御・欠陥管理。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-v4-chapter6-test-tools', label: 'CTFL v4.0 第6章 テストツール', description: 'テストツールの分類・自動化の利点とリスク・試験範囲外の実務補足。', category: 'istqb-foundation-ext' },

  { href: '/istqb-ctfl-at-complete-guide', label: 'アジャイル(CTFL-AT)ガイド', description: 'Foundation Level Agile Tester シラバスの全体像。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-at-chapter1-agile-software-development', label: 'CTFL-AT 1章 アジャイル開発', description: 'アジャイルの価値と原則、チーム全体アプローチと早期フィードバック。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-at-chapter2-fundamental-agile-testing-principles', label: 'CTFL-AT 2章 アジャイルテスト基本原則', description: 'アジャイルにおけるテストの位置づけ・独立性・進捗の可視化。', category: 'istqb-foundation-ext' },
  { href: '/istqb-ctfl-at-chapter3-agile-testing-techniques-tools', label: 'CTFL-AT 3章 アジャイルテスト技法とツール', description: '受入基準の作成、テスト四象限、探索的テストとツール活用。', category: 'istqb-foundation-ext' },

  { href: '/istqb-ctal-tae-complete-guide', label: 'テスト自動化(CTAL-TAE)ガイド', description: 'テスト自動化アーキテクチャの設計・実装・保守と投資対効果。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter1-introduction-and-objectives', label: 'CTAL-TAE 1章 導入と目的', description: 'テスト自動化の目的、メリット・デメリット・限界、SDLCモデル別の適用とツール選定。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter2-preparing-for-test-automation', label: 'CTAL-TAE 2章 テスト自動化の準備', description: 'テスト容易性の3側面、各種環境での自動テスト活用、SUT分析とツール評価プロセス。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter3-test-automation-architecture', label: 'CTAL-TAE 3章 テスト自動化アーキテクチャ', description: 'gTAA、TAFの3層レイヤー化、7つの自動化アプローチ、設計原則・SOLID・デザインパターン。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter4-implementing-test-automation', label: 'CTAL-TAE 4章 自動化の実装', description: 'パイロットとデプロイのガイドライン、一般的・技術的デプロイリスク、保守性とクリーンコード原則。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter5-implementation-deployment-strategies', label: 'CTAL-TAE 5章 実装・デプロイ戦略', description: 'CI/CDへのテストレベル統合、テストウェアの構成管理、API依存関係とコントラクトテスト。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter6-test-automation-reporting-and-metrics', label: 'CTAL-TAE 6章 レポートとメトリクス', description: '自動テストのデータ収集、失敗分析、進捗レポートの作成と公開、メトリクスの活用。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter7-verifying-the-test-automation-solution', label: 'CTAL-TAE 7章 テスト自動化ソリューションの検証', description: '自動化環境の検証計画、スクリプトとスイートの正しい振る舞い、予期しない結果、静的解析。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tae-chapter8-continuous-improvement', label: 'CTAL-TAE 8章 継続的改善', description: 'データ分析によるテスト改善、TASの技術面の分析、SUT更新に伴う再構成、自動化ツールの活用。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-ta-complete-guide', label: 'テストアナリスト(CTAL-TA)ガイド', description: 'ビジネス視点のテスト分析・設計と品質特性の評価。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-ta-chapter1-test-process', label: 'CTAL-TA 1章 テストプロセス', description: 'SDLCにおけるTAのタスク、テスト活動への関与、テスト成果物管理。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-ta-chapter2-risk-based-testing', label: 'CTAL-TA 2章 リスクベースドテスト', description: 'リスクベースドテストにおけるTAの役割、リスク識別・評価・軽減活動。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-ta-chapter3-test-analysis-and-design', label: 'CTAL-TA 3章 テスト分析・設計', description: 'ドメイン・組み合わせ・CRUD・状態遷移・シナリオ・デシジョンテーブル・メタモルフィック・経験ベース技法。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-ta-chapter4-quality-characteristics', label: 'CTAL-TA 4章 品質特性のテスト', description: '機能適合性・ユーザビリティ・柔軟性・相互運用性のテスト設計と評価。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-ta-chapter5-defect-prevention', label: 'CTAL-TA 5章 欠陥防止', description: 'ISTQB CTAL-TA v4.0 第5章 ソフトウェア欠陥防止の完全学習ガイド。フェーズ封じ込め・DDP/PCE・モデル化・レビュー・再発緩和を網羅。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tm-complete-guide', label: 'テスト管理(CTAL-TM)ガイド', description: 'テスト戦略・見積り・リスク管理・欠陥マネジメントの実務。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tm-chapter1-managing-the-test-activities', label: 'CTAL-TM 1章 テスト活動の管理', description: 'テストプロセス・コンテキスト・RBT・テスト戦略・プロセス改善・ツール管理。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tm-chapter2-managing-the-product', label: 'CTAL-TM 2章 プロダクトのマネジメント', description: 'テストメトリクス・テスト見積り・欠陥マネジメントの全貌と実務。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tm-chapter3-managing-the-team', label: 'CTAL-TM 3章 チームの管理', description: '4つの能力領域、スキル分析・評価・育成、動機付け、品質コストと費用対効果。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-tta-complete-guide', label: 'テクニカルテストアナリスト(CTAL-TTA)ガイド', description: '構造テスト技法、静的/動的解析、非機能品質特性の技術的検証。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-att-complete-guide', label: 'アジャイル(CTAL-ATT)ガイド', description: 'Agile Technical Tester としての自動化とCIへの組み込み。', category: 'istqb-advanced' },
  { href: '/istqb-ctal-atlas-complete-guide', label: 'アジャイル(CT-ATLaS)ガイド', description: '大規模スケールドアジャイルにおけるテスト戦略と協働。', category: 'istqb-advanced' },

  { href: '/istqb-ct-ai-complete-guide', label: 'AIテスト(CT-AI)ガイド', description: '機械学習システムの品質特性・テストデータ・メトリクスの扱い。', category: 'istqb-specialist' },
  { href: '/istqb-ct-genai-study-guide', label: 'CT-GenAI 完全学習ガイド', description: '試験概要、全5章の学習内容、プロンプト技法・リスク管理・LLM搭載インフラと学習ロードマップ。', category: 'istqb-specialist' },
  { href: '/istqb-ct-genai-complete-guide', label: '生成AIテスト(CT-GenAI)ガイド', description: 'LLM・生成AIのハルシネーションや評価手法に対するテスト。', category: 'istqb-specialist' },
  { href: '/istqb-ct-genai-chapter1-introduction', label: 'CT-GenAI 第1章 生成AIテスト入門', description: '生成AIの系譜、LLMの基礎、主要能力と対話モデルのテスト入門。', category: 'istqb-specialist' },
  { href: '/istqb-ct-genai-chapter2-prompt-engineering', label: 'CT-GenAI 第2章 プロンプトエンジニアリング', description: 'プロンプト6要素構造、コア3技法、テスト業務適用と結果評価・改善。', category: 'istqb-specialist' },
  { href: '/istqb-ct-genai-chapter3-risk-management', label: 'CT-GenAI 第3章 生成AIのリスク管理', description: 'ハルシネーション・推論エラー・バイアス・プライバシー・セキュリティ・環境・規制の管理。', category: 'istqb-specialist' },
  { href: '/istqb-ct-genai-chapter4-llm-powered-solutions', label: 'CT-GenAI 第4章 LLM搭載テストインフラ', description: 'アーキテクチャ、RAG、エージェント、ファインチューニング、LLMOpsを体系的に解説。', category: 'istqb-specialist' },
  { href: '/istqb-ct-genai-chapter5-deploying-and-integrating', label: 'CT-GenAI 第5章 生成AIの導入と統合', description: 'シャドーAI回避、戦略策定、モデル選定、導入フェーズ、変革管理、テストプロセスの進化を体系的に解説。', category: 'istqb-specialist' },
  { href: '/istqb-ct-mbt-complete-guide', label: 'モデルベーステスト(CT-MBT)ガイド', description: 'モデルからテストケースを自動生成するMBTの設計と運用。', category: 'istqb-specialist' },
  { href: '/istqb-ct-aut-complete-guide', label: '自動車ソフトウェアテスター(CT-AuT)ガイド', description: 'ISO 26262・ASPICE に沿った車載ソフトウェアのテスト。', category: 'istqb-specialist' },
  { href: '/istqb-ct-act-complete-guide', label: '受入テスト(CT-AcT)ガイド', description: 'ビジネス要求とユーザー受入の合意形成に特化したテスト。', category: 'istqb-specialist' },
  { href: '/istqb-ct-mat-complete-guide', label: 'モバイルアプリテスト(CT-MAT)ガイド', description: '端末多様性・ネットワーク・省電力などモバイル固有の観点。', category: 'istqb-specialist' },
  { href: '/istqb-ct-sec-complete-guide', label: 'セキュリティテスト(CT-SEC)ガイド', description: '脅威分析からセキュリティテスト計画・実行までの体系。', category: 'istqb-specialist' },
  { href: '/istqb-ct-ste-complete-guide', label: 'セキュリティテストエンジニア(CT-STE)ガイド', description: '侵入テストや脆弱性検証を担うエンジニア向けの実践知識。', category: 'istqb-specialist' },
  { href: '/istqb-ct-game-complete-guide', label: 'ゲームテスト(CT-GaMe)ガイド', description: 'ゲーム特有のプレイ体験・バランス・互換性のテスト観点。', category: 'istqb-specialist' },
  { href: '/istqb-ct-tas-complete-guide', label: 'テスト自動化戦略(CT-TAS)ガイド', description: '自動化を組織戦略として設計し、継続的に維持するための指針。', category: 'istqb-specialist' },
  { href: '/istqb-ct-pt-complete-guide', label: 'パフォーマンステスト(CT-PT)ガイド', description: '負荷・ストレス・耐久テストの設計とボトルネック分析。', category: 'istqb-specialist' },
  { href: '/istqb-ct-ut-complete-guide', label: 'ユーザビリティテスト(CT-UT)ガイド', description: 'ユーザー中心設計に基づく使いやすさの評価とアクセシビリティ。', category: 'istqb-specialist' },
  { href: '/istqb-ct-gt-complete-guide', label: 'ギャンブル産業テスター(CT-GT)ガイド', description: '規制・公正性・乱数検証が求められるギャンブル業界のテスト。', category: 'istqb-specialist' },
  { href: '/istqb-ct-ft-complete-guide', label: '金融テスト(CT-FT)ガイド', description: '金融ドメインの規制対応・取引精度・リスク観点のテスト。', category: 'istqb-specialist' },

  { href: '/istqb-ctel-itp-atp-complete-guide', label: 'テストプロセス評価(CTEL-ATP)ガイド', description: 'TMMi 等のモデルを用いたテストプロセスのアセスメント。', category: 'istqb-expert' },
  { href: '/istqb-ctel-itp-itpi-complete-guide', label: 'テストプロセス改善実装(CTEL-ITPI)ガイド', description: 'アセスメント結果を実際の改善活動へ落とし込む進め方。', category: 'istqb-expert' },
  { href: '/istqb-ctel-tm-sm-complete-guide', label: '戦略的テスト管理(CTEL-TM-SM)ガイド', description: '組織のミッションと整合したテストポリシー・戦略の策定。', category: 'istqb-expert' },
  { href: '/istqb-ctel-tm-otm-complete-guide', label: 'オペレーショナルテスト管理(CTEL-TM-OTM)ガイド', description: 'プロジェクト単位のテスト計画・実行・監視の運用管理。', category: 'istqb-expert' },
  { href: '/istqb-ctel-tm-mtt-complete-guide', label: 'テストチーム管理(CTEL-TM-MTT)ガイド', description: 'テストチームの編成・育成・モチベーション管理とリーダーシップ。', category: 'istqb-expert' },

  { href: '/github-actions', label: 'GitHub Actions 入門ガイド', description: 'ワークフロー・ジョブ・ステップの基礎からCI構築の第一歩まで。', category: 'cicd-devops' },
  { href: '/github-actions-guide', label: 'GitHub Actions 実践・上級ガイド', description: '再利用ワークフロー、マトリクス、セキュリティ、コスト最適化。', category: 'cicd-devops' },

  { href: '/playwright-beginner-guide', label: 'Playwright 入門ガイド', description: 'ロケーター・自動待機・トレースまでを押さえるE2E自動化入門。', category: 'tools-frameworks' },
  { href: '/playwright-intermediate-advanced-guide', label: 'Playwright 実践ガイド', description: 'アーキテクチャ・フィクスチャ・認証再利用・シャーディングまでの中上級解説。', category: 'tools-frameworks' },
  { href: '/cucumber-beginner-guide', label: 'Cucumber 入門ガイド', description: 'Gherkin による実行可能仕様とステップ定義の書き方。', category: 'tools-frameworks' },
  { href: '/cypress-beginner-guide', label: 'Cypress 入門ガイド', description: 'ブラウザ内実行モデルを活かしたテスト作成とデバッグ。', category: 'tools-frameworks' },
  { href: '/selenium-beginner-guide', label: 'Selenium 完全ガイド', description: 'WebDriver の仕組み、待機戦略、Grid によるスケール実行。', category: 'tools-frameworks' },
  { href: '/appium-essentials-guide', label: 'Appium Essentials 完全ガイド', description: 'アーキテクチャ、Capabilities、ロケーター、待機、POM、CI/CDまで網羅。', category: 'tools-frameworks' },
  { href: '/sonarqube-intermediate-guide', label: 'SonarQube 完全解説ガイド', description: 'アーキテクチャ、品質モデル、Clean as You Code、CI/CD連携、AIエージェント対応までの中上級解説。', category: 'tools-frameworks' },
  { href: '/owasp-zap-beginner-guide', label: 'OWASP ZAP 完全ガイド', description: 'プロキシ設定、スパイダー、受動/能動スキャン、認証、CI/CD自動化までを網羅した入門ガイド。', category: 'tools-frameworks' },
  { href: '/clean-code-cookbook-guide', label: 'Clean Code Cookbook 実践ガイド', description: 'コードスメルの発見・分類から8ステップの改善、Sandi Metzのルールまで。', category: 'books-practices' },
  { href: '/the-way-of-the-web-tester-guide', label: 'The Way of the Web Tester 実践ガイド', description: 'テストピラミッドの基礎からUI/API/単体テストの実践、テスティングトロフィーまで。', category: 'books-practices' },
  { href: '/testing-web-apis-guide', label: 'Web APIテスト実践ガイド', description: 'Mark Winteringham『Testing Web APIs』に基づくリスクベースAPIテスト、契約・性能・セキュリティ実践。', category: 'books-practices' },
  { href: '/software-test-design-guide', label: 'ソフトウェアテスト設計実践ガイド', description: 'Lee Copeland『A Practitioner\'s Guide to Software Test Design』に基づくテスト設計技法体系。', category: 'books-practices' },
  { href: '/secure-by-design-guide', label: 'セキュア・バイ・デザイン実践ガイド', description: 'ドメイン駆動設計（DDD）と型を活用し、脆弱性が原理的に生まれ得ない堅牢なコードを設計する。', category: 'books-practices' },
  { href: '/how-google-tests-software-guide', label: 'How Google Tests Software 完全ガイド', description: 'Googleのテスト文化、SET/TE/TEM、Small/Medium/Large、ACC分析、Test Certified、フレーキー対策まで。', category: 'books-practices' },
  { href: '/leading-quality-guide', label: 'Leading Quality 実践ガイド', description: '品質をテストチームの仕事から経営アジェンダへ引き上げる、品質リーダーシップの10ステップ。', category: 'books-practices' },
  { href: '/agile-testing-practical-guide', label: 'Agile Testing 実践ガイド', description: 'アジャイルテスターの10原則、4象限、テストピラミッド、探索的テストを初学者向けに体系的に解説。', category: 'books-practices' },
  { href: '/explore-it-guide', label: 'Explore It! 実践ガイド', description: 'Elisabeth Hendrickson『Explore It!』に基づく探索的テスト実践フィールドガイド。チャーター、観察、ヒューリスティクスを網羅。', category: 'books-practices' },
  { href: '/lessons-learned-in-software-testing-guide', label: 'Lessons Learned 実践ガイド', description: 'Cem Kanerらによるテスト古典『Lessons Learned in Software Testing』に基づくコンテキスト駆動テスト実践ガイド。', category: 'books-practices' },
  { href: '/art-of-software-testing-guide', label: 'The Art of Software Testing 実践ガイド', description: 'Glenford J. Myersの古典的名著から学ぶテストの心理学、7原則、ブラック・ホワイトボックステスト、テストピラミッド、TDD、デバッグ技法。', category: 'books-practices' },
  { href: '/test-driven-development-by-example-guide', label: 'TDD: By Example 実践ガイド', description: 'Kent Beckの名著に基づくTDD実践ガイド。三つの法則、MoneyとxUnitの実例、パターン集、Canon TDD、AI時代のTDD。', category: 'books-practices' },
  { href: '/unit-testing-principles-practices-patterns-guide', label: '単体テストの考え方/使い方 完全ガイド', description: 'Vladimir Khorikovの名著に基づく単体テスト実践ガイド。4本柱、AAA、モック、古典派vsロンドン派。', category: 'books-practices' },
  { href: '/component-based-testing-qa-guide', label: 'コンポーネントテスト/QA 完全ガイド', description: 'Jerry Gaoらの名著に基づくコンポーネントテスト、統合、Pact、SCA、Testcontainers、ミューテーションテスト。', category: 'books-practices' },
  { href: '/perfect-software-guide', label: 'Perfect Software 実践ガイド', description: 'Gerald M. Weinbergの名著に基づくテストの限界、情報収集、心理的防衛反応、実践的ベストプラクティス。', category: 'books-practices' },
  { href: '/software-testing-with-generative-ai-guide', label: '生成AIとソフトウェアテスト実践ガイド', description: '生成AIとLLMをテスト業務へ体系的かつ安全に取り入れるための実践ガイド。', category: 'books-practices' },
  { href: '/ai-driven-software-testing-guide', label: 'AI駆動テスト入門ガイド', description: 'Srinivasa Rao Bittla著『AI-Driven Software Testing』に基づく初学者向け解説ガイド。全18章のテーマを整理。', category: 'books-practices' },
  { href: '/testing-ai-confidence-engineering-guide', label: 'Testing AI 完全ガイド', description: '非決定的なAIシステムをどうやって「自信を持って」出荷できる状態にするか。Jason Arbon著に基づく初学者向け解説。', category: 'books-practices' },
  { href: '/beautiful-testing-guide', label: 'Beautiful Testing 完全ガイド', description: 'Beautiful Testingの23章を、TDD・探索的テスト・自動化・AI時代の品質と結ぶ実践ガイド。', category: 'books-practices' },
  { href: '/langgraph-qa-agent-guide', label: 'LangGraph QAエージェント構築ガイド', description: 'LangGraphとNeo4jで自然言語QAエージェントを構築する手順と安全なText-to-Cypher設計。', category: 'books-practices' },
  { href: '/testing-computer-software-guide', label: 'Testing Computer Software 入門ガイド', description: 'テストの基礎・設計技法・自動化戦略から、探索的テスト・バグ報告・実践手順まで学ぶ。', category: 'books-practices' },
  { href: '/working-effectively-with-legacy-code-guide', label: 'Working Effectively with Legacy Code 完全ガイド', description: 'テストのないコードを安全に変更する5ステップ、シーム、SproutとWrapを学ぶ。', category: 'books-practices' },
  { href: '/beyond-legacy-code-guide', label: 'レガシーコードからの脱却 実践ガイド', description: 'Beyond Legacy Codeの9つのプラクティス、CLEANなコード、TDD、継続的統合と4週間の実践ロードマップ。', category: 'books-practices' },
  { href: '/automating-data-quality-monitoring-guide', label: 'データ品質モニタリング自動化ガイド', description: 'Stanley/Schwartz著に基づく、教師なしMLでデータ品質を自動監視する初学者向け解説。', category: 'books-practices' },
  { href: '/software-testing-craftsmans-approach-guide', label: 'Software Testing: A Craftsman’s Approach 入門ガイド', description: 'Jorgensenの名著で境界値分析・同値分割・パスとデータフロー・高度な評価技法を学ぶ。', category: 'books-practices' },
  { href: '/specification-by-example-guide', label: 'Specification by Example 実践ガイド', description: '具体例を中心に仕様を協働で定義し、Three Amigos・Gherkin・生きたドキュメントを実践する。', category: 'books-practices' },
  { href: '/quality-is-free-guide', label: 'Quality Is Free 入門ガイド', description: 'Crosbyの品質の4原則・品質コスト・14ステップ改善・成熟度グリッドをソフトウェア開発へ応用。', category: 'books-practices' },

  { href: '/iso-29119-1-2022-guide', label: 'ISO 29119-1:2022 ガイド', description: '国際テスト規格ISO/IEC/IEEE 29119-1:2022の一般概念、プロセス階層、リスクベースドテストを初学者向けに体系解説。', category: 'iso' },
  { href: '/iec-62304-beginner-guide', label: 'IEC 62304 初学者向けガイド', description: 'IEC 62304の安全クラス、開発・保守・リスク管理、SOUPを解説する既存ガイド。QAチェックリスト付き。', category: 'iso' },
  { href: '/iso-9075-1-guide', label: 'ISO 9075-1 SQL/Framework ガイド', description: 'SQL標準の全体像、Part 1の役割、適合性、SQL:2023・JSON・PGQとQAの活用を段階的に解説。', category: 'iso' },
  { href: '/iso-11179-1-2023-guide', label: 'ISO 11179-1 メタデータレジストリ ガイド', description: '意味と表現の分離、11179ファミリー、登録運用・メタデータ設計とQAへの活用を段階的に解説。', category: 'iso' },
  { href: '/iso-14496-22-guide', label: 'ISO 14496-22 Open Font Format ガイド', description: 'OFFとOpenTypeの関係、フォント構造・描画、第5版の24ビットGID拡張とQA観点を段階的に解説。', category: 'iso' },
  { href: '/iso-19770-5-guide', label: 'ISO 19770-5 IT資産管理の概要と用語 ガイド', description: 'ITAM・SAMの基本用語、19770ファミリー、SWID・ENT・RUMの関係と学習手順を段階的に解説。', category: 'iso' },
  { href: '/iso-23009-1-2026-guide', label: 'ISO 23009-1 MPEG-DASH ガイド', description: 'MPEG-DASH第6版のMPD階層、セグメント、ライブ配信、新機能とQAテスト観点を段階的に解説。', category: 'iso' },
  { href: '/iso-27799-2025-guide', label: 'ISO 27799 医療情報セキュリティ ガイド', description: '医療向け情報セキュリティ管理策、27002との関係、HLT管理策、付録と導入・QA観点を段階的に解説。', category: 'iso' },
  { href: '/iso-30130-guide', label: 'ISO 30130 テストツール能力 ガイド', description: 'テストツールの能力・カテゴリ化・特性化・対応付けと、関連規格・選定評価を段階的に解説。', category: 'iso' },
  { href: '/iso-iec-tr-29138-2-2009-guide', label: 'ISO/IEC TR 29138-2:2009 初学者ガイド', description: 'アクセシビリティ規格インベントリの7分類と、実務での利用方法を学ぶ。', category: 'iso' },
  { href: '/iso-iec-5338-guide', label: 'ISO/IEC 5338 AIライフサイクル ガイド', description: 'AIシステムのライフサイクル、4プロセスグループ、AI固有プロセスと導入手順を段階的に解説。', category: 'iso' },
  { href: '/iso-14496-22-2026-beginner-guide', label: 'ISO 14496-22:2026（OFF第5版）初学者向け解説', description: '2026年7月発行の第5版Open Font Formatをバイナリ構造・表示パイプライン・可変フォントから段階的に解説。', category: 'iso' },
  { href: '/iso-iec-30141-2024-guide', label: 'ISO/IEC 30141:2024 IoT参照アーキテクチャ ガイド', description: 'IoTの6つのビュー、構築パターン、関連規格と設計・開発・QAでの活用を段階的に解説。', category: 'iso' },
  { href: '/iso-iec-ts-30149-2024-guide', label: 'ISO/IEC TS 30149:2024 初学者ガイド', description: 'IoTの信頼に足る性質を、5特性・管理・保証・実務チェックから段階的に学ぶ。', category: 'iso' },
  { href: '/iso-iec-ieee-29119-3-2021-guide', label: 'ISO/IEC/IEEE 29119-3:2021 初学者ガイド', description: 'テスト文書の役割・記載項目・適合とテーラリングを、実務例から段階的に学ぶ。', category: 'iso' },
  { href: '/iso-iec-9075-1-2023-guide', label: 'ISO 9075-1:2023 SQLフレームワーク 初学者ガイド', description: 'SQL標準の全体像・適合性・SQL:2023・実装状況を、図解・FAQ・学習チェックリストで学ぶ。', category: 'iso' },
  { href: '/iso-iec-40500-2025-guide', label: 'ISO/IEC 40500:2025 WCAG 2.2 ガイド', description: 'WCAG 2.2の構造・新規9基準の実装・準拠判断を、図解・コード・QAチェックから段階的に学ぶ。', category: 'iso' },
  { href: '/iec62304-beginner-guide', label: 'IEC 62304 初学者ステップガイド', description: 'IEC 62304の安全クラス、開発・保守・リスク管理・SOUPを解説する追加原稿ガイド。EU/米国/日本の規制対応表と導入手順付き。', category: 'iso' },
  { href: '/iso-19770-1-guide', label: 'ISO/IEC 19770-1:2017 初学者ガイド', description: 'IT資産管理システムの要求事項、PDCA、プロセス領域、3つのティアと段階的導入を学ぶ。', category: 'iso' },
  { href: '/iso-27031-2025-guide', label: 'ISO/IEC 27031:2025 初学者ガイド', description: '事業継続のためのICTの準備（IRBC）のガイダンスとクラウドDR方式の解説。', category: 'iso' },
  { href: '/iso-30173-guide', label: 'ISO/IEC 30173:2023 初学者ガイド', description: 'デジタルツインの概念・用語・システムコンテキスト・関係者と実務活用を学ぶ。', category: 'iso' },
  { href: '/iso-iec-tr-29119-13-guide', label: 'ISO/IEC TR 29119-13 生体認証テストガイド', description: '生体認証の性能指標・全品質特性・リスクベースドテストと29119シリーズの適用を学ぶ。', category: 'iso' },
  { href: '/iso-iec-awi-ts-42119-7-guide', label: 'ISO/IEC AWI TS 42119-7 レッドチーミングガイド', description: 'AIレッドチーミングの用語・リスク・方法論・測定評価・報告・運用とエージェント型AIを学ぶ。', category: 'iso' },
  { href: '/iso-iec-42001-2023-beginner-guide', label: 'ISO/IEC 42001:2023 初学者ガイド', description: 'AIマネジメントシステムの要求事項・附属書の管理策・導入・認証を段階的に学ぶ。', category: 'iso' },
  { href: '/iso-iec-29110-5-1-2-2025-beginner-guide', label: 'ISO/IEC 29110-5-1-2:2025 Basicプロファイルガイド', description: '超小規模組織向けBasicプロファイルのPM・SIプロセス、役割・成果物と導入手順を学ぶ。', category: 'iso' },
  { href: '/iso-iec-2382-15-guide', label: 'ISO/IEC 2382-15:1999 初学者ガイド', description: 'プログラミング言語の共通用語を図解とPython・TypeScript・Go・Rust・C++の例で学ぶ。', category: 'iso' },
  { href: '/iso-33063-fdis-guide', label: 'ISO/IEC FDIS 33063 初学者ガイド', description: 'テストプロセスの能力評価を、規格の関係・能力レベル・評価指標・架空ケースから学ぶ。', category: 'iso' },
  { href: '/iso-iec-42005-2025-beginner-guide', label: 'ISO/IEC 42005:2025 初学者ガイド', description: 'AIシステム影響評価のプロセス・文書化・他規格との連携を、図解と実践例で学ぶ。', category: 'iso' },
  { href: '/iso-29119-2-test-processes-guide', label: 'ISO/IEC/IEEE 29119-2:2021 テストプロセスガイド', description: '組織・マネジメント・動的テストの3層と各プロセスの活動・成果物を、具体例と図解で学ぶ。', category: 'iso' },
  { href: '/iso-29119-4-test-techniques-guide', label: 'ISO/IEC/IEEE 29119-4:2021 テスト技法ガイド', description: '仕様・構造・経験ベースの全20テスト技法とTD1〜TD3、カバレッジ測定を例題と図解で学ぶ。', category: 'iso' },
];

/**
 * 画面に表示するガイド。ビルドの公開範囲が `public` のときは開発環境専用のガイドを除く。
 * 値は next.config.ts がビルド時に埋め込むため、サーバーとクライアントで同じ一覧になる。
 */
export const NAV_ITEMS: readonly NavItem[] = selectVisible(
  ALL_NAV_ITEMS,
  process.env.NEXT_PUBLIC_GUIDE_SCOPE,
);

export const CATEGORY_ORDER: readonly NavCategory[] = [
  'home',
  'foundation',
  'istqb-foundation-ext',
  'istqb-advanced',
  'istqb-specialist',
  'istqb-expert',
  'cicd-devops',
  'tools-frameworks',
  'books-practices',
  'iso',
];

export const CATEGORY_TITLES: Readonly<Record<NavCategory, string>> = {
  'home': 'ホーム',
  'foundation': '基礎テスト手法',
  'istqb-foundation-ext': 'ISTQB Foundation Extension',
  'istqb-advanced': 'ISTQB Advanced',
  'istqb-specialist': 'ISTQB Specialist',
  'istqb-expert': 'ISTQB Expert',
  'cicd-devops': 'CI/CD & DevOps',
  'tools-frameworks': 'テストツール & フレームワーク',
  'books-practices': '名著・実践ガイド',
  'iso': 'ISO 国際規格',
};

/**
 * カテゴリの短縮コード。ISTQB の実際の資格略号をそのまま使うため、
 * ラベルの短縮版ではなく「そのレベルが何の資格体系か」という情報を運ぶ。
 * ガイド index のヒーロー階梯とレベル背骨で表示する。
 */
export const CATEGORY_CODES: Readonly<Record<NavCategory, string>> = {
  'home': 'INDEX',
  'foundation': 'BASE',
  'istqb-foundation-ext': 'CTFL',
  'istqb-advanced': 'CTAL',
  'istqb-specialist': 'CT-*',
  'istqb-expert': 'CTEL',
  'cicd-devops': 'CI/CD',
  'tools-frameworks': 'TOOLS',
  'books-practices': 'BOOKS',
  'iso': 'ISO',
};

/**
 * Organizes navigation items into ordered groups by their category.
 *
 * @param items - The navigation items to group
 * @returns An array of `NavGroup` objects ordered according to `CATEGORY_ORDER`; categories with no matching items are omitted
 */
export function groupByCategory(items: readonly NavItem[]): NavGroup[] {
  const groups: NavGroup[] = [];
  for (const category of CATEGORY_ORDER) {
    const matched = items.filter((item) => item.category === category);
    if (matched.length === 0) continue;
    groups.push({
      category,
      title: CATEGORY_TITLES[category],
      items: matched,
    });
  }
  return groups;
}

/**
 * Tests whether a navigation item matches an incremental search query.
 *
 * ラベル・説明・href スラッグを対象に、前後の空白を除いた小文字化部分一致で判定する。
 * ドロワーと index 画面が同じ絞り込み結果になるよう、両者でこの関数を共用する。
 *
 * @param item - The navigation item to test
 * @param query - The raw search query typed by the user
 * @returns `true` when the query is blank or matches the item
 */
export function matchesQuery(item: NavItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return true;
  const haystack = `${item.label} ${item.description} ${item.href}`.toLowerCase();
  return haystack.includes(needle);
}
