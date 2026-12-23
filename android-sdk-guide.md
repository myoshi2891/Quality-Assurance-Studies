# Android 最新 SDK 完全ガイド（初学者向け・2026年12月3日時点）

(最終更新日: 2026-12-23)

> **このガイドの目的**
> Android の「最新 SDK」とは何か、いま何が最新なのか、アプリ開発者は何をすればよいのかを、ステップバイステップで理解できるようにします。
>
> **調査基準日**: 2026年12月3日
> **調査方法**: 指定された3つの公式ページを取得して内容を確認し、あわせて Android Developers Blog・公式ドキュメント・信頼性の高い専門メディアを Web 検索で確認しました。
> **表記ルール**: 図解は Mermaid と Markdown の表のみを使用し、ASCII アートは使用していません。

---

## 目次

1. [30秒でわかる要点](#1-30秒でわかる要点)
2. [そもそも Android SDK とは](#2-そもそも-android-sdk-とは)
3. [3つのバージョン番号を理解する](#3-3つのバージョン番号を理解する)
4. [最新状況ダッシュボード](#4-最新状況ダッシュボード)
5. [Android 17（API レベル 37）を詳しく知る](#5-android-17api-レベル-37を詳しく知る)
6. [Google Play のターゲット API 要件](#6-google-play-のターゲット-api-要件)
7. [SDK Platform-Tools 37.0.x と adb](#7-sdk-platform-tools-370x-と-adb)
8. [SDK Platform リリースノートの読み方と注意点](#8-sdk-platform-リリースノートの読み方と注意点)
9. [Android Management API（AMAPI）SDK](#9-android-management-apiamapisdk)
10. [開発環境の最新状況](#10-開発環境の最新状況)
11. [ハンズオン: Android 17 に対応する8ステップ](#11-ハンズオン-android-17-に対応する8ステップ)
12. [QA 観点チェックリスト](#12-qa-観点チェックリスト)
13. [よくある落とし穴 FAQ](#13-よくある落とし穴-faq)
14. [調査の限界と未確認事項](#14-調査の限界と未確認事項)
15. [参照ソース一覧](#15-参照ソース一覧)

---

## 1. 30秒でわかる要点

| 項目 | 内容 | 根拠 |
|---|---|---|
| 最新のメジャー版 Android | **Android 17（API レベル 37）**。2026年6月16日に正式リリース | Android Developers Blog |
| 最新の四半期更新（QPR） | **Android 17 QPR2**（マイナー SDK リリースを含む）が **2026年11月10日**に Pixel 向け安定版として配信開始（QPR1 は 2026年9月15日に配信済み） | 公式リリースノート／専門メディア報道 |
| 最新の Platform-Tools | **37.0.3（2026年11月）** | 指定URL（platform-tools） |
| 最新の AMAPI SDK | **1.10.0（2026年11月19日）** | 指定URL（AMAPI SDK） |
| Google Play の現行ターゲット要件 | 新規アプリ・更新ともに **API 36 以上**（2026年8月31日〜） | Play Console ヘルプ |
| 大画面の大きな変更 | API 37 を対象にするアプリは、大画面（sw 600dp 以上）で向き固定やサイズ変更不可の指定が**無効化される** | Android Developers Blog |
| Jetpack Compose | 2026年8月リリース（1.12）で compileSdk が **37** に引き上げ。AGP **9.1.1 以上**が必要 | Android Developers Blog |

> **初学者への最重要メッセージ**
> 「最新 SDK を入れる」ことと「アプリの動作を最新 OS 向けに切り替える（targetSdk を上げる）」ことは**別の作業**です。まずは前者から始め、後者は十分にテストしてから行います。

---

## 2. そもそも Android SDK とは

Android SDK（Software Development Kit）は、Android アプリをビルド・実行・デバッグするための**道具箱**です。道具箱の中身は複数のパッケージに分かれており、それぞれ更新タイミングが異なります。

### 2-1. 主要パッケージの役割

| パッケージ | 役割 | 例え | 更新の特徴 |
|---|---|---|---|
| **SDK Platform** | 各 Android バージョンの API 本体。アプリをコンパイルするために必要 | 辞書（その版で使える単語集） | Android のバージョンごと |
| **System Image** | エミュレータで Android を動かすための OS イメージ | 練習用の本物そっくりの端末 | 随時更新 |
| **Build-Tools** | APK や AAB を組み立てる道具（aapt2、d8、apksigner など） | 組み立て工具 | 単独で更新 |
| **Platform-Tools** | 端末と対話するコマンド（**adb**、**fastboot**） | 端末との通訳 | 単独で更新（後方互換あり） |
| **Command-line Tools** | sdkmanager、avdmanager などの管理コマンド | 道具箱の管理人 | 単独で更新 |
| **Emulator** | 仮想端末アプリ本体 | 練習用端末の電源と画面 | 単独で更新 |

### 2-2. 全体の関係図

```mermaid
flowchart LR
    SM["SDK Manager<br/>Android Studio または sdkmanager"]
    SM --> PL["SDK Platform<br/>API を提供"]
    SM --> BT["Build-Tools<br/>ビルド道具"]
    SM --> PT["Platform-Tools<br/>adb と fastboot"]
    SM --> CT["Command-line Tools<br/>管理コマンド"]
    SM --> EM["Emulator と System Image<br/>仮想端末"]

    PL --> BUILD["ビルド<br/>Gradle と AGP"]
    BT --> BUILD
    BUILD --> APK["APK"]
    BUILD --> AAB["AAB<br/>配布用バンドル"]
    AAB -->|"bundletool 等で<br/>APK に変換"| APK
    APK -->|"直接インストール"| PT
    PT --> DEV["実機またはエミュレータ"]
    EM --> DEV
```

> **ポイント**
> Platform-Tools の公式説明にもあるとおり、adb と fastboot は**後方互換**です。古い端末を扱うときも、基本的には最新版の Platform-Tools を使えば足ります。

---

## 3. 3つのバージョン番号を理解する

初学者が最もつまずくのが **minSdk / targetSdk / compileSdk** の違いです。

| 設定 | 意味 | 決める基準 |
|---|---|---|
| **minSdk** | アプリが動作する**最も古い** API レベル | 対応したいユーザー層 |
| **targetSdk** | アプリが「このバージョン向けに動作確認済み」と宣言する API レベル | 検証が済んだ最新の版。Google Play の要件にも関係 |
| **compileSdk** | コンパイル時に参照する API レベル | 原則として**最新**。新 API を使わなくても最新で問題なし |

### 3-1. 関係図

```mermaid
flowchart TD
    A["compileSdk = 37<br/>最新の API を参照してビルド"] --> B["targetSdk = 36 または 37<br/>どの OS の挙動で動かすか宣言"]
    B --> C["minSdk = 26 など<br/>動作する最低ライン"]
    B -.->|"上げるほど新しい挙動変更が適用される"| D["挙動変更への対応が必要"]
    A -.->|"上げても挙動は変わらない"| E["新 API が使えるようになるだけ"]
```

### 3-2. Gradle 設定例（Kotlin DSL）

```kotlin
android {
    namespace = "com.example.myapp"

    // 参照する API: 最新を指定してよい
    compileSdk = 37

    defaultConfig {
        applicationId = "com.example.myapp"

        // 動作する最低ライン
        minSdk = 26

        // まずは Google Play 要件の 36 で安定させ、検証後に 37 へ上げる
        targetSdk = 36
    }
}
```

> **注意**
> Jetpack Compose 1.12 以降を使う場合、compileSdk が 37 になるため **AGP 9.1.1 以上**が必要です（詳細は[第10章](#10-開発環境の最新状況)）。

---

## 4. 最新状況ダッシュボード

2026年12月3日時点で確認できた情報を一覧にします。

| カテゴリ | 最新の確認内容 | 日付 | 状態 |
|---|---|---|---|
| Android 本体 | Android 17（API 37） | 2026-06-16 | 安定版 |
| Android 17 QPR1 | Pixel 向け安定版配信開始 | 2026-09-15 | 安定版 |
| Android 17 QPR2 | Pixel 向け安定版配信開始（マイナー SDK リリースを含む） | 2026-11-10 | 安定版 |
| Platform-Tools | 37.0.3 | 2026-11 | 安定版 |
| AMAPI SDK | 1.10.0 | 2026-11-19 | 安定版 |
| Build-Tools | 37.0.0（二次情報による確認。[第14章](#14-調査の限界と未確認事項)参照） | 2026 年中 | 安定版 |
| Android Gradle Plugin | 9.5.0 | 2026 年 | 安定版 |
| Android Studio | Rabbit 2 | 2026 年 | 安定版 |
| Jetpack Compose | 2026年8月リリース（1.12 / BOM 2026.08.00） | 2026-08-12 | 安定版 |

---

## 5. Android 17（API レベル 37）を詳しく知る

### 5-1. リリースまでの流れ

```mermaid
timeline
    title Android 17 の主なマイルストーン（2026年）
    2026-02-13 : Beta 1
    2026-02-26 : Beta 2
    2026-03-27 : Beta 3 プラットフォーム安定性に到達
    2026-04-16 : Beta 4
    2026-06-16 : Android 17 安定版リリース
    2026-08-31 : Google Play のターゲット要件が API 36 に引き上げ
    2026-09-15 : Android 17 QPR1 安定版
    2026-10-16 : Android 17 QPR2 Beta 7.1
    2026-11-10 : Android 17 QPR2 安定版
```

> **用語解説: プラットフォーム安定性（Platform Stability）**
> SDK と NDK の API が確定した時点を指します。この段階以降、アプリは API 37 を対象にビルドして Google Play に公開し、早めに検証を進めることができます。Android 17 の 2 回目のベータ告知でも、3月を目標とすることが案内されていました。

### 5-2. リリース方針の変化（年4回の四半期更新）

Android 16 以降、Google は次の方針を採っています。

| 時期 | 内容 |
|---|---|
| 第2四半期（Q2） | **メジャー SDK リリース**。アプリに影響する挙動変更はここで導入 |
| 第4四半期（Q4） | **マイナー SDK リリース**。API と機能の追加が中心 |

Android 17 QPR2 のリリースノートでは、このリリースにマイナー SDK リリースが含まれ、API や機能の追加が中心であると説明されています。ただし、**QPR2 でも実運用に影響し得る挙動変更**（通話転送の USSD 制限や、プロセス凍結中の自己ブロードキャストの遅延・終了時の消失など。詳細は [5-11 章](#5-11-android-17-qpr1-と-qpr2)）が導入されるため、**Q2 のメジャー版（API 37）だけでなく QPR2 の挙動変更もあわせてテスト**する必要があります。

### 5-3. 【最重要】大画面でのサイズ変更・向きの制限が外れる

**変更内容**
API 37 を対象とするアプリが、最小幅 sw 600dp 以上の大画面（タブレット、展開時の内側ディスプレイが 600dp 以上の大型折りたたみスマートフォン、デスクトップモードの外部ディスプレイなど）で動作する場合、次の指定を**システムが無視**します。

| 無視される指定 | 種類 |
|---|---|
| `screenOrientation` | マニフェスト属性 |
| `setRequestedOrientation()` | 実行時 API |
| `resizeableActivity="false"` | マニフェスト属性 |
| `minAspectRatio` / `maxAspectRatio` | アスペクト比の制約 |

- **ゲーム**（マニフェストの `<application>` 要素で `android:appCategory="game"` を宣言したアプリ）は対象外です（Google Play 上のゲームカテゴリ分類だけでは対象外になりません）。
- 端末のアスペクト比設定で**ユーザーが明示的にアプリの設定を選択した場合**は、非ゲームアプリを含め、アプリ側の向き・アスペクト比などの制限が適用されます。
- 開発者向けのオプトアウト（回避手段）は**提供されません**。

**なぜ重要か**
Android Developers Blog では、大画面端末が 5億8千万台を超え、さらに Android ベースの次世代 ChromeOS として Googlebook が予告されていることが理由として挙げられています。つまり「縦画面固定で作る」という前提が通用しなくなります。

```mermaid
flowchart TD
    A{"画面は sw 600dp 以上か"} -->|いいえ 通常のスマートフォン等| D["従来の指定が有効"]
    A -->|はい 大画面| T{"アプリの targetSdk は"}
    T -->|API 35 以下| B["従来どおり<br/>ただし将来のために準備は推奨"]
    T -->|API 36| O36{"ゲーム等の例外、または<br/>一時オプトアウトありか"}
    O36 -->|はい| D36["従来の指定が一時的に有効<br/>API 37 ではオプトアウト不可"]
    O36 -->|いいえ 既定| E["向き固定とサイズ固定は無視される"]
    T -->|API 37 以上| EX37{"ゲーム等の例外か"}
    EX37 -->|はい| D
    EX37 -->|いいえ| U37{"端末のアスペクト比設定で<br/>ユーザーがアプリの設定を選択したか"}
    U37 -->|はい 非ゲームでも適用| D
    U37 -->|いいえ 開発者オプトアウト不可| E
    E --> F["あらゆるウィンドウサイズに対応する<br/>アダプティブレイアウトが必須"]
```

**対応の考え方（Compose の場合）**

| やりたいこと | 方法の例 |
|---|---|
| 画面幅でナビゲーションを切り替える | Material 3 Adaptive の `NavigationSuiteScaffold` |
| 一覧と詳細の 2 ペイン | Navigation 3 のシーン機能（ListDetailSceneStrategy など） |
| 柔軟なグリッド配置 | Compose 1.11 以降の FlexBox / Grid 系 API |
| トラックパッド・マウス対応 | Compose 1.11 以降の入力 API |

### 5-4. マルチタスクの進化

| 機能 | 概要 |
|---|---|
| **App Bubbles** | ランチャーのアイコンを長押しして、**あらゆるアプリ**を浮かぶバブルにできる。スマートフォン、折りたたみ端末、タブレットで利用可能 |
| **Bubble Bar** | 大画面のタスクバーに専用領域が追加され、バブルを整理・ドックできる |
| **デスクトップの対話型 PiP** | これまで読み取り専用だった PiP と異なり、常に最前面のまま操作できる |

**初学者向けの要点**
アプリが「小さな浮かぶウィンドウ」で動く可能性が出てきました。ウィンドウサイズが変わっても壊れないレイアウトが前提になります。

### 5-5. Activity の再生成（再起動）のルール変更

次のような**画面の再描画が不要な設定変更**では、システムが Activity を**既定では再起動しなく**なります。

- キーボード（`CONFIG_KEYBOARD`、`CONFIG_KEYBOARD_HIDDEN`）
- ナビゲーション方式（`CONFIG_NAVIGATION`）
- タッチスクリーン（`CONFIG_TOUCHSCREEN`）
- カラーモード（`CONFIG_COLOR_MODE`）
- UI モードのデスクモード遷移（`CONFIG_UI_MODE` のうち `UI_MODE_TYPE_DESK` への遷移、およびデスクモードから別モードへの遷移）

代わりに `onConfigurationChanged()` で通知されます。

| あなたのアプリの状況 | 対応 |
|---|---|
| キーボード・ナビゲーション・タッチスクリーン・カラーモードの設定変更時に Activity が再起動される前提で、リソースを再読み込みしている | マニフェスト属性 `android:recreateOnConfigChanges`（`keyboard`、`keyboardHidden`、`navigation`、`touchscreen`、`colorMode` 等）で明示的にオプトイン |
| UI モードのデスクモード遷移（`UI_MODE_TYPE_DESK` との遷移）時にリソースを更新する必要がある | `android:recreateOnConfigChanges` は `uiMode` に非対応のため、Activity 再起動にはオプトインできない。`onConfigurationChanged()` 内でリソースを更新する |
| `onConfigurationChanged()` を適切に処理している | 変更不要 |

### 5-6. AI エージェント連携: AppFunctions と Android MCP

Android Developers Blog は、Android 17 を「**オペレーティングシステムからインテリジェンスシステムへ**の移行の始まり」と位置づけています。

| 項目 | 内容 |
|---|---|
| **AppFunctions** | アプリの機能を「ツール」として公開し、AI エージェント（Gemini など）が呼び出せるようにするプラットフォーム API と Jetpack ライブラリ |
| 提供状況 | Jetpack ライブラリは **alpha**。Gemini との統合は**限定的なテスター向けの非公開プレビュー** |
| 実装の手軽さ | クラスにアノテーションを付け、KDoc で説明を書く方式 |
| Android MCP | Model Context Protocol のオンデバイス版という位置づけ |

> **初学者への注意**
> Gemini 連携はまだ**一般提供ではありません**。「準備を始められる段階」と理解してください。

### 5-7. Continue On（デバイス間の引き継ぎ）

スマートフォンで開いていたアプリを、タブレットのタスクバーに表示された提案からワンタップで再開できる機能です。アプリ側は **Handoff API** を実装することで対応できます。アプリ未インストール時は Web へフォールバックすることも可能とされています。

### 5-8. パフォーマンスとデバッグ

| 項目 | 内容 |
|---|---|
| **アプリのメモリ上限** | 端末の総 RAM に基づく上限が導入される。全アプリに影響（targetSdk を問わない） |
| 影響の確認方法 | Android 17.0 / 17.1（API 37.0 / 37.1）では `ApplicationExitInfo.getDescription()` に `MemoryLimiter:AnonSwap` が含まれるかを確認できる。Android 17 QPR2 以降（API 37.2 以上）では説明文テキストに依存せず、`ApplicationExitInfo.getReason()` が `REASON_MEMORY_LIMITER` を返すことで判定する |
| テスト方法 | `adb` の `am memory-limiter` コマンド群で上限の調整や無視ができる |
| **ProfilingManager の新トリガー** | システムの強制措置（メモリ超過による終了など）の**直前**にデバッグデータを収集できる |
| **JobDebugInfo** | JobScheduler のジョブが「なぜ動かないか」「どれだけ動いたか」を調べやすくなる |
| **MessageQueue の新実装** | API 37 対象アプリは**ロックフリー**実装になる。リフレクションで内部にアクセスしているコードは壊れる可能性 |

### 5-9. プライバシーとセキュリティ

#### API 37 を対象にしたアプリにだけ適用される変更

| 変更 | 内容 | 対応の目安 |
|---|---|---|
| **ローカルネットワーク権限** | `ACCESS_LOCAL_NETWORK` ランタイム権限が必須に。スマートホーム機器やキャスト受信機など LAN 内の機器へのアクセスが対象 | 権限を宣言して要求するか、システムのデバイスピッカーを使う |
| **ECH（Encrypted Client Hello）** | TLS 接続で接続先ドメイン名の暗号化が使われる。ネットワークセキュリティ構成に `<domainEncryption>` 要素が追加 | 通信先との互換性確認 |
| **static final フィールド** | 変更不可に | リフレクションで書き換えるコードを修正 |
| **RemoteViews の更新** | メモリ上限が厳格化 | ウィジェットの更新内容を軽量化 |
| **通常の SMS ワンタイムパスワード（OTP）保護** | SMS Retriever 形式にも WebOTP 形式にも該当しない**通常の OTP メッセージ**について、主に API 37 以上を対象とするアプリからの参照が受信後 **3 時間**遅延される（既定の SMS アプリや一部のコンパニオンアプリ等は例外） | SMS を直接読まず **SMS Retriever または SMS User Consent API** へ移行 |
| **アクセシビリティ** | CJKV 入力向けに候補選択を伝える新 API | 日本語入力を扱うアプリは確認 |

マニフェストの記述例:

```xml
<uses-permission android:name="android.permission.ACCESS_LOCAL_NETWORK" />
```

#### すべてのアプリに適用される変更

| 変更 | 内容 |
|---|---|
| **WebOTP 形式の SMS ワンタイムパスワード保護** | 従来の SMS Retriever 形式に加えて **WebOTP 形式**の SMS も保護対象になり、正規の受信先以外のアプリからは targetSdk を問わず（targetSdk 35 などを含む）受信後 **3 時間**参照できなくなる。SMS を直接読んで OTP を取り出しているアプリは、**SMS Retriever または SMS User Consent API** へ移行が必要（どちらの形式にも該当しない通常の OTP メッセージへの 3 時間遅延は、主に **API 37 以上を対象とするアプリ**に適用されるため上段の表を参照） |
| **Android Keystore のキー数制限** | API 37 対象の非システムアプリは **5万個**、それ以外は 20万個まで |
| **クロスプロファイルのループバック通信** | 既定で**ブロック** |
| **暗黙的な URI 権限付与の制限** | Android 18 以降はシステムが自動付与しなくなる予定。明示的な付与を推奨 |
| **IME の表示状態** | 設定変更時に、アプリが処理しない場合は以前のキーボード表示状態が復元されなくなる |

#### 新しいセキュリティ機能

| 機能 | 概要 |
|---|---|
| **アドバンスト プロテクション モード（AAPM）** | `AdvancedProtectionManager` API で状態を確認し、ユーザーが有効にしているときは高リスク機能を制限できる |
| **PQC APK 署名** | ポスト量子暗号とクラシカルな鍵を組み合わせた**ハイブリッド署名**に対応。古い端末との互換性は維持される |
| **連絡先ピッカー** | `READ_CONTACTS` のような広い権限の代わりに使える、プライバシー保護型の選択手段 |
| **AlarmManager の新バリアント** | `setExactAndAllowWhileIdle` に `OnAlarmListener` を受け取る版が追加され、ウェイクロックを減らせる |

### 5-10. 「Compose ファースト」と従来 View の保守モード化

Android Developers Blog は次のように明言しています。

- Android の開発は **Compose ファースト**になる。今後の新しい API、ライブラリ、ツール、ガイダンスは Jetpack Compose 向けにのみ提供される。
- 従来の `android.widget` 配下の View コンポーネントと、View ベースの Jetpack ライブラリ（Fragment、RecyclerView、ViewPager など）は**メンテナンスモード**になる。重大なバグ修正のみで、新機能は追加されない。

```mermaid
flowchart LR
    A["従来の View と XML"] -->|"保守モード<br/>新機能なし"| B["重大なバグ修正のみ"]
    C["Jetpack Compose"] -->|"Compose ファースト"| D["新 API とツールは Compose 向けのみ"]
    A -.->|"Android Studio の移行支援"| C
```

### 5-11. Android 17 QPR1 と QPR2

| 項目 | QPR1 | QPR2 |
|---|---|---|
| 位置づけ | 最初の四半期プラットフォームリリース | Q4 のマイナー SDK リリースを含む |
| 状態 | **2026-09-15 に Pixel 向け安定版**として配信開始 | **2026-11-10 に Pixel 向け安定版**として配信開始（ベータ版は Beta 7.1 まで提供） |
| 開発者への影響 | API が確定（Beta 6 で確定済み）。アプリに影響する API 変更は基本的になし | マイナー SDK の API 追加が中心だが、下記の挙動変更（USSD・自己ブロードキャスト等）も対象に検証し、API diff レポートで差分確認 |
| 配信状況 | 実施済み | 実施済み（当初 12月見込みと報じられていたが、11月10日の Pixel Drop に合わせて前倒し配信） |

QPR2 で案内されている主な注意点:

| 内容 | 説明 |
|---|---|
| 通話転送詐欺への対策強化 | `TelephonyManager.sendUssdRequest()` が、`CALL_PHONE` 権限だけでは通話転送コード（`*21#` など）に使えなくなる。失敗時のコールバック `USSD_ERROR_NOT_ALLOWED` を適切に処理すること |
| 自己ブロードキャストの挙動変更と効率化 | 同一プロセス内への自己ブロードキャストはプロセス重要度を引き上げず凍結も防がないため、**プロセスが凍結（frozen）されている間は配信が遅延し、そのままプロセスが終了すると未配信のブロードキャストが失われる可能性**がある。同一プロセス内の通信には直接の呼び出し、コールバック、Kotlin Flow を使い、確実なバックグラウンド処理には WorkManager 等へ移行したうえで動作確認を行うこと |

---

## 6. Google Play のターゲット API 要件

### 6-1. 現行ルール（2026年8月31日〜）

| 対象 | 要件 |
|---|---|
| 新規アプリ・アプリ更新（モバイル） | **Android 16（API 36）以上** |
| 既存アプリ（新規ユーザーへの配信維持） | **Android 15（API 35）以上** |
| Wear OS | 新規・更新は API 35 以上、既存アプリの配信継続は API 34 以上 |
| Android TV・Android XR | 新規・更新は API 34 以上（既存アプリの配信継続は Android TV が API 33 以上、Android XR が API 34 以上） |
| Android Automotive OS | 新規・更新は API 35 以上 |

- 更新を予定している既存アプリは、**2026年11月1日まで**の延長申請が可能でした（Play Console の案内）。
- 要件を満たさない既存アプリは、ターゲットより新しい Android バージョンを搭載した端末のユーザーに配信されなくなります。

### 6-2. 判断フロー

```mermaid
flowchart TD
    P{"対象プラットフォームは"} -->|モバイル| A["アプリの現在の targetSdk は"]
    P -->|Android TV / Android XR| TVP{"目的は"}
    TVP -->|新規公開・更新| TV{"34 以上か"}
    TV -->|はい| TVOK["新規公開・更新の要件を満たす<br/>（TV / XR の新規・更新は API 34 以上が基準）"]
    TV -->|いいえ 33 以下| TVNG["新規公開・更新には API 34 以上への引き上げが必要"]
    TVP -->|既存アプリの配信継続<br/>（Android TV）| TVC{"33 以上か"}
    TVC -->|はい| TVCOK["既存アプリの配信継続要件を満たす<br/>（Android TV は API 33 でも配信継続可。新規公開・更新には API 34 以上が必要）"]
    TVC -->|いいえ 32 以下| TVCNG["配信継続には API 33 以上への引き上げが必要<br/>（新規公開・更新は API 34 以上）"]
    TVP -->|既存アプリの配信継続<br/>（Android XR）| XRC{"34 以上か"}
    XRC -->|はい| XRCOK["既存アプリの配信継続要件を満たす<br/>（Android XR は既存アプリの配信継続も API 34 以上が基準）"]
    XRC -->|いいえ 33 以下| XRCNG["配信継続には API 34 以上への引き上げが必要<br/>（新規公開・更新も API 34 以上）"]
    P -->|Wear OS| WOP{"目的は"}
    WOP -->|新規公開・更新| WO{"35 以上か"}
    WO -->|はい| WOOK["新規公開・更新の要件を満たす<br/>（Wear OS の新規・更新は API 35 以上が基準）"]
    WO -->|いいえ 34 以下| WONG["新規公開・更新には API 35 以上への引き上げが必要"]
    WOP -->|既存アプリの配信継続| WOC{"34 以上か"}
    WOC -->|はい| WOCOK["既存アプリの配信継続要件を満たす<br/>（API 34 でも配信継続可。新規公開・更新には API 35 以上が必要）"]
    WOC -->|いいえ 33 以下| WOCNG["配信継続には API 34 以上への引き上げが必要<br/>（新規公開・更新は API 35 以上）"]
    P -->|Android Automotive OS| AO{"新規公開・更新で<br/>35 以上か"}
    AO -->|はい| AOOK["新規公開・更新の要件を満たす<br/>（Automotive OS の新規・更新は API 35 以上が基準）"]
    AO -->|いいえ 34 以下| AONG["新規公開・更新には API 35 以上への引き上げが必要<br/>（既存アプリの配信継続要件は公式ヘルプで確認）"]
    A --> B{"36 以上か"}
    B -->|はい| C["更新と新規公開が可能"]
    B -->|いいえ 35| D["既存アプリの配信は維持<br/>ただし更新は 36 が必要（モバイル）"]
    B -->|いいえ 34 以下| E["モバイルでは新しい端末のユーザーへ<br/>配信されなくなる"]
    C --> F["次の課題: 37 対応の準備"]
    D --> G["Android 16 の挙動変更を確認して 36 へ"]
    E --> G
```

> **補足**
> API 37 の要件化の時期は、今回の調査では公式の日付を確認できていません。例年のサイクルから 2027年夏ごろと推測できますが、これは**推測**です。Play Console の公式ヘルプで最新情報を確認してください。

---

## 7. SDK Platform-Tools 37.0.x と adb

### 7-1. Platform-Tools とは

Platform-Tools は **adb**（Android Debug Bridge）と **fastboot** を含むコンポーネントです。

| ツール | 用途 |
|---|---|
| **adb** | アプリのインストール、ログ取得、ファイル転送、シェル操作など |
| **fastboot** | ブートローダーのロック解除、システムイメージの書き込みなど |

通常のアプリ開発者は Android Studio が入れる adb だけで十分です。fastboot は端末のフラッシュ作業のときだけ必要になります。

### 7-2. 直近のバージョン履歴

| バージョン | 時期 | 主な内容 |
|---|---|---|
| **37.0.3** | 2026年11月 | USB 周りの改善（Linux・macOS 向け `libadbusb`）、QR コードによるワイヤレスペアリング、`system_dlkm` などの同期対応、`adb install --fastdeploy` の非推奨化 |
| 37.0.2 | — | 問題のため、Canary より先には**リリースされていない** |
| 37.0.1 | 2026年7月 | `openscreen` バックエンドの削除、トレースレベルの指定追加、Windows 向け `libadbusb` 導入 |
| 37.0.0 | 2026年2月 | 既定の mDNS バックエンドが `libadbmdns` に変更、Linux USB で netlink を使用 |
| 36.0.2 | 2025年9月 | Linux で従来の USB バックエンドを既定に戻した、Samsung 端末の検出バグ修正 |

### 7-3. 37.0.3 で初学者が知っておくべき変更

| 変更 | 初学者向けの意味 |
|---|---|
| `adb pair --qr` | ターミナルに表示される QR コードを読み取ってワイヤレス接続できる |
| `adb install --fastdeploy` の非推奨化 | 代わりに **`android install`** コマンド（Android CLI）が推奨される。`--deprecated-fastdeploy` で一時的に使えるが、将来削除予定 |
| `libadbusb` の導入 | USB 接続の安定性向上が目的。問題があれば環境変数 `ADB_USB_LEGACY=1` で従来方式に戻せる |
| デバッグログの削減 | ログファイルが肥大化しにくくなる |

### 7-4. 実践コマンド

```bash
# 1. adb のバージョンを確認する
adb version

# 2. 接続中の端末を一覧表示する
adb devices

# 3. SDK のパッケージ一覧を確認する（Platform-Tools と Platform の最新版を確認できる）
sdkmanager --list

# 4. Platform-Tools と Android 17 QPR2（API 37.2）の SDK Platform をインストールする
#    パッケージ名は sdkmanager --list の出力で確認すること
sdkmanager "platform-tools" "platforms;android-37.2"

# 5. QR コードでワイヤレスペアリングする（Platform-Tools 37.0.3 以降）
adb pair --qr
```

### 7-5. 更新フロー

```mermaid
flowchart TD
    A["Android Studio を開く"] --> B["Settings から SDK Manager を開く"]
    B --> C["SDK Tools タブを選ぶ"]
    C --> D["Android SDK Platform-Tools にチェック"]
    D --> E["Apply でインストール"]
    E --> F["ターミナルで adb version を実行"]
    F --> G{"37.0.3 以上（確認時点の最新版）になっているか"}
    G -->|はい| H["完了"]
    G -->|いいえ| I["PATH に古い adb が残っていないか確認"]
    I --> F
```

---

## 8. SDK Platform リリースノートの読み方と注意点

指定された「SDK Platform リリースノート」（日本語版）は、SDK Manager の「SDK Platforms」タブからダウンロードできるパッケージのリリース情報を示すページです。

### 8-1. ページの構成

| パッケージ | 内容 |
|---|---|
| **Android SDK Platform** | 各バージョン用にコンパイルするために必要 |
| **System Image** | エミュレータで動かすために必要。個別に更新されることがあり、リリースノートはない |
| **Sources for Android** | プラットフォームのソース。デバッグ時に Android Studio がコード行を表示する |

ページには「リビジョン番号は **Android SDK Platform パッケージのみ**が対象」「最新の Android システムコンポーネントを表示させるには、まず最新のコマンドラインツールを入れる」という重要な注意書きがあります。

### 8-2. 注意: 日本語版ページには Android 17 の項目がまだありません

今回取得した日本語ページ（最終更新 2026-10-02）では、一覧の先頭が **Android 16（API 36）リビジョン 1（2025年3月）** でした。一方でページのフッターには Android 17 へのリンクがあります。

| 確認できたこと | 内容 |
|---|---|
| ページ本文の最新項目 | Android 16（API 36） |
| ページのフッター | Android 17 の概要ページへのリンクが存在 |
| 結論 | **Android 17 の SDK Platform 側のリビジョン情報は、この日本語ページからは確認できなかった** |

このため本ガイドでは、Android 17 の情報を Android Developers Blog と Android 17 の公式ドキュメントから補いました。SDK Platform のリビジョン番号そのものは**未確認**です。

> **学習のコツ**
> 日本語ページは機械翻訳が使われており（ページ内にも明記）、英語版より更新が遅れることがあります。最新情報が必要なときは、英語版のページも併せて確認してください。

### 8-3. 過去の傾向から学べること

| 年 | バージョン | API | 初回リビジョンの時期 |
|---|---|---|---|
| 2024 | Android 15 | 35 | 2024年6月 |
| 2025 | Android 16 | 36 | 2025年3月（プラットフォーム安定版の時点） |
| 2026 | Android 17 | 37 | 3月のプラットフォーム安定性到達が目標とされていた |

SDK Platform は、**プラットフォーム安定性の時点**で Stable チャンネルに初回リリースされるのが通例です。

---

## 9. Android Management API（AMAPI）SDK

### 9-1. これは何か（初学者向け）

一般的なスマホアプリ開発とは少し毛色が違い、**企業が従業員の端末を管理するための仕組み**です。

| 用語 | 意味 |
|---|---|
| **EMM**（Enterprise Mobility Management） | 企業が端末とアプリを一括管理するサービス |
| **DPC**（Device Policy Controller） | 端末側で管理ポリシーを実行するアプリ |
| **ADP**（Android Device Policy） | Google が提供する公式の DPC アプリ |
| **AMAPI SDK** | カスタム DPC などが ADP と通信するための Android ライブラリ |

```mermaid
flowchart LR
    ADMIN["企業の管理者"] --> EMM["EMM コンソール"]
    EMM -->|"Android Management API"| GOOGLE["Google のサーバー"]
    GOOGLE --> ADP["端末内の Android Device Policy"]
    APP["カスタム DPC や拡張機能アプリ"] -->|"AMAPI SDK"| ADP
    ADP --> DEVICE["管理対象の端末"]
```

### 9-2. 依存関係の追加方法

`settings.gradle.kts` の既存の `dependencyResolutionManagement` の `repositories` ブロックに Google の Maven リポジトリ（`google()`）を追加し、対象モジュールの `build.gradle.kts` に AMAPI SDK の依存関係を記述します。

```kotlin
// settings.gradle.kts（プロジェクトルート）
dependencyResolutionManagement {
    repositories {
        google()
        // 既存のリポジトリ設定（mavenCentral() など）はそのまま残す
    }
}
```

```kotlin
// <対象モジュール>/build.gradle.kts（例: app/build.gradle.kts）
dependencies {
    implementation("com.google.android.libraries.enterprise.amapi:amapi:1.10.0")
}
```

公式ページは「バグ修正と改善を利用するため、常に最新の安定版ライブラリを使用してください」と案内しています。

### 9-3. 直近のバージョン履歴

| バージョン | 日付 | 主な内容 |
|---|---|---|
| **1.10.0** | 2026-11-19 | `DpcMigrationClient` が管理対象 Google アカウントに対応、カスタムアプリの `ApplicationSource#CUSTOM` を追加、Play ストアアプリ非表示時の `prepareEnvironment` クラッシュを修正 |
| 1.9.0 | 2026-10-28 | `PolicyClient` と `UnifiedUpdatePolicy` を追加（統合アップデート管理の設定）、ローカルの `Wipe` コマンド（コンパニオンアプリ向け）を追加、`PERMISSION_DENIED` エラーの修正 |
| 1.8.4 | 2026-09-10 | **Kotlin 2.4.0 との互換性**のため推移的依存関係を更新。`kotlinx-coroutines-core` 1.11.0 以降が未指定のとき発生するクラッシュ（1.8.2 と 1.8.3）を修正 |
| 1.8.3 | 2026-08-12 | **最小 API レベルが 24 に引き上げ**（23 から）、古い状態を返す不具合の修正 |
| 1.8.2 | 2026-07-15 | `prepareEnvironment` が Play ストアを更新できず ADP のインストールに失敗する問題を修正 |
| 1.8.1 | 2026-06-02 | ADP インストール時の信頼性とエラーレポートの改善 |
| 1.8.0 | 2026-04-15 | **OEM パートナー向け**の `OemSystemUpdateClient` / `OemSystemUpdateHandler` を追加 |

### 9-4. 初学者が押さえるべきポイント

| ポイント | 説明 |
|---|---|
| **minSdk は 24** | 1.8.3 以降を使う場合、アプリの minSdk を 24 以上にする必要がある（SDK 側の最小 API レベルが 24） |
| **Android 17 との関係** | 1.8.0 の OEM システムアップデート機能は、公式の注記によると、関連するプラットフォーム機能が Android 17 でリリース予定であるため、当初は ADP が OEM からの要求に対応しない旨が記載されていた |
| **Kotlin 側の注意** | Kotlin 2.4.0 系を使う場合は、`kotlinx-coroutines-core` を **1.11.0 以上**にしておく |
| **この SDK が必要な人** | 企業向け端末管理を作る人。一般的なアプリ開発者には**必須ではない** |

---

## 10. 開発環境の最新状況

### 10-1. ツールチェーンの全体像

| ツール | 最新の確認内容 | 補足 |
|---|---|---|
| **Android Studio** | **Rabbit 2** が Stable | Rabbit 3 はプレビュー系列。取得できたページで RC と表示されたものと Canary と表示されたものがあり、キャッシュ時点で異なる |
| **Android Gradle Plugin（AGP）** | **9.5.0** が Stable | AGP 10.0 は「2026年後半」の計画（ロードマップ） |
| **Jetpack Compose** | 2026年8月版（1.12）、BOM `2026.08.00` | compileSdk 37 が必須。AGP 9.1.1 以上が必要 |
| **Build-Tools** | 37.0.0 | 公式の一次ページで確認できず、二次情報による |
| **Platform-Tools** | 37.0.3 | 一次情報（指定URL） |

### 10-2. Compose 1.12 の導入手順

```kotlin
dependencies {
    // 公式ブログが案内する BOM の指定方法
    implementation(platform("androidx.compose:compose-bom:2026.08.00"))
}
```

> **注意**
> BOM はその後さらに新しい版が出ている可能性があります。Android Developers の「Jetpack ライブラリと Compose ライブラリ」のページで最新の BOM を確認してください。

Compose 1.12 の主な追加機能（ブログより）:

| 分野 | 内容 |
|---|---|
| グラフィックス | **メッシュグラデーション**（`MeshGradientPainter`）、広色域（Display P3）と HDR のパイプライン対応 |
| レイアウト | 実験的な `Grid` の**名前付きエリア** |
| ランタイム | `SideEffect` のキー付きオーバーロード（`LaunchedEffect` より高速とされる） |
| 入力・テキスト | 編集可能テキストの書式設定、`SelectionState`、**Credential Manager との統合** |
| アニメーション | `DeferredAnimatedContent` など、予測型戻るジェスチャーと相性のよい二段階遷移 |

### 10-3. Android Studio の AI 機能

| 機能 | 概要 |
|---|---|
| **BYOA（Bring Your Own Agent）** | Agent Client Protocol（ACP）に対応した好みのコーディングエージェントを接続できる。既定の選択肢として Claude Agent、Codex、Antigravity が挙げられている。組み込みエージェントは追加料金なしで引き続き利用可能とされる |
| **Views から Compose への移行** | XML レイアウトを右クリックして AI の移行ツールを実行できる |
| **iOS・Flutter・React Native からの移行** | 新規プロジェクトウィザードから Kotlin と Compose の Android アプリへ変換するツール |
| **Journeys** | 自然言語でエンドツーエンドのテストを記述する Studio Labs の機能 |
| **Compose Preview Screenshot Testing** | Compose UI のスクリーンショットテストで、見た目の回帰を HTML レポートで確認 |
| **Android CLI** | `android` コマンドでエージェントと Studio のツールをつなぐ（`android install` など） |

### 10-4. AGP と Compose の組み合わせ早見表

| Compose | compileSdk | 必要な AGP | 必要な Gradle / JDK |
|---|---|---|---|
| 1.12（2026年8月版） | 37 | **9.1.1 以上** | **選択した AGP の最小要件を満たす Gradle（AGP 9.1.1 では 9.3.1 以上）・JDK 17 以上** |

```mermaid
flowchart TD
    A["Compose BOM 2026.08.00 を採用したい"] --> B["compileSdk を 37 にする"]
    B --> C{"AGP は 9.1.1 以上か"}
    C -->|いいえ| E["AGP Upgrade Assistant で更新"]
    E --> G{"選択した AGP の最小要件を満たす<br/>Gradle かつ JDK 17 以上か"}
    C -->|はい| G
    G -->|いいえ| H["Gradle Wrapper を選択した AGP の<br/>最小要件以上へ更新し JDK 17 以上を設定"]
    H --> D["ビルド可能"]
    G -->|はい| D
    D --> F["非推奨警告を解消しておく<br/>AGP 10.0 に備える"]
```

---

## 11. ハンズオン: Android 17 に対応する8ステップ

初学者が安全に進めるための推奨手順です。**targetSdk を上げるのは後半**で、まず環境を整えます。

```mermaid
flowchart TD
    S1["Step 1<br/>Android Studio と SDK ツールを更新"] --> S2["Step 2<br/>compileSdk を 37 にしてビルド"]
    S2 --> S3["Step 3<br/>Android 17 のエミュレータを作成"]
    S3 --> S4["Step 4<br/>targetSdk 据え置きで動作確認"]
    S4 --> S5["Step 5<br/>大画面とリサイズのテスト"]
    S5 --> S6["Step 6<br/>挙動変更の洗い出しと修正"]
    S6 --> S7["Step 7<br/>targetSdk を 37 に上げて再テスト"]
    S7 --> S8["Step 8<br/>段階的に公開して監視"]
```

### Step 1. Android Studio と SDK ツールを更新する

1. Android Studio を最新の Stable（Rabbit 2）に更新します。
2. SDK Manager を開き、「SDK Tools」で **Platform-Tools（37.0.3）**、**Command-line Tools**、**Build-Tools** を最新にします。
3. 「SDK Platforms」で **Android SDK Platform 37.2（Android 17 QPR2）** にチェックして入れます。

> 重要: SDK Platform リリースノートの注意書きにあるとおり、新しい Android システムコンポーネントを表示させるには、先に最新の**コマンドラインツール**を入れてください。

### Step 2. compileSdk を 37 にする

```kotlin
android {
    compileSdk {
        version = release(37) {
            minorApiLevel = 2   // Android 17 QPR2（API 37.2）
        }
    }
    // targetSdk はまだ変更しない
}
```

Step 4 の `USSD_ERROR_NOT_ALLOWED` と Step 8 の `REASON_MEMORY_LIMITER` は、**API 37.2 で追加された定数**です。`compileSdk = 37`（API 37.0）のままではコードから参照できません。Step 3 で QPR2 のエミュレータを選んでも、compileSdk は変わりません。

この設定でビルドするには、Compose を使わない View ベースのアプリを含む**すべてのアプリ**で、事前に **Android Studio Quail 4（2026.1.4）以上**、**AGP 9.4.0 以上**、**選択した AGP が要求する最小版以上の Gradle**（AGP 9.4 では 9.6.0 以上）、**JDK 17 以上**であることを確認してから進めます（<a href="https://developer.android.com/build/releases/about-agp" target="_blank" rel="noopener noreferrer">API レベルごとの最小ツールバージョン</a>）。[10-4 章](#10-4-agp-と-compose-の組み合わせ早見表)の AGP 9.1.1 は、API 37.0 でビルドする場合の下限です。ここでの目的は「**新しい API を参照できる状態**にして、ビルドが通ること」の確認です。

> **Compose 1.12 を使う場合**: BOM の指定など Compose 固有の導入手順は [10-2 章](#10-2-compose-112-の導入手順) および [10-4 章](#10-4-agp-と-compose-の組み合わせ早見表) を参照してください。

### Step 3. Android 17 のエミュレータを作る

1. Android Studio の Device Manager を開きます。
2. 「Create Virtual Device」で、**API 37.2（Android 17 QPR2）以降**の System Image（または同等の実機）を選びます。Step 4 で確認する QPR2 固有の挙動変更（自己ブロードキャスト・USSD）は API 37.0 単独では検証できないため、API 37.2（QPR2）以降が必要です。
3. スマートフォン用と**タブレット（大画面）用**の2種類を作ると、後のテストが楽になります。

### Step 4. targetSdk を据え置いたまま動作確認する

targetSdk を変えなくても、次の変更は Android 17 上で**すべてのアプリに適用**されます。

| 変更 | 確認すること |
|---|---|
| アプリのメモリ上限 | 長時間利用でメモリが肥大化しないか |
| SMS の OTP 保護（WebOTP 形式など） | WebOTP / SMS Retriever 形式の SMS を直接読んでいないか（通常の OTP に対する 3 時間遅延は主に API 37 対象アプリ） |
| Keystore のキー数制限 | 大量のキーを作成していないか |
| クロスプロファイルのループバック | 仕事用プロファイル間でローカル通信をしていないか |
| Android 17 QPR2 の挙動変更（自己ブロードキャスト・USSD） | プロセス凍結中に自己ブロードキャストが遅延し、プロセス終了時に失われても問題が起きないか（同一プロセス内通信は直接呼び出し・コールバック・Kotlin Flow へ移行）。`TelephonyManager.sendUssdRequest()` 利用時は `USSD_ERROR_NOT_ALLOWED` を適切に処理しているか |

### Step 5. 大画面とリサイズをテストする

| テスト | 手順の例 |
|---|---|
| ウィンドウサイズの変更 | タブレットのエミュレータで、フリーフォーム表示にして枠をドラッグ |
| 向きの変更 | 回転させても状態が保たれるか |
| 折りたたみの状態 | 開閉でレイアウトが崩れないか |
| 小さなウィンドウ | App Bubbles のような小さい表示でも操作できるか |

> **targetSdk 35 でリサイズ禁止（`resizeableActivity="false"` 等）のアプリをテストする方法**
> Step 4 の設定（targetSdk 35 据え置き）のままでは、大画面でのリサイズ・向き制限の無効化が既定で発動しません。互換性フレームワークのフラグ **`UNIVERSAL_RESIZABLE_BY_DEFAULT`** を有効にすると、targetSdk を変えずに新しい大画面挙動を事前検証できます。なお、互換性フラグの切り替えは **debuggable なアプリ（デバッグビルド）でのみ利用可能**なため、テスト前に端末またはエミュレータへ debuggable ビルドをインストールしておいてください。
>
> - **端末・エミュレータの UI から**: 「設定」→「システム」→「開発者向けオプション」→「アプリの互換性に関する変更（App Compatibility Changes）」で対象アプリを選び、`UNIVERSAL_RESIZABLE_BY_DEFAULT` をオンにします。
> - **adb から**（`<package_name>` は対象アプリの `applicationId` に置き換えて実行）:
>
>   ```bash
>   # 大画面での制限無効化を有効にしてテスト（<package_name> は対象アプリの applicationId に置き換える）
>   adb shell am compat enable UNIVERSAL_RESIZABLE_BY_DEFAULT <package_name>
>
>   # テスト後に既定値へ戻す（<package_name> は対象アプリの applicationId に置き換える）
>   adb shell am compat reset UNIVERSAL_RESIZABLE_BY_DEFAULT <package_name>
>   ```
>
> フラグによる事前確認が終わったあとも、最終的には Step 7 で `targetSdk` を 37 に上げて再テストしてください。

### Step 6. 挙動変更を洗い出して修正する

[5-9 章](#5-9-プライバシーとセキュリティ) および [5-11 章](#5-11-android-17-qpr1-と-qpr2) の表をチェックリストにして、API 37 本体と QPR2 の両方でアプリに該当する挙動変更を修正します。特に次は影響が出やすい項目です。

| 影響が出やすい項目 | 対応 |
|---|---|
| LAN 内の機器に接続している | `ACCESS_LOCAL_NETWORK` を宣言・要求、またはデバイスピッカーを利用 |
| リフレクションで内部実装に触れている | `MessageQueue` や `static final` への書き込みを廃止 |
| 画面の向きを固定している | レイアウトを可変にする。大画面での固定は効かなくなる |
| 構成変更で Activity 再起動を期待している | 対応項目は `android:recreateOnConfigChanges` を検討（デスクモード遷移など `uiMode` は非対応のため `onConfigurationChanged()` でリソースを更新） |
| 同一プロセス内で自己ブロードキャストを使っている（QPR2） | プロセス凍結中の遅延や終了時の消失に備え、直接の呼び出し・コールバック・Kotlin Flow（永続的なバックグラウンド処理は WorkManager）へ置き換える |

### Step 7. targetSdk を 37 に上げて再テストする

```kotlin
defaultConfig {
    targetSdk = 37
}
```

Step 4〜6 で確認した項目に加えて、**API 37 を対象にしたときだけ**適用される変更（5-9 章の上段の表）を重点的にテストします。

### Step 8. 段階的に公開して監視する

| 手順 | 内容 |
|---|---|
| 内部テスト → クローズドテスト | 少人数で先に検証。Android Studio からテストトラックへアップロードする機能（プレビュー系列）もある |
| 段階的ロールアウト | 少しずつ公開範囲を広げる |
| 監視 | クラッシュ率、ANR、メモリ関連の終了（API 37.0 / 37.1 では `MemoryLimiter:AnonSwap`、API 37.2 以降では `REASON_MEMORY_LIMITER`）を確認 |

---

## 12. QA 観点チェックリスト

テストエンジニア向けに、Android 17 で追加すべきテスト観点を整理します。

| カテゴリ | テスト観点 | 期待結果 | 優先度 |
|---|---|---|---|
| 大画面 | sw 600dp 以上の端末で向き固定の画面を開く | 固定が効かなくても、レイアウトが崩れない | 高 |
| 大画面 | フリーフォームでウィンドウを極端に小さく／大きくする | 情報の欠落や操作不能がない | 高 |
| 大画面 | 折りたたみ端末の開閉、デスクトップモード接続 | 状態が保持される | 中 |
| ライフサイクル | キーボード接続・切断、タッチ設定の変更 | Activity の再起動に依存しない動作 | 中 |
| QPR2 挙動変更 | 自己ブロードキャストを使う処理で、アプリがキャッシュ・凍結状態に入った後に再開または終了する | 凍結中の遅延や終了時の消失で状態不整合や処理欠落が起きない（直接呼び出し・Flow 等へ移行済み） | 高 |
| メモリ | 長時間操作、大量画像の表示 | 強制終了されない。`ApplicationExitInfo` にメモリ制限の記録がない | 高 |
| 権限 | LAN 機器の探索・接続（targetSdk 37） | 権限の要求と拒否時の挙動が適切 | 高 |
| 通信 | ECH が有効な接続先への TLS 接続 | 接続できる。企業プロキシ環境での確認 | 中 |
| セキュリティ | SMS の OTP 自動入力 | SMS Retriever / User Consent で動作する | 高 |
| セキュリティ | Keystore に作成するキーの総数 | 上限を超えない設計 | 低 |
| 互換性 | リフレクションを使うライブラリ | `MessageQueue`、`static final` 周りで例外が出ない | 高 |
| ウィジェット | RemoteViews の更新内容が大きい | 上限超過で失敗しない | 中 |
| 日本語入力 | 変換候補の選択時のスクリーンリーダー読み上げ | 候補が正しく読み上げられる | 中 |
| 回帰 | Android 16 以前の端末 | 従来どおり動作する | 高 |

### 検証に使える adb の例

```bash
# 対象プロセスに手動でメモリ上限を設定し、制限下でワークロードを実行して挙動を確認する例
adb shell am memory-limiter manual <PID> <上限MB>
# ここで対象アプリのワークロード（長時間操作や大量画像表示など）を実行して終了や挙動を確認する
# 検証が終わったら手動の上限を解除してシステム既定に戻す
adb shell am memory-limiter manual <PID> none
```

> `am memory-limiter` には 3 つのサブコマンドがあると公式に説明されています。詳細な構文は、必ず公式の「Behavior changes: all apps」で確認してください。

---

## 13. よくある落とし穴 FAQ

### Q1. compileSdk を 37 にしたら、アプリの動作が変わりますか？

**A.** 基本的に変わりません。compileSdk は「どの API を参照できるか」を決めるだけで、実行時の挙動は **targetSdk** と**端末の OS** で決まります。ただし Compose 1.12 など、ライブラリ側が compileSdk 37 を要求することがあります。

### Q2. 大画面の制限が外れる変更は、スマートフォンにも影響しますか？

**A.** 一般的なスマートフォン（最小幅 600dp 未満）には影響しませんが、**すべてのスマートフォンが対象外というわけではありません**。対象は**最小幅 600dp 以上の大画面**であり（Android 16 / API 36 で既定適用が始まり、API 37 では一時オプトアウトが廃止）、展開時の内側ディスプレイが 600dp 以上になる大型の折りたたみスマートフォンでは影響を受けます。ゲームは対象外です。

### Q3. Android 17 の変更は、targetSdk を上げなくても適用されますか？

**A.** 一部は適用されます。公式ドキュメントでは「すべてのアプリ」と「API 37 を対象としたアプリ」に分けて整理されています。メモリ上限、WebOTP 形式の SMS OTP 保護、Keystore のキー数制限などは**すべてのアプリ**が対象です（通常の OTP メッセージに対する 3 時間遅延は主に API 37 以上を対象とするアプリに適用されます）。

### Q4. Platform-Tools はどのバージョンを使えばよいですか？

**A.** 常に最新（現時点で 37.0.3）を使えば問題ありません。adb と fastboot は後方互換です。

### Q5. `adb install --fastdeploy` が使えなくなりますか？

**A.** 37.0.3 で**非推奨**になり、将来のリリースで削除予定です。当面は `--deprecated-fastdeploy` フラグで使えますが、`android install` コマンドへの移行が推奨されています。

### Q6. AMAPI SDK は一般的なアプリ開発でも必要ですか？

**A.** 必要ありません。企業向けの端末管理（DPC、EMM、コンパニオンアプリなど）を作る人向けのライブラリです。

### Q7. 日本語の公式ページで Android 17 が見つからないのですが？

**A.** SDK Platform リリースノートの日本語版は、取得時点（最終更新 2026-10-02）では Android 16 までの記載でした。英語版や Android 17 の公式ドキュメント、Android Developers Blog を併せて確認してください。

### Q8. AppFunctions はすぐ使えますか？

**A.** Jetpack ライブラリは alpha で、Gemini との統合は限定的なテスター向けの非公開プレビューです。本番利用の前提で進めるのは時期尚早です。

---

## 14. 調査の限界と未確認事項

誠実さのため、確認できなかったことを明記します。

| 項目 | 状況 |
|---|---|
| **Android 17 の SDK Platform のリビジョン番号** | 日本語リリースノートに項目がなく、**未確認** |
| **Android 17 QPR2 の Pixel 以外への配信時期** | Pixel 向け安定版は **2026-11-10** に配信済み。他社端末（OEM）向けの提供時期はメーカーごとに異なり**未確認** |
| **Build-Tools 37.0.0** | 公式の Build-Tools リリースノートからは確認できず、オープンソースプロジェクトの変更履歴（二次情報）による。公式ページでの再確認を推奨 |
| **Android Studio の最新チャンネル表示** | 取得できたページ間で、Rabbit 3 が RC と Canary で食い違っていた。公式の Android Studio ダウンロードページで確認を推奨 |
| **Compose BOM の最新版** | 2026年8月版（`2026.08.00`）までを確認。その後の版は**未確認** |
| **API 37 の Google Play 要件化の時期** | 公式の日付は**未確認**（推測を第6章に記載） |
| **「著名で国際的な開発者の投稿」** | 一次情報として **Android Developers Blog の公式投稿**（Matthew McCullough 氏、Nick Butcher 氏による記事）を中心に参照。そのほか Android Authority、9to5Google などの専門メディアを使用。個人開発者の SNS 投稿は、検証可能性の観点から**根拠としては採用していない** |

---

## 15. 参照ソース一覧

### 15-1. ご指定の公式ページ（取得して内容を確認）

| No | タイトル | URL |
|---|---|---|
| 1 | SDK Platform リリースノート | <a href="https://developer.android.com/tools/releases/platforms?hl=ja" target="_blank" rel="noopener noreferrer">https://developer.android.com/tools/releases/platforms?hl=ja</a> |
| 2 | SDK Platform-Tools リリースノート | <a href="https://developer.android.com/tools/releases/platform-tools?hl=ja" target="_blank" rel="noopener noreferrer">https://developer.android.com/tools/releases/platform-tools?hl=ja</a> |
| 3 | Android Management SDK リリースノート | <a href="https://developers.google.com/android/management/sdk-release-notes?hl=ja" target="_blank" rel="noopener noreferrer">https://developers.google.com/android/management/sdk-release-notes?hl=ja</a> |

### 15-2. Android 17 の公式情報

| No | タイトル／筆者 | URL |
|---|---|---|
| 4 | Android 17 is here（Android Developers Blog。Matthew McCullough 氏、VP of Product Management, Android Developer） | <a href="https://android-developers.googleblog.com/2026/06/Android-17.html" target="_blank" rel="noopener noreferrer">https://android-developers.googleblog.com/2026/06/Android-17.html</a> |
| 5 | Behavior changes: Apps targeting Android 17 or higher | <a href="https://developer.android.com/about/versions/17/behavior-changes-17" target="_blank" rel="noopener noreferrer">https://developer.android.com/about/versions/17/behavior-changes-17</a> |
| 6 | Behavior changes: all apps | <a href="https://developer.android.com/about/versions/17/behavior-changes-all" target="_blank" rel="noopener noreferrer">https://developer.android.com/about/versions/17/behavior-changes-all</a> |
| 7 | Features and APIs（Android 17） | <a href="https://developer.android.com/about/versions/17/features" target="_blank" rel="noopener noreferrer">https://developer.android.com/about/versions/17/features</a> |
| 8 | Android 17 QPR1 Release notes | <a href="https://developer.android.com/about/versions/17/qpr1/release-notes" target="_blank" rel="noopener noreferrer">https://developer.android.com/about/versions/17/qpr1/release-notes</a> |
| 9 | Android 17 QPR2 Release notes | <a href="https://developer.android.com/about/versions/17/qpr2/release-notes" target="_blank" rel="noopener noreferrer">https://developer.android.com/about/versions/17/qpr2/release-notes</a> |
| 10 | The second beta of Android 17 | <a href="https://developer.android.com/blog/posts/the-second-beta-of-android-17" target="_blank" rel="noopener noreferrer">https://developer.android.com/blog/posts/the-second-beta-of-android-17</a> |

### 15-3. 開発ツールと配信要件

| No | タイトル／筆者 | URL |
|---|---|---|
| 11 | What's new in the Jetpack Compose August '26 release（Nick Butcher 氏、Product Manager, Jetpack Compose） | <a href="https://android-developers.googleblog.com/2026/08/jetpack-compose-august-2026-release.html" target="_blank" rel="noopener noreferrer">https://android-developers.googleblog.com/2026/08/jetpack-compose-august-2026-release.html</a> |
| 12 | Release notes for Android Studio preview | <a href="https://developer.android.com/studio/preview/features" target="_blank" rel="noopener noreferrer">https://developer.android.com/studio/preview/features</a> |
| 13 | Android Gradle plugin roadmap | <a href="https://developer.android.com/build/releases/gradle-plugin-roadmap.md.txt" target="_blank" rel="noopener noreferrer">https://developer.android.com/build/releases/gradle-plugin-roadmap.md.txt</a> |
| 14 | Target API level requirements for Google Play apps（Play Console ヘルプ） | <a href="https://support.google.com/googleplay/android-developer/answer/11926878" target="_blank" rel="noopener noreferrer">https://support.google.com/googleplay/android-developer/answer/11926878</a> |
| 15 | Meet Google Play's target API level requirement | <a href="https://developer.android.com/google/play/requirements/target-sdk" target="_blank" rel="noopener noreferrer">https://developer.android.com/google/play/requirements/target-sdk</a> |

### 15-4. 国際的に著名な専門メディア・報道（補助的に使用）

| No | タイトル | URL | 用途 |
|---|---|---|---|
| 16 | Android 17 stable release（Android Authority） | <a href="https://www.androidauthority.com/android-17-3561251/" target="_blank" rel="noopener noreferrer">https://www.androidauthority.com/android-17-3561251/</a> | Android 17 本体のリリース日程 |
| 17 | Android 17 QPR1 rollout（Android Authority。Mishaal Rahman 氏の Reddit 投稿を引用） | <a href="https://androidauthority.com/android-17-qpr1-rollout-3711654" target="_blank" rel="noopener noreferrer">https://androidauthority.com/android-17-qpr1-rollout-3711654</a> | QPR1 の内容 |
| 18 | Android 17 QPR1 hits Platform Stability with Beta 6（Android Authority） | <a href="https://www.androidauthority.com/android-17-qpr1-beta-6-3683590/" target="_blank" rel="noopener noreferrer">https://www.androidauthority.com/android-17-qpr1-beta-6-3683590/</a> | QPR1 の API 確定 |
| 19 | Google rolling out Android 17 QPR1 for Pixel（9to5Google） | <a href="https://9to5google.com/2026/09/15/android-17-qpr1-pixel/" target="_blank" rel="noopener noreferrer">https://9to5google.com/2026/09/15/android-17-qpr1-pixel/</a> | QPR1 の配信日 |
| 20 | android-emulator-runner の変更履歴（Dependabot の PR 経由） | <a href="https://github.com/NativeScript/android/pull/1995" target="_blank" rel="noopener noreferrer">https://github.com/NativeScript/android/pull/1995</a> | Build-Tools 37.0.0 の存在確認（**二次情報**） |

---

## 付録: 用語集

| 用語 | 意味 |
|---|---|
| **API レベル** | Android の各バージョンに対応する整数。Android 17 は 37 |
| **AGP** | Android Gradle Plugin。Gradle で Android アプリをビルドするためのプラグイン |
| **QPR** | Quarterly Platform Release。四半期ごとのプラットフォーム更新 |
| **Platform Stability** | SDK と NDK の API が確定するマイルストーン |
| **adb** | Android Debug Bridge。端末とやり取りするコマンド |
| **fastboot** | ブートローダー経由で端末にシステムイメージを書き込むコマンド |
| **BOM** | Bill of Materials。関連ライブラリのバージョンをまとめて管理する仕組み |
| **PiP** | Picture-in-Picture。小さな浮かぶウィンドウでの表示 |
| **ECH** | Encrypted Client Hello。TLS 接続時の接続先名を暗号化する仕組み |
| **PQC** | Post-Quantum Cryptography。量子コンピュータにも耐性のある暗号 |
| **DPC / EMM / ADP** | 企業向け端末管理の関連用語（第9章参照） |

---

*本ガイドは 2026年12月3日時点の調査に基づきます。Android のバージョンやツールは頻繁に更新されるため、実際の作業の前に、第15章の公式ページで最新情報を確認してください。*
