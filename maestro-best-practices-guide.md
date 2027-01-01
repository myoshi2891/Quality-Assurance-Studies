# Maestro ベストプラクティス完全ガイド（初学者向けステップバイステップ）

> **情報基準日**: 2026年12月31日
> **対象バージョン**: Maestro CLI 2.14.0（2026年12月14日公開）／ Maestro Studio 0.9.11
> **対象読者**: モバイルE2Eテストをこれから始めるQAエンジニア・開発者
> **公式サイト**: <https://maestro.dev/> ／ **公式ドキュメント**: <https://docs.maestro.dev/>

本文中の `[S1]` などの番号は、末尾の[参考ソース](#sources)に対応します。

> **サンプルコードの検証範囲**: FlowのYAMLは Maestro CLI 2.14.0 の `check-syntax` で構文を確認しています。実機・エミュレーターでの実行とCIワークフローの実行は未確認です。`id` や文言はご自身のアプリに合わせて置き換えてください。

## 目次

- [Step 0: Maestroを理解する](#step0)
- [Step 1: 環境を準備する](#step1)
- [Step 2: 最初のFlowを動かす](#step2)
- [Step 3: 基本コマンドを覚える](#step3)
- [Step 4: 壊れにくいセレクターを選ぶ](#step4)
- [Step 5: 待機を正しく扱いFlakyを防ぐ](#step5)
- [Step 6: テストの独立性を保つ](#step6)
- [Step 7: 再利用と保守性を高める](#step7)
- [Step 8: ワークスペースを設計する](#step8)
- [Step 9: デバッグとレポート](#step9)
- [Step 10: CI/CDに組み込む](#step10)
- [Step 11: ビジュアルテスト](#step11)
- [Step 12: AIと組み合わせる](#step12)
- [ベストプラクティス早見表](#summary)
- [トラブルシューティング](#troubleshooting)
- [導入ロードマップ](#roadmap)
- [補足: その他のベストプラクティス](#extra)
- [参考ソース](#sources)

---

<a id="step0"></a>

## Step 0: Maestroを理解する

### Maestroとは

Maestroは、モバイル（Android / iOS）とWebの画面操作テストを**YAMLで書く**オープンソースのE2Eテストフレームワークです（Apache 2.0）[S2]。画面の読み込み遅延やタップの失敗といった「不安定さ」を、ツール側で吸収することを設計の中心にしています[S14]。

### まず覚える用語

| 用語 | 意味 |
| --- | --- |
| Flow | 1つのユーザー操作シナリオを書いたYAMLファイル |
| Command | `tapOn` や `assertVisible` などの1操作 |
| Selector | 操作対象の要素を特定する条件（`id`、`text` など） |
| Subflow | 他のFlowから呼び出す共通部品 |
| Workspace | Flow一式と `config.yaml` を置くディレクトリ |
| Maestro Studio | Flowを画面上で作成するデスクトップアプリ |
| Maestro Cloud | クラウド上のデバイスでFlowを実行する有料サービス |

### 動作の仕組み

Maestroはアプリのコードに手を加えず、画面とアクセシビリティ層を通じて操作します[S9]。

```mermaid
flowchart TD
    A["YAMLのFlow"] --> B["Maestro CLI"]
    B --> C["デバイス上のドライバー"]
    C --> D["アクセシビリティ層"]
    D --> E["テスト対象アプリ"]
    E --> F["画面の状態"]
    F --> G{"期待どおりか"}
    G -->|"はい"| H["次のCommandへ"]
    G -->|"いいえ"| I["一定時間まで再確認し、超えたら失敗"]
```

### 対応範囲（重要な制約を含む）

| 対象 | 対応状況 |
| --- | --- |
| Android | エミュレーターと実機の両方に対応 [S9] |
| iOS | 公式サポートは**シミュレーター**。実機は公式のローカル実行対象外 [S9] |
| React Native / Flutter / ネイティブ | 対応 [S9] |
| Web | 対応。CLIに `--headless` などのWeb専用オプションあり [S3] |
| Flutterデスクトップ | 未対応 [S11] |

> **iOS実機テストが必須の案件**では、XCUITestや、実機対応をうたうデバイスクラウドを別途検討してください。

### 他ツールとの使い分け

| ツール | 記述言語 | 向いている場面 |
| --- | --- | --- |
| Maestro | YAML（必要に応じてJavaScript） | 主要なユーザー導線のE2E、QAと開発の共同保守 |
| Appium | 各種プログラミング言語 | 複雑な制御、iOS実機を含む幅広い端末対応 |
| Detox | JavaScript / TypeScript | React Native内部との密な同期が必要な場合 |
| Espresso / XCUITest | Kotlin・Java / Swift | 開発者が持つ高速なコンポーネントUIテスト |

この表は一般的な傾向をまとめたもので、優劣の順位ではありません。

---

<a id="step1"></a>

## Step 1: 環境を準備する

### 1-1. 前提ソフトウェア

| 必要なもの | 補足 |
| --- | --- |
| Java 17以上 | `java -version` で確認 [S2] |
| Android SDK | エミュレーターまたはUSB接続の実機を使う場合 |
| Xcode（macOSのみ） | iOSシミュレーターを使う場合 |

### 1-2. CLIをインストールする

macOS / Linux / Windows（WSL）の場合 [S2]:

```bash
curl -fsSL "https://get.maestro.mobile.dev" | bash
# 今のターミナルでも maestro を使えるようにする（新しいターミナルを開く場合は不要）
export PATH="$PATH:$HOME/.maestro/bin"
maestro --version
```

インストーラーはシェルの設定ファイルに `PATH` を追記しますが、実行中のターミナルには反映されません。`maestro: command not found` と表示されたら、上の `export` を実行するか、新しいターミナルを開いてください。

Homebrewを使う場合:

```bash
brew tap mobile-dev-inc/tap
brew install mobile-dev-inc/tap/maestro
```

Windowsネイティブでは、GitHub Releasesの `maestro.zip` を展開し、`bin` フォルダーを `PATH` に追加します[S18]。

### 1-3. バージョンを固定する

チームとCIでは同じバージョンを使います。インストールスクリプトは指定がないと最新版を取得します[S18]。

```bash
export MAESTRO_VERSION=2.14.0
curl -fsSL "https://get.maestro.mobile.dev" | bash
```

### 1-4. デバイスを用意する

```bash
maestro list-devices
maestro start-device --platform android
maestro start-device --platform ios
```

### 1-5. Maestro Studio（任意）

YAMLに慣れるまでは、デスクトップ版のMaestro Studioで要素を調べながら書くと効率的です。macOS / Windows / Linux版があります[S2]。ただし、Studioのローカル実行は現時点で `config.yaml` に対応していないと案内されています[S5]。チームの正式な実行はCLIで行うと挙動がそろいます。

---

<a id="step2"></a>

## Step 2: 最初のFlowを動かす

### 2-1. サンプルを試す

自分のアプリがまだ用意できない場合は、公式サンプルを取得できます[S3]。

```bash
maestro download-samples
```

### 2-2. 自分のアプリ用のFlowを書く

最初のFlowを実行する前に、テスト対象のアプリをエミュレーター・シミュレーター・実機へ事前にインストールしておきます（`appId` の指定や `launchApp` の呼び出しだけでは、アプリはインストールされません）。

`login_first.yaml` を作成します。`appId` はAndroidのパッケージ名、またはiOSのBundle IDです。

```yaml
appId: com.example.app
name: はじめてのログイン
---
- launchApp:
    clearState: true
- tapOn:
    id: "email_input"
- inputText: "tester@example.com"
- tapOn:
    id: "password_input"
- inputText: "dummy-password"
- hideKeyboard
- tapOn:
    id: "login_button"
- assertVisible: "ホーム"
```

`---` より上が**設定**、下が**操作手順**です。

### 2-3. 実行する

```bash
maestro test login_first.yaml
```

書きながら確認する場合は、継続モードを使うとファイル保存のたびに再実行されます[S3]。

```bash
maestro test --continuous login_first.yaml
```

### 2-4. 良いFlowの3原則

1. **1 Flow = 1シナリオ**にする（例:「ログイン成功」「パスワード誤り」は別ファイル）。
2. 操作の後は必ず**結果を検証**する（`assertVisible` など）。
3. `name` を読むだけで目的が分かるようにする。

---

<a id="step3"></a>

## Step 3: 基本コマンドを覚える

| 分類 | コマンド | 用途 |
| --- | --- | --- |
| 起動 | `launchApp` | アプリを起動（状態消去や権限指定も可能） |
| 起動 | `openLink` | ディープリンクやURLを開く |
| 操作 | `tapOn` | 要素をタップ |
| 操作 | `inputText` | フォーカス中の欄に入力 |
| 操作 | `eraseText` | 入力値を削除 |
| 操作 | `hideKeyboard` | キーボードを閉じる |
| 操作 | `swipe` / `scrollUntilVisible` | スワイプ／表示されるまでスクロール |
| 検証 | `assertVisible` / `assertNotVisible` | 表示／非表示を確認 |
| 待機 | `extendedWaitUntil` | 長い処理を待つ |
| 再利用 | `runFlow` | Subflowを呼び出す |
| ロジック | `runScript` / `evalScript` | JavaScriptを実行 |
| 証跡 | `takeScreenshot` | スクリーンショットを保存 |

画面外の要素は、固定回数のスワイプではなく `scrollUntilVisible` で探します。

```yaml
appId: com.example.app
---
- scrollUntilVisible:
    element:
      id: "terms_agree_button"
    direction: DOWN
    timeout: 20000
- tapOn:
    id: "terms_agree_button"
```

---

<a id="step4"></a>

## Step 4: 壊れにくいセレクターを選ぶ

### 4-1. 選び方の優先順位

```mermaid
flowchart TD
    A["操作したい要素がある"] --> B{"安定したidがあるか"}
    B -->|"ある"| C["idを使う"]
    B -->|"ない"| D{"開発者がidを追加できるか"}
    D -->|"できる"| E["idの追加を依頼する"]
    D -->|"できない"| F{"固定の表示文言があるか"}
    F -->|"ある"| G["textを使う"]
    F -->|"ない"| H["childOfやbelowなどの相対指定"]
    H --> I["最後の手段として座標指定"]
    E --> C
```

| 優先度 | 方法 | 注意点 |
| --- | --- | --- |
| 1 | `id` | 多言語対応や文言変更に強い |
| 2 | `text` | 利用者視点で読みやすいが、文言変更で壊れる |
| 3 | 相対指定（`childOf`、`below` など） | 安定した目印を基準にする |
| 4 | `index` | 並び順が変わると別の要素を操作する |
| 5 | `point`（座標） | 画面サイズで壊れやすい [S7] |

### 4-2. textとidは「正規表現・全体一致」

`text` と `id` はどちらも正規表現として扱われ、**要素の文字列全体**に一致する必要があります[S8] [S19]。

| やりたいこと | 書き方 |
| --- | --- |
| 部分一致 | `".*合計.*"` |
| `$` や括弧を文字として扱う | `"合計 \\(税込\\)"` |
| 可変の数値を含む | `"残り [0-9]+ 件"` |

```yaml
appId: com.example.app
---
- assertVisible: ".*注文が完了しました.*"
- tapOn:
    text: "削除"
    childOf:
      id: "cart_item_0"
```

### 4-3. アプリ側でidを付ける

セレクターの安定性は、**QAと開発者の共同作業**で決まります。

| 技術 | アプリ側の指定 | Flow側 |
| --- | --- | --- |
| React Native | `testID` | `id:` |
| Flutter 3.19以上 | `Semantics(identifier: ...)` | `id:` |
| SwiftUI / UIKit | `accessibilityIdentifier` | `id:` |
| Android View | リソースID | `id:` |
| Jetpack Compose | `testTag` と `testTagsAsResourceId` の有効化 | `id:` |

React Nativeの例:

```tsx
<Pressable testID="login_button" onPress={onLogin}>
  <Text>ログイン</Text>
</Pressable>
```

Flutterでは、ウィジェットの `Key` はMaestroから見えないため、`Semantics` を使います[S11]。

```dart
Semantics(
  identifier: 'login_button',
  child: ElevatedButton(onPressed: onLogin, child: const Text('ログイン')),
)
```

命名は `画面_役割_種類`（例: `login_email_input`）のように、チームで規約を決めておくと重複を防げます。

---

<a id="step5"></a>

## Step 5: 待機を正しく扱いFlakyを防ぐ

**Flaky**とは、コードを変えていないのに成功したり失敗したりする状態です。

### 5-1. 待機方法の選び方

Maestroは `assertVisible` などで自動的に待つため、固定時間の待機は避けます[S6]。

```mermaid
flowchart TD
    A["何かを待ちたい"] --> B{"数秒以内に終わるか"}
    B -->|"はい"| C["assertVisible か assertNotVisible"]
    B -->|"いいえ"| D{"待つ対象が要素か"}
    D -->|"はい"| E["extendedWaitUntil"]
    D -->|"アニメーション"| F["waitForAnimationToEnd"]
```

```yaml
appId: com.example.app
---
- tapOn:
    id: "pay_button"
- extendedWaitUntil:
    visible: "お支払いが完了しました"
    timeout: 30000
- tapOn:
    id: "open_detail_button"
- waitForAnimationToEnd:
    timeout: 5000
```

`extendedWaitUntil` は条件を満たした時点で次へ進むため、`timeout` を長くしても成功時は遅くなりません[S6]。

### 5-2. 出たり出なかったりする画面への対処

```yaml
appId: com.example.app
---
- runFlow:
    when:
      visible: "お知らせ"
    commands:
      - tapOn: "閉じる"
- tapOn:
    text: "あとで"
    optional: true
    label: レビュー依頼ダイアログを閉じる（表示された場合のみ）
```

`optional: true` を付けると、失敗しても警告扱いで先へ進みます[S12]。**本来検証したい操作には付けないでください。** 不具合を見逃します。

### 5-3. retryは最後の手段

`retry` はブロックを再実行します。`maxRetries` は0〜3です[S20]。

```yaml
appId: com.example.app
---
- retry:
    maxRetries: 2
    commands:
      - tapOn:
          id: "reload_button"
      - assertVisible:
          id: "news_list"
```

注文や送金のような**副作用のある操作**は、二重実行になるため `retry` で囲まないでください。

---

<a id="step6"></a>

## Step 6: テストの独立性を保つ

Maestroは既定でFlowの実行順を保証しません。これは各Flowを独立させるための意図的な仕様です[S13]。

### 6-1. 開始状態を毎回そろえる

> **警告（`clearKeychain` の影響範囲）**: `clearKeychain` はテスト対象アプリだけでなく、そのシミュレーター上の**すべてのアプリ**のキーチェーンデータをリセットします。テスト専用のシミュレーターでのみ使用してください。影響を受けたシミュレーターのデータは、シミュレーターを作り直すことで元に戻せます。

```yaml
appId: com.example.app
---
- launchApp:
    clearState: true
    clearKeychain: true
    permissions:
      all: deny
```

| 指定 | 効果 |
| --- | --- |
| `clearState` | アプリのデータを消去して起動 |
| `clearKeychain` | iOSシミュレーター上の全アプリのキーチェーンを消去 |
| `permissions` | 権限ダイアログの状態を事前に指定 |

### 6-2. 前提データはAPIで作る

毎回UIで会員登録すると遅く、壊れやすくなります。テスト用APIがある場合は、JavaScriptで準備します。

`scripts/create-user.js`:

```javascript
const res = http.post(`${API_URL}/test-users`, {
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ plan: 'free' }),
})
if (!res.ok) throw new Error('テストユーザー作成に失敗: ' + res.status)
output.user = json(res.body)
```

Flow側:

```yaml
appId: com.example.app
---
- runScript:
    file: ../scripts/create-user.js
    env:
      API_URL: ${MAESTRO_API_URL}
- launchApp:
    clearState: true
- tapOn:
    id: "email_input"
- inputText: ${output.user.email}
```

### 6-3. ディープリンクで目的の画面へ直行する

```yaml
appId: com.example.app
---
- launchApp
- openLink: "myapp://products/42"
- assertVisible:
    id: "product_detail_title"
```

ログイン画面そのもののテストは1本用意し、他のFlowは近道を使うと実行時間を短縮できます。

---

<a id="step7"></a>

## Step 7: 再利用と保守性を高める

### 7-1. Subflowに切り出す

`subflows/login.yaml`:

```yaml
appId: com.example.app
---
- tapOn:
    id: "email_input"
- inputText: ${EMAIL}
- tapOn:
    id: "password_input"
- inputText: ${PASSWORD}
- hideKeyboard
- tapOn:
    id: "login_button"
```

呼び出し側:

```yaml
appId: com.example.app
name: ログイン成功
tags:
  - smoke
---
- launchApp:
    clearState: true
- runFlow:
    file: ../subflows/login.yaml
    env:
      EMAIL: "tester@example.com"
      PASSWORD: ${MAESTRO_PASSWORD}
- assertVisible:
    id: "home_header"
```

### 7-2. 秘密情報はコードに書かない

| 方法 | 使い方 |
| --- | --- |
| `-e` オプション | `maestro test -e USERNAME=tester .maestro/` [S3] |
| `MAESTRO_` で始まる環境変数 | シェルやCIのシークレットから設定すると、Flowから参照できる |
| 既定値 | `${USERNAME \|\| "guest"}` のように書く [S21] |

### 7-3. 共通の前後処理はHooks

`onFlowStart` はFlowの開始前、`onFlowComplete` は終了後に実行されます[S22]。

```yaml
appId: com.example.app
onFlowStart:
  - runFlow: ../subflows/reset.yaml
onFlowComplete:
  - takeScreenshot: flow-end
---
- assertVisible:
    id: "home_header"
```

### 7-4. Page Object Model（POM）

同じ `id` が多くのFlowに散らばり始めたら、公式が紹介するPOMを検討します。セレクターをJavaScriptの `output` オブジェクトに集約する方法です[S10]。

`elements/login.js`:

```javascript
output.login = {
  email: 'email_input',
  password: 'password_input',
  submit: 'login_button',
}
```

```yaml
appId: com.example.app
---
- runScript: ../elements/login.js
- tapOn:
    id: ${output.login.email}
- inputText: ${MAESTRO_EMAIL}
- tapOn:
    id: ${output.login.submit}
```

| 方式 | 利点 | 欠点 | 目安 |
| --- | --- | --- | --- |
| 直接指定 | 読みやすい | 変更時の修正箇所が多い | 導入初期 |
| POM | 修正が1か所で済む | 間接参照で少し読みにくい | 同じ要素を何本ものFlowで使う場合 |

### 7-5. OS差分の吸収

```yaml
appId: com.example.app
---
- runFlow:
    when:
      platform: Android
    commands:
      - back
- runFlow:
    when:
      platform: iOS
    commands:
      - tapOn:
          id: "nav_back_button"
```

---

<a id="step8"></a>

## Step 8: ワークスペースを設計する

### 8-1. 推奨ディレクトリ構成

ワークスペースは `.maestro/` にまとめるのが一般的です[S5]。

| パス | 置くもの |
| --- | --- |
| `.maestro/config.yaml` | 実行対象、タグ、順序などの設定 |
| `.maestro/flows/` | 単独で実行できるテストFlow |
| `.maestro/subflows/` | ログインなどの共通部品 |
| `.maestro/elements/` | POMのセレクター定義 |
| `.maestro/scripts/` | データ準備などのJavaScript |
| `.maestro/baselines/` | ビジュアルテストの基準画像 |

### 8-2. config.yaml

```yaml
flows:
  - "flows/**"
excludeTags:
  - flaky
testOutputDir: build/maestro-results
```

`flows` で対象を絞ると、Subflowが単独テストとして実行されるのを防げます。設定項目の一覧は公式リファレンスを参照してください[S4]。

### 8-3. タグ戦略

| タグ | 目的 | 実行タイミングの例 |
| --- | --- | --- |
| `smoke` | 最重要導線の確認（数分以内） | すべてのPull Request |
| `regression` | 全体の回帰確認 | mainへのマージ後、夜間 |
| `flaky` | 不安定なFlowの隔離 | 通常は除外し、担当者を決めて修正 |

```bash
maestro test --include-tags=smoke .maestro/
maestro test --config=.maestro/ci-config.yaml .maestro/
```

### 8-4. 実行順の指定は例外扱い

順序が本当に必要な場合だけ `executionOrder` を使います[S13]。

```yaml
executionOrder:
  continueOnFailure: false
  flowsOrder:
    - signup
    - onboarding
```

`continueOnFailure` の既定値は `true` です[S13]。前提が崩れたら止めたい場合は `false` にします。単に準備が必要なだけなら、`runFlow` で各Flow内に含めるほうが独立性を保てます。

---

<a id="step9"></a>

## Step 9: デバッグとレポート

### 9-1. 実行前に構文チェック

2.13.0以降の `check-syntax` は、複数ファイルをまとめて検査し、参照ファイルの有無も確認します。JSON出力に対応し、終了コードは `0`（問題なし）、`1`（問題あり）、`2`（使い方や読込エラー）です[S23]。

```bash
maestro check-syntax .maestro/flows/*.yaml .maestro/subflows/*.yaml
maestro check-syntax --format json .maestro/flows/*.yaml
```

### 9-2. 失敗したときの調査順序

```mermaid
flowchart TD
    A["Flowが失敗"] --> B["失敗したCommandとスクリーンショットを確認"]
    B --> C{"目的の画面が出ているか"}
    C -->|"出ていない"| D["前の手順、テストデータ、APIを確認"]
    C -->|"出ている"| E{"要素は階層に存在するか"}
    E -->|"存在しない"| F["アクセシビリティ設定とidを確認"]
    E -->|"存在する"| G["セレクターの全体一致と待機時間を確認"]
    D --> H["原因を修正して複数回実行"]
    F --> H
    G --> H
```

画面の要素階層は、Maestro StudioやMCPの `inspect_screen` で調べられます[S15]。

### 9-3. ログ・動画・レポート

```bash
maestro --verbose test --debug-output=./debug login_first.yaml
maestro record login_first.yaml
maestro test --format=junit --output=report.xml .maestro/
maestro test --format=html --output=report.html .maestro/
```

| 出力 | 主な用途 |
| --- | --- |
| JUnit XML | CIでの結果集計 |
| HTML | 人が読む結果共有 |
| `--test-output-dir` | スクリーンショットなど成果物の保存先指定 [S3] |
| `maestro record` | 再現手順の動画共有 [S23] |

---

<a id="step10"></a>

## Step 10: CI/CDに組み込む

### 10-1. 全体の流れ

```mermaid
flowchart TD
    A["Pull Request作成"] --> B["構文チェック"]
    B --> C["テスト用アプリをビルド"]
    C --> D["エミュレーター起動"]
    D --> E["smokeタグを実行"]
    E --> F{"成功したか"}
    F -->|"はい"| G["レビューとマージ"]
    F -->|"いいえ"| H["レポートと画像を確認して修正"]
    G --> I["夜間にregressionを実行"]
```

### 10-2. GitHub Actionsの例（Android）

`.github/workflows/maestro.yml` の例です。プロジェクトに合わせて、APIレベル、ビルドコマンド、APKのパスを調整してください。

```yaml
name: Maestro E2E
on:
  pull_request:

jobs:
  android-smoke:
    runs-on: ubuntu-latest
    env:
      MAESTRO_VERSION: 2.14.0
      MAESTRO_DRIVER_STARTUP_TIMEOUT: 180000
      MAESTRO_PASSWORD: ${{ secrets.E2E_PASSWORD }}
    steps:
      - uses: actions/checkout@v6

      - uses: actions/setup-java@v5
        with:
          distribution: temurin
          java-version: "17"

      - name: Enable KVM
        run: |
          echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
          sudo udevadm control --reload-rules
          sudo udevadm trigger --name-match=kvm

      - name: Install Maestro
        run: |
          curl -fsSL "https://get.maestro.mobile.dev" | bash
          echo "$HOME/.maestro/bin" >> "$GITHUB_PATH"

      - name: Build app
        run: ./gradlew assembleDebug

      - name: Run smoke flows
        uses: reactivecircus/android-emulator-runner@v2
        with:
          api-level: 34
          target: google_apis
          arch: x86_64
          script: |
            adb install app/build/outputs/apk/debug/app-debug.apk
            maestro test --include-tags=smoke --format=junit --output=report.xml --test-output-dir=maestro-results .maestro/

      - uses: actions/upload-artifact@v7
        if: always()
        with:
          name: maestro-results
          path: |
            report.xml
            maestro-results
```

| ポイント | 理由 |
| --- | --- |
| バージョン固定 | 前日の更新で突然失敗するのを防ぐ [S18] |
| `MAESTRO_DRIVER_STARTUP_TIMEOUT` | 起動が遅いCI環境での誤検知を減らす [S24] |
| `if: always()` | 失敗時こそ成果物が必要 [S24] |
| 秘密情報はSecrets | ログやリポジトリへの漏えいを防ぐ |

> **フォークとDependabotのPull Requestに注意**: これらの `pull_request` の実行には、ActionsのSecretsが渡されません[S28]。上の例では `MAESTRO_PASSWORD` が空になり、ログインが必要なFlowは失敗します。同じリポジトリのブランチから人が作成したPull Requestには影響しません。

対処は次のどちらかです。

- フォークとDependabotでは、ログインが不要なFlowだけを、Secretsを使わない別のジョブで実行する
- Secretsを使うジョブを、次の条件で同じリポジトリのPull Requestに限定する

```yaml
jobs:
  android-smoke:
    # Dependabotのブランチは同じリポジトリにあるため、フォークの判定とは別に除外する
    if: github.event.pull_request.head.repo.full_name == github.repository && github.actor != 'dependabot[bot]'
```

Secretsを渡す目的で、トリガーを `pull_request_target` に変えないでください。フォークのコードをビルドや実行すると、信頼できないコードにSecretsと書き込み権限を渡すことになります。

iOSはシミュレーターを使うためmacOSランナーが必要です。

### 10-3. 並列実行（シャーディング）

接続済みの複数デバイスに分散できます[S3]。

```bash
maestro test --shard-split=3 .maestro/
maestro test --shard-all=2 .maestro/
```

| オプション | 動作 |
| --- | --- |
| `--shard-split=N` | テストをN台に分割して時間を短縮 |
| `--shard-all=N` | 全テストをN台それぞれで実行 |

並列化の前に、**同じテストアカウントやデータを複数のFlowで共有していないか**を確認してください。

### 10-4. Maestro Cloud

```bash
export MAESTRO_CLOUD_API_KEY="CIのシークレットから設定"
maestro cloud --project-id="YOUR_PROJECT_ID" --app-file=app.apk --flows=.maestro/
```

2.12.0以降は `--priority=low|normal|high` でキューの優先度を指定できます[S3]。

> **2.14.0の互換性に注意**: `maestro login` がトークンを表示しなくなりました。`TOKEN=$(maestro login)` のようなスクリプトは動かないため、`MAESTRO_CLOUD_API_KEY` を使います[S1]。

---

<a id="step11"></a>

## Step 11: ビジュアルテスト

### 11-1. assertScreenshot

保存した基準画像と現在の画面を比較します。一致率の既定のしきい値は95%で、`cropOn` により比較範囲を絞れます[S25] [S26]。

基準画像を作るFlow（別画面から単独で実行しても動作するよう、アプリ起動と対象画面への遷移を含めます）:

```yaml
appId: com.example.app
---
- launchApp:
    clearState: true
- runFlow:
    file: ../subflows/login.yaml
    env:
      EMAIL: "tester@example.com"
      PASSWORD: ${MAESTRO_PASSWORD}
- assertVisible:
    id: "home_header"
- takeScreenshot:
    path: home_header
    cropOn:
      id: "home_header"
```

生成された画像を人が確認してから `baselines/` に置き、Gitで管理します。

比較するFlow:

```yaml
appId: com.example.app
---
- launchApp:
    clearState: true
- runFlow:
    file: ../subflows/login.yaml
    env:
      EMAIL: "tester@example.com"
      PASSWORD: ${MAESTRO_PASSWORD}
- assertVisible:
    id: "home_header"
- assertScreenshot:
    path: ../baselines/home_header.png
    cropOn:
      id: "home_header"
    thresholdPercentage: 98
```

| ベストプラクティス | 理由 |
| --- | --- |
| `cropOn` で安定した領域に限定 | 時刻や広告などの差分を避ける |
| 端末とOSを固定 | 解像度が違うと比較に失敗する |
| 基準画像の更新はレビュー対象 | 不具合を正解として登録しないため |

### 11-2. ダークモード

2.9.0以降は、1つのFlow内で外観を切り替えて確認できます[S27]。

```yaml
appId: com.example.app
---
- toggleDarkMode
- assertVisible:
    id: "home_header"
- toggleDarkMode
```

切り替え後の状態確認には `assertDarkMode` / `assertLightMode`、指定切り替えには `setDarkMode` も用意されています[S27]。

---

<a id="step12"></a>

## Step 12: AIと組み合わせる

### 12-1. Maestro MCP

MCPサーバーはCLIに同梱されており、AIコーディングエージェントが画面確認やFlow実行を行えます[S15]。

```bash
# Claude Code
claude mcp add maestro -- maestro mcp

# Codex CLI
codex mcp add maestro -- maestro mcp

# Gemini CLI
gemini mcp add maestro maestro mcp
```

Cursorなどは設定ファイルに追加します[S15]。

```json
{
  "mcpServers": {
    "maestro": {
      "command": "maestro",
      "args": ["mcp"]
    }
  }
}
```

主なツール[S15]:

| ツール | 役割 |
| --- | --- |
| `inspect_screen` | 現在の画面の要素階層を取得 |
| `take_screenshot` | 画面を撮影 |
| `run` | Flowを実行（構文も検証） |
| `cheat_sheet` | 構文とベストプラクティスを参照 |
| `run_on_cloud` | Maestro Cloudで実行（認証が必要） |
| `open_maestro_viewer` | 操作の様子を表示するViewerを開く |

### 12-2. 推奨ワークフロー

```mermaid
flowchart TD
    A["人がテスト観点と期待結果を決める"] --> B["エージェントが画面を調査"]
    B --> C["エージェントがFlowを下書き"]
    C --> D["実機またはエミュレーターで実行"]
    D --> E["人が差分とassertをレビュー"]
    E --> F{"期待結果を正しく検証しているか"}
    F -->|"いいえ"| A
    F -->|"はい"| G["Gitに登録しCIで固定のFlowを実行"]
```

AIには**下書きと調査**を任せ、CIでは**レビュー済みの固定Flow**を実行するのが安全です。

依頼文の例:

```text
Maestro MCPでログイン画面を調査し、次の条件を満たすFlowを作ってください。
- idセレクターを優先し、座標指定は使わない
- 成功ケースと、パスワード誤りのケースを別ファイルにする
- 各ケースの最後に期待結果をassertする
- 固定時間の待機やoptionalで失敗を隠さない
実行して結果を報告してください。
```

### 12-3. AIアサーション（実験的機能）

`assertWithAI` は自然言語で画面を検証し、`assertNoDefectsWithAI` は文字切れや重なりなどを調べます。どちらも実験的機能で、**`optional` の既定値は `true`** です[S16] [S17]。つまり、そのままでは失敗してもFlowは止まりません。

```yaml
appId: com.example.app
---
- assertNoDefectsWithAI
- assertWithAI:
    assertion: "画面に6桁の認証コード入力欄が表示されている"
    optional: false
```

| 使い方の指針 | 内容 |
| --- | --- |
| 通常の検証を優先 | `assertVisible` で書けるものはAIに任せない |
| 合否に使う場合 | `optional: false` を明示し、結果の安定性を事前に確認。CLI 2.14.0ではスイート実行経路でAPIキーが渡されない制約があるため、合否に関わるFlowは `--format=junit` や `--format=html` を付けずに1本ずつ個別に実行する |
| データの取り扱い | 画面がLLMへ送信されるため、本番の個人情報を映さない |

> **CLI 2.14.0のスイート実行の制約**: `.maestro/` のようなディレクトリを指定して複数のFlowをまとめて実行した場合に加え、単一のFlowファイルを指定した場合でも `--format=junit` や `--format=html` を付けるとスイートとして実行されます。その結果、APIキーが各Flowに渡されず、`optional: false` を指定したAIアサーションが `CloudApiKeyNotAvailable` で失敗します。合否判定に使うFlowは、どちらのレポート形式も指定せず、1本ずつ個別に実行してください。

利用にはAI機能の設定が必要です。最新の条件は公式ドキュメントで確認してください。

---

<a id="summary"></a>

## ベストプラクティス早見表

| 分野 | 推奨 | 避ける |
| --- | --- | --- |
| 設計 | 1 Flow 1シナリオ | 全機能を1本に詰め込む |
| セレクター | `id` を整備する | 座標や `index` に頼る |
| 待機 | `assertVisible` / `extendedWaitUntil` | 固定時間の待機 |
| 状態 | `clearState` とAPIでのデータ準備 | 前のFlowの結果に依存 |
| 安定化 | 原因を調べて直す | `retry` や `optional` で隠す |
| 再利用 | Subflowと環境変数 | コピー＆ペースト |
| 秘密情報 | CIのSecrets | YAMLへの直書き |
| 実行 | バージョン固定、タグで分割 | 常に最新版、常に全件 |
| 成果物 | 失敗時も必ず保存 | 成功時のみ保存 |
| AI | 人がレビューして固定化 | AIの結果を無確認で合否判定 |

---

<a id="troubleshooting"></a>

## トラブルシューティング

| 症状 | 主な原因 | 対処 |
| --- | --- | --- |
| 要素が見つからない | 部分文字列だけを指定している | `.*` を使うか完全な文言にする |
| 要素が見つからない | idがアクセシビリティ層に出ていない | `testID` や `Semantics` を確認 |
| 括弧や `$` を含む文言で失敗 | 正規表現の特殊文字 | バックスラッシュでエスケープ |
| CIだけ開始直後に失敗 | ドライバー起動が間に合わない | `MAESTRO_DRIVER_STARTUP_TIMEOUT` を延長 |
| たまに失敗する | データ共有、通信遅延、アニメーション | 独立性を確保し、適切な待機に変更 |
| WebViewの文言が読めない | 要素階層の取得方式 | 2.14.0へ更新し、必要に応じて `androidWebViewHierarchy: devtools` を設定 [S1] |
| AIアサートが失敗しても成功扱い | `optional` の既定が `true` | `optional: false` を指定 |
| MCPが起動しない | `PATH` や `JAVA_HOME` | 設定にフルパスと `JAVA_HOME` を指定 [S15] |

---

<a id="roadmap"></a>

## 導入ロードマップ

```mermaid
flowchart TD
    A["第1週: 導入と最初のFlow"] --> B["第2週: id整備と主要導線3本"]
    B --> C["第3週: Subflow化とタグ付け"]
    C --> D["第4週: Pull RequestでCI実行"]
    D --> E["継続: 失敗率の計測と改善"]
```

| 段階 | 完了の目安 |
| --- | --- |
| 導入 | 全員の端末で同じバージョンのFlowが動く |
| 整備 | 主要導線の要素に `id` がある |
| 構造化 | ログインなどが1か所にまとまっている |
| CI | `smoke` がPull Requestで自動実行される |
| 改善 | 不安定なFlowに担当者と期限がある |

週数は一例です。チームの規模に合わせて調整してください。

---

<a id="extra"></a>

## 補足: その他のベストプラクティス

| 実践 | 内容 | 根拠URL |
| --- | --- | --- |
| E2Eは重要導線に絞る | React Nativeで著名なInfinite Redは、テストは多すぎず統合寄りにという考え方（Guillermo Rauch氏の言葉が基）を示し、MaestroをIgniteの標準E2Eにしている | <https://docs.infinite.red/ignite-cli/concept/Testing/> ／ <https://docs.infinite.red/ignite-cli/boilerplate/maestro> |
| ネイティブビルドを毎回しない | Infinite RedのTyler Williams氏は、Expo FingerprintとEAS Updateを組み合わせてPR時のCIを高速化する方法を解説 | <https://expo.dev/blog/use-expo-ship-faster> |
| ExpoならWorkflowsの専用ジョブ | `type: maestro` のジョブでビルド済みアプリにFlowを実行できる（参照した版ではアルファ扱い） | <https://docs.expo.dev/tutorial/cicd/e2e-tests/> |
| Igniteの実例を読む | Maestro公式ブログに掲載された、Igniteアプリでの導入解説 | <https://www.maestro.dev/blog/efficient-react-native-ui-testing-with-maestro-and-ignite> |
| 不安定さを前提に設計する | 共同創業者Leland Takamine氏が、Maestroの設計思想を解説 | <https://maestro.dev/blog/introducing-maestro-painless-mobile-ui-automation> |
| CIだけの失敗は広く疑う | WebViewや認証が絡むと、失敗箇所と原因が離れることがあるという実体験 | <https://medium.com/@_.sirsha/why-my-react-native-e2e-tests-passed-locally-but-failed-in-expo-cloud-87c761e322a2> |
| 代替手法も比較する | CallstackがAIエージェント型のモバイルテスト手法を解説（Maestroとの比較記事への案内もある） | <https://www.callstack.com/blog/agentic-mobile-testing-with-e2e-and-agent-device> |
| 更新情報を追う | リリースが頻繁なため、月1回は変更履歴を確認する | <https://maestro.dev/blog/changelog> |

### このガイド独自の提案（公式の規定ではありません）

| 提案 | 内容 |
| --- | --- |
| 安定性の基準 | 新しいFlowは、CIに入れる前に10回連続で成功することを確認する |
| 指標 | 失敗率、実行時間、隔離中のFlow数を定期的に記録する |
| レビュー観点 | 「assertがあるか」「単独で実行できるか」「失敗を隠していないか」 |

---

<a id="sources"></a>

## 参考ソース

ウェブ上の情報は更新されるため、利用時点の内容を確認してください。

| 番号 | 種類 | 内容 | URL |
| --- | --- | --- | --- |
| S1 | 公式 | 変更履歴（2.14.0まで） | <https://maestro.dev/blog/changelog> |
| S2 | 公式 | GitHubリポジトリとREADME | <https://github.com/mobile-dev-inc/Maestro> |
| S3 | 公式 | CLIコマンドとオプション | <https://docs.maestro.dev/maestro-cli/maestro-cli-commands-and-options.md> |
| S4 | 公式 | ワークスペース設定リファレンス | <https://docs.maestro.dev/reference/workspace-configuration> |
| S5 | 公式 | プロジェクト設定 | <https://docs.maestro.dev/maestro-flows/workspace-management/project-configuration> |
| S6 | 公式 | 待機コマンド | <https://docs.maestro.dev/maestro-flows/flow-control-and-logic/wait-commands> |
| S7 | 公式 | tapOn | <https://docs.maestro.dev/reference/tap-on-view> |
| S8 | 公式 | セレクター | <https://docs.maestro.dev/api-reference/selectors> |
| S9 | 公式 | 対応プラットフォーム | <https://docs.maestro.dev/get-started/supported-platform> |
| S10 | 公式 | Page Object Model | <https://docs.maestro.dev/examples/recipes/implementing-the-page-object-model-pom> |
| S11 | 公式 | Flutter対応 | <https://docs.maestro.dev/get-started/supported-platform/flutter> |
| S12 | 公式 | labelとoptional | <https://docs.maestro.dev/maestro-flows/flow-control-and-logic/labeling-and-error-handling> |
| S13 | 公式 | 順次実行 | <https://docs.maestro.dev/maestro-flows/workspace-management/sequential-execution> |
| S14 | 公式ブログ | Leland Takamine氏による紹介記事 | <https://maestro.dev/blog/introducing-maestro-painless-mobile-ui-automation> |
| S15 | 公式 | Maestro MCP | <https://docs.maestro.dev/get-started/maestro-mcp> |
| S16 | 公式 | assertWithAI | <https://docs.maestro.dev/reference/commands-available/assertwithai> |
| S17 | 公式 | assertNoDefectsWithAI | <https://docs.maestro.dev/reference/commands-available/assertnodefectswithai> |
| S18 | 第三者 | TestingBot講座: インストール | <https://testingbot.com/resources/courses/maestro/install-and-first-flow> |
| S19 | 第三者 | TestingBot講座: セレクター | <https://testingbot.com/resources/courses/maestro/selectors-and-commands> |
| S20 | 公式 | retry | <https://docs.maestro.dev/api-reference/commands/retry> |
| S21 | 第三者 | TestingBot講座: フロー制御 | <https://testingbot.com/resources/courses/maestro/flow-control-and-javascript> |
| S22 | 公式 | Hooks | <https://docs.maestro.dev/flows/flow-control-and-logic/hooks> |
| S23 | 公式ブログ | CLI 2.13.0 | <https://maestro.dev/blog/maestro-cli-2-13-0> |
| S24 | 第三者 | TestingBot講座: CI | <https://testingbot.com/resources/courses/maestro/ci-pipelines> |
| S25 | 公式 | assertScreenshot | <https://docs.maestro.dev/reference/commands-available/assertscreenshot> |
| S26 | 公式ブログ | ビジュアルテストの紹介 | <https://maestro.dev/blog/visual-testing> |
| S27 | 公式 | 変更履歴の2.9.0（ダークモード） | <https://maestro.dev/blog/changelog> |
| S28 | GitHub公式 | ワークフローを起動するイベント（フォークとDependabotのPull Requestの制限） | <https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows> |
