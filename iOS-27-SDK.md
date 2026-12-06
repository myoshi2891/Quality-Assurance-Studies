# iOS 最新SDK 入門ガイド（Xcode 27.2 / iOS 27.2 SDK / Swift 6.4）

> **情報基準日：2026年12月3日**
> 対象読者：iOSアプリ開発をこれから始める方、または Xcode 26 から Xcode 27 へ移行する方
> 読み終えたときのゴール：「SDKとは何か」を説明でき、Xcode 27 の環境を整え、2027年4月の提出要件に向けて何をすべきか判断できる

---

## 0. このガイドについて

💡 この章では、ガイド全体の読み方と、情報の信頼度の見分け方を説明します。ここを先に読んでおくと、後の章で出てくる「公式」「報道」といったラベルの意味が分かります。

### 0.1 このガイドの作り方

iOS の SDK（＝アプリを作るための部品・道具・説明書のセット）は、年に1回の大型更新と、その後の小さな更新で変わります。情報が古いと、存在しない手順を試して時間を失うことになります。そのため、このガイドは次の順で情報を集めて書いています。

1. Apple 公式ページ（Xcode のシステム要件、Apple Developer ニュース、リリースノート）
2. Swift 公式ブログ（swift.org）
3. 著名で国際的な開発者・専門メディアの記事（Antoine van der Lee、Matt Massicotte、Michael Tsai、John Gruber、Kodeco、InfoQ など）
4. 報道（MacRumors 系、9to5Mac、Mac Observer など）

### 0.2 信頼度ラベル

文中の情報には、出どころを示すラベルを付けています。

| ラベル | 意味 | 扱い方 |
|---|---|---|
| 【公式】 | Apple または swift.org が公開している一次情報 | そのまま信頼してよい |
| 【開発者】 | 実務で有名な開発者・技術メディアの記事 | 公式と食い違うときは公式を優先 |
| 【報道】 | ニュースサイトの記事 | 日付や数字は公式ページで再確認する |
| 【要確認】 | 情報源が1つだけ、または公式に書かれていない | 実装や提出の前に必ず公式で確認する |

### 0.3 このガイドで扱わないこと

- iOS 27 のユーザー向け機能（Siri の使い方など）は扱いません。開発者向けの SDK に絞ります。
- 各 API の完全なリファレンスは扱いません。入口と「次に読む公式ページ」を示します。

### 0.4 目次

1. SDK とは何か（基礎）
2. 2026年12月3日時点の最新状況
3. Step 1：開発環境を用意する
4. Step 2：SDK バージョンとデプロイメントターゲットを理解する
5. Step 3：App Store 提出要件（2027年4月に向けて）
6. Step 4：iOS 27 SDK の新機能ツアー
7. Step 5：既存アプリを iOS 27 SDK に移行するチェックリスト
8. Step 6：Swift 6.4 入門
9. Step 7：Xcode 27 の AI エージェントと Device Hub
10. Step 8：iPhone Duo（折りたたみ iPhone）への対応
11. Step 9：はじめてのハンズオン
12. 参考にした情報源（URL 一覧）
13. よくある質問と学習ロードマップ

📖 このセクションで登場した用語

- SDK：Software Development Kit の略。アプリを作るために必要な部品・ツール・説明書をまとめたもの
- 一次情報：その情報を出した本人（今回は Apple）が直接公開している情報
- リリースノート：新しい版で何が変わったか、どんな既知の不具合があるかを書いた文書

---

## 1. SDK とは何か（基礎）

💡 この章では、Xcode・SDK・Swift・iOS という4つの言葉の関係を整理します。この関係が分かると、後の章で出てくるバージョン表が読めるようになります。

### 1.1 なぜ最初にこの話をするのか

iOS 開発の資料では「Xcode 27.2 は iOS 27.2 SDK を含み、Swift 6.4 を使います」のように、似た名前が並びます。それぞれが別のものだと分からないまま読むと、バージョン表の意味が取れません。先に役割を分けて理解しておくためです。

### 1.2 日常の例え：家具の DIY（自分で組み立てる家具）

| 開発の用語 | 例えるなら | 説明 |
|---|---|---|
| Mac | 作業部屋 | 開発作業をする場所 |
| Xcode | 作業台と道具箱 | コードを書く・ビルドする・試すための Apple 製アプリ |
| SDK | 部品と組み立て説明書のセット | iOS の機能を呼び出すための部品（API）が入っている |
| Swift | 説明書を書く言語 | アプリの中身を書くプログラミング言語 |
| iOS | 完成した家具を置く部屋 | アプリが実際に動く OS |
| シミュレータ | 模型の部屋 | Mac の中で iPhone 風の環境を再現する仕組み |

「新しい説明書（SDK）を使うと、新しい部品（新機能）が使えるようになります。ただし、完成品を置く部屋（利用者の iOS）が古いと、新しい部品は動きません」。この点が、第4章で説明する「デプロイメントターゲット」の話につながります。

### 1.3 全体の関係図

この図は、Mac からアプリが利用者に届くまでの流れを表しています。左から右へ読み進めてください。

```mermaid
flowchart LR
    Mac["Mac macOS Tahoe 26.6以降"] --> Xcode["Xcode 27.2"]
    Xcode --> SDK["iOS 27.2 SDK"]
    Xcode --> Swift["Swift 6.4 コンパイラ"]
    SDK --> App["あなたのアプリ"]
    Swift --> App
    App --> Sim["シミュレータで動作確認"]
    App --> Device["実機 iPhone で動作確認"]
    App --> Store["App Store Connect にアップロード"]
```

各ノードの意味：

- 「Mac」：Xcode 27.2 を動かすための土台。macOS Tahoe 26.6 以降が必要です【公式】
- 「Xcode 27.2」：開発の中心になるアプリ。SDK と Swift コンパイラを内側に含みます
- 「iOS 27.2 SDK」：iOS の機能を呼び出すための部品一式
- 「Swift 6.4 コンパイラ」：Swift で書いたコードを、iPhone が実行できる形に変換する部分
- 「あなたのアプリ」：SDK の部品と Swift のコードを組み合わせて作ったもの
- 「シミュレータ」「実機」「App Store Connect」：確認と配布の3つの出口

### 1.3.1 補足：OS の番号がそろった

2025年の「iOS 26」から、iOS・iPadOS・macOS・tvOS・watchOS・visionOS の番号が同じ年号ベースにそろいました。2026年の世代はすべて「27」です【公式】。そのため、Swift 6.4 では「全 Apple プラットフォームで 27 以降」を1語で書ける `anyAppleOS` が追加されました【開発者：Michael Tsai 経由の Khoa Pham の引用、Kodeco】。第8章で扱います。

📖 このセクションで登場した用語

- Xcode：Apple が提供する統合開発環境（IDE＝コードを書く・動かす・直す作業を1つにまとめたアプリ）
- API：アプリが OS の機能を呼び出すための窓口
- ビルド：書いたコードを、実行できるアプリの形に組み上げること
- コンパイラ：人間が読めるコードを、機械が実行できる形に変換するプログラム
- シミュレータ：Mac 上で iPhone や iPad の動きを再現する仕組み
- 実機：本物の iPhone や iPad のこと

---

## 2. 2026年12月3日時点の最新状況

💡 この章では、「今日、どのバージョンを使えばよいか」を決めるための早見表と、ここまでの経緯を示します。

### 2.1 なぜバージョン表を読むのか

Xcode のバージョンごとに、使える macOS、含まれる SDK、動かせる iOS の範囲が決まっています。組み合わせを間違えると、インストールできない、アップロードを拒否される、といった問題が起きます。表で先に確認しておくと、この種の失敗を避けられます。

### 2.2 Xcode バージョン早見表（Apple 公式ページより抜粋）

出典：Apple Developer「SDKおよびシステム要件」【公式】

| Xcode | 必要な macOS | 含まれる iOS SDK | アプリのデプロイ対象 | 実機・シミュレータの対応 | Swift |
|---|---|---|---|---|---|
| 27.2 | macOS Tahoe 26.6 以降 | iOS 27.2 | iOS 15〜27 | iOS 17 以降 | 6.4 |
| 27.1 | macOS Tahoe 26.6 以降 | iOS 27.1 | iOS 15〜27 | iOS 17 以降 | 6.4 |
| 27 | macOS Tahoe 26.6 以降 | iOS 27 | iOS 15〜27 | iOS 17 以降 | 6.4 |
| 26.6 | macOS Tahoe 26.2〜26.x | iOS 26.5 | iOS 15〜26.5 | iOS 15 以降 | 6.3 |
| 26 | macOS Sequoia 15.6 以降 | iOS 26 | iOS 15〜26 | iOS 15 | 6.2 |

この表から分かることが3つあります。

1. **27 系の Xcode は macOS Tahoe 26.6 以降が必須です。** Mac が古い OS のままだと Xcode 27 は入りません。
2. **Xcode 27 は、iOS 15・16 の実機やシミュレータでのデバッグができません。** アプリの対象としては iOS 15 まで指定できますが、動作確認ができるのは iOS 17 以降です。iOS 15・16 の端末でデバッグしたい場合は Xcode 26.x が必要ですが、Swift 6.4 の新構文や iOS 27 SDK の API を使うソースはそのままではビルドできず、Xcode 26 で作ったビルドは Xcode 27 で生成したバイナリの検証にはなりません。Xcode 27 のバイナリを iOS 15・16 の実機で検証するには、4.4 の TestFlight を使う方法を参照してください。
3. **今日時点の安定版は Xcode 27.2 です。** 新規の学習や開発では、安定版の Xcode 27.2 を使います。

### 2.3 「27.1 RC」という表記について

私が取得した時点の Apple 公式ページの表では、27.1 の行に「RC（リリース候補版）」と書かれていました。一方で、Mac Observer は「Xcode 27.1（ビルド 27A9275）は2026年10月15日にリリースされた」と報じ、Apple のリリースノートの文面を引用しています【報道】。Apple の「ソフトウェアリリース」ページにも「Xcode 27.1 (27A9275)」が掲載されています【公式】。

この食い違いは、表の更新が遅れていることが原因と考えられます【要確認】。インストールするときは、Mac App Store か Apple Developer の「ダウンロード」ページで、表示される最新版を確認してください。

### 2.4 Swift のバージョン

Xcode 27 系には Swift 6.4 が入っています【公式】。swift.org のインストールページには、取得時点で「6.4.3」と表示されていました【公式】。Xcode 付属のものを使う限り、自分で Swift を別にインストールする必要はありません。

### 2.5 ここまでの経緯（時系列）

この図は、2026年2月から2027年4月までの主な出来事を時間順に並べたものです。左から右へ読んでください。

```mermaid
flowchart LR
    T1["2026年2月3日 SDK最低要件を予告"] --> T2["2026年4月28日 iOS 26 SDK が最低要件に"]
    T2 --> T3["2026年6月8日 WWDC26 Xcode 27 ベータ公開"]
    T3 --> T4["2026年9月9日 iOS 27 向け提出開始 Xcode 27 RC"]
    T4 --> T5["2026年9月14日 iOS 27 配信開始"]
    T5 --> T6["2026年10月15日 Xcode 27.1 リリース"]
    T6 --> T7["2026年10月23日 iPhone Duo 発売 iOS 27.1 搭載"]
    T7 --> T8["2026年12月3日 今日"]
    T8 --> T9["2027年4月 iOS 27 SDK が最低要件に"]
```

各ノードの意味：

- 「SDK最低要件を予告」：Apple が「4月28日以降は iOS 26 SDK 以降でビルドすること」と告知した日【公式】
- 「iOS 26 SDK が最低要件に」：この日以降、Xcode 26 以降でビルドしたアプリだけがアップロードできます【公式】
- 「WWDC26」：Apple の開発者会議。Xcode 27 と iOS 27 のデベロッパベータが公開されました【公式】
- 「iOS 27 向け提出開始」：Xcode 27 の RC が配布され、iOS 27 向けアプリの審査提出が始まりました【公式】
- 「iOS 27 配信開始」：利用者への配信日は9月14日と報じられています【報道：MacTech】
- 「Xcode 27.1 リリース」：iPhone Duo 向けの iOS 27.1 SDK が正式版になりました【報道：Mac Observer】
- 「iPhone Duo 発売」：折りたたみ iPhone。出荷時から iOS 27.1 を搭載します【報道：9to5Mac】
- 「2027年4月」：次の最低要件の開始時期。正確な日付は未公表です（第5章）

📖 このセクションで登場した用語

- ベータ版：正式公開前の試験版。不具合が残っている可能性がある
- RC（Release Candidate）：リリース候補版。大きな問題がなければ、そのまま正式版になる版
- デプロイメントターゲット：アプリが動作対象とする最も古い iOS のバージョン
- デバッグ：不具合の原因を調べて直す作業
- ビルド番号：同じ「27.1」でも内部で区別するための識別子（例：27A9275）

---

## 3. Step 1：開発環境を用意する

💡 この章では、Xcode 27.2 を Mac に入れて、正しく入ったかをコマンドで確かめるところまで進めます。

### 3.1 なぜ先に確認するのか

Xcode は容量が大きく、インストールに時間がかかります。入れてから「Mac の OS が古くて起動できない」と気づくと、半日分の手間が無駄になります。そのため、最初に条件を確認します。

### 3.2 手順の全体像

この図は、環境づくりの判断の流れを表しています。上から下へ読み進めてください。

```mermaid
flowchart TD
    S1["Step 1 Mac のチップと macOS バージョンを確認"] --> EQ0{"Apple シリコン搭載の Mac か"}
    EQ0 -->|いいえ Intel Mac| NOINTEL["別のビルド用マシン（Apple シリコン Mac など）を用意"]
    EQ0 -->|はい| EQ1{"macOS Tahoe 26.6 以降か"}
    EQ1 -->|はい| S2["Step 2 Xcode 27.2 をインストール"]
    EQ1 -->|いいえ| S1B["macOS をアップデート"]
    S1B --> S2
    S2 --> S3["Step 3 初回起動でコンポーネントを導入"]
    S3 --> S4["Step 4 コマンドで版数を確認"]
    S4 --> EQ2{"iOS 27.2 SDK と表示されるか"}
    EQ2 -->|はい| OK["環境づくり完了"]
    EQ2 -->|いいえ| FIX["xcode-select で使う Xcode を切り替える"]
    FIX --> S4
```

各ノードの意味：

- 「Apple シリコン搭載の Mac か」（ひし形）：Xcode 27 の実行環境を確認します。Intel Mac では Xcode 27 を利用できないため、別のビルド用マシンが必要です
- 「macOS Tahoe 26.6 以降か」（ひし形）：Apple シリコン搭載 Mac が Xcode 27 系の macOS 必須条件を満たすか判定します【公式】
- 「Xcode 27.2 をインストール」：Mac App Store、または Apple Developer のダウンロードページから入れます
- 「初回起動でコンポーネントを導入」：初めて起動すると、追加部品の導入を求められるので許可します
- 「xcode-select で切り替える」：Xcode を複数入れている場合に、どの Xcode を使うか指定します

### 3.3 手順（ステップバイステップ）

**手順1：Mac のチップと macOS バージョンを確認します。**
画面左上の Apple メニューから「このMacについて」を開き、チップが Apple シリコンであることと macOS のバージョンを見ます。Intel Mac の場合は Xcode 27 を入れられないため、別のビルド用マシンを用意してください。Apple シリコン搭載 Mac で macOS が 26.6 より古い場合は、「システム設定」の「一般」にある「ソフトウェアアップデート」で更新します。

**手順2：Xcode 27.2 をインストールします。**
Apple 公式ページの案内では、Xcode は Mac App Store から入れます。ベータ版を試したい場合は、Apple Developer の「ダウンロード」ページを使います【公式】。

**手順3：初回起動します。**
Xcode を開くと、追加コンポーネントの導入を求められます。画面の指示に従って許可し、完了まで待ちます。

**手順4：ターミナルで確認します。**
次のコマンドで、使っている Xcode と SDK の版を確かめます。

```bash
# 今使っている Xcode の版とビルド番号を表示する。
# 27.2 なら「Xcode 27.2」と対応するビルド番号が表示される想定。
# 想定とずれている場合は、別の版の Xcode を参照している可能性が高い。
xcodebuild -version

# この Xcode で使える SDK の一覧を表示する。
# iOS・iPadOS・macOS などの行が並び、iOS の行に 27.2 が含まれることを確認する。
xcodebuild -showsdks

# ローカルで現在選択されている Xcode の、実機向け iOS SDK の版だけを表示する。
# 手元のコマンドライン環境の確認に使う（提出物の SDK 確認は下の注意を参照）。
xcrun --sdk iphoneos --show-sdk-version

# Swift コンパイラの版を表示する。6.4 系であれば Xcode 27 系を使えている。
swift --version
```

> 注意：`xcrun --sdk iphoneos --show-sdk-version` が示すのは、ローカルのコマンドラインで現在選ばれている SDK です。提出要件（iOS 27 SDK 以降）を満たしているかは、実際に提出するアーカイブのビルドに使われた SDK（アーカイブ内の `Info.plist` の `DTSDKName` や、Xcode・CI・Xcode Cloud のビルド設定）で確認してください。

**手順5：Xcode が複数入っている場合は、使う版を切り替えます。**

```bash
# 現在選ばれている Xcode の場所を表示する。
# ここが古い Xcode を指していると、上のコマンドも古い版の値を返してしまう。
xcode-select -p

# 使う Xcode を切り替える。パスは自分の環境に合わせて書き換える。
# sudo が必要なのは、Mac 全体の設定を変更するため。
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
```

### 3.4 つまずきやすい点

| 症状 | 考えられる原因 | 対処 |
|---|---|---|
| Xcode が起動しない | macOS が 26.6 より古い | macOS を更新する |
| `xcodebuild -version` が古い版を返す | 古い Xcode が選ばれている | `xcode-select -s` で切り替える |
| iOS 15・16 の実機で動作確認できない | Xcode 27 は実機デバッグが iOS 17 以降（また Xcode 26.6 は macOS 27 では非対応） | Xcode 26 でデバッグする場合は対応する macOS 26 環境を維持するか、Xcode 27 のビルドを TestFlight 経由で実機実行（デバッグなし）で確認する【公式】 |
| Xcode Cloud で 27.1 SDK が使われない | 既定の環境が 27.0 のままの時期があった | ワークフローで環境を 27.1 に手動指定する【開発者フォーラム：2026年10月の報告】 |

最後の行は、Apple Developer Forums に投稿された事例です。Xcode Cloud の既定環境は変わる可能性があるため、現在の状態はワークフロー設定画面で確認してください【要確認】。

📖 このセクションで登場した用語

- ターミナル：文字でコンピュータに命令を出すアプリ
- コマンド：ターミナルに入力する命令
- Xcode Cloud：Apple が提供するクラウド上の自動ビルド・テストの仕組み
- ワークフロー：Xcode Cloud で「いつ・何をビルドするか」を決めた設定
- sudo：管理者権限でコマンドを実行する指示

---

## 4. Step 2：SDK バージョンとデプロイメントターゲットを理解する

💡 この章では、「ビルドに使う SDK」「アプリが対象とする最低 iOS」「利用者の端末の iOS」という3つの数字の違いを説明します。この違いが分からないと、新機能を使ったときに古い端末でアプリが落ちる原因を追えません。

### 4.1 なぜ3つの数字を分けて考えるのか

アプリを作る人は最新の SDK で新機能を使いたい一方、利用者の端末は古い iOS のままのことがあります。1つの数字では、この両方を表現できません。そこで、役割の違う3つの数字を別々に管理します。

### 4.2 日常の例え：最新の調理器具で作る料理

- **ビルドに使う SDK**：キッチンにある最新の調理器具。新しい器具があるほど、新しい料理を作れます。
- **デプロイメントターゲット**：お客さんの条件。「少し古い食卓のお客さんにも出したい」と決めると、古い食卓でも出せる料理に限る必要があります。
- **利用者の端末の iOS**：実際のお客さんの食卓。ここで料理が成立するかどうかが最終判断です。

### 4.3 3つの数字の関係図

この図は、3つの数字がどの場面で効くのかを表しています。上から下へ読み進めてください。

```mermaid
flowchart TD
    A["ビルドに使う SDK 例 iOS 27.2"] --> B["コードで呼べる API の範囲が決まる"]
    C["デプロイメントターゲット 例 iOS 15"] --> D["アプリが動作対象とする最低 iOS が決まる"]
    B --> E{"新しい API を使うか"}
    D --> E
    E -->|使う| F["利用可否の分岐を書く if available"]
    E -->|使わない| G["そのまま全対象 iOS で動く"]
    F --> H["利用者の iOS が新しければ新機能 古ければ代替表示"]
```

各ノードの意味：

- 「ビルドに使う SDK」：Xcode に入っている SDK の版。新しいほど呼べる API が増えます
- 「デプロイメントターゲット」：Xcode の設定で決める「最低でもこの iOS では動かす」という線
- 「新しい API を使うか」（ひし形）：新機能を使う場合は、古い iOS で呼ばれないよう分岐が必要です
- 「利用可否の分岐を書く」：`#available` や `@available` というコードの書き方を使います

### 4.4 Xcode 27 での具体的な数字

Apple 公式の表から、Xcode 27 系の数字を読み取ります【公式】。

| 項目 | Xcode 27 系の値 | 意味 |
|---|---|---|
| ビルドに使う SDK | iOS 27（27.2 では iOS 27.2） | 呼べる API の上限 |
| デプロイメントターゲットの範囲 | iOS 15〜27 | アプリの最低対応 iOS として指定できる範囲 |
| 実機デバッグ | iOS 17 以降 | 動作確認ができる端末の iOS |
| シミュレータ | iOS 17 以降 | Mac 上で動作確認できる iOS |

ここで注意してください。「iOS 15 を最低対応にできる」ことと、「iOS 15 の端末で Xcode 27 から動作確認できる」ことは別です。iOS 15・16 の端末まで対応する場合は、動作確認に別の手段（Xcode 26.x の併用や、TestFlight での実機配布など）を用意する必要があります。

### 4.5 コードで見る：利用可否の分岐

次のコードは、iOS 26 で導入された Liquid Glass（半透明のガラス風デザイン）を使い、古い OS では従来の素材表示に切り替える例です。出典の記事【開発者：Kodeco】にある書き方を、学習用に整理したものです。

```swift
import SwiftUI

extension View {
    // この関数は iOS 26 で追加された glassEffect を呼ぶため、
    // 「26 以降でのみ使える」と宣言する。宣言がないと、古い OS 向けのビルドでエラーになる。
    // Swift 6.4 の anyAppleOS を使うと、iOS・macOS・tvOS・watchOS・visionOS を
    // 1語でまとめて指定できる。これまでは5つの OS 名を並べて書く必要があった。
    @available(anyAppleOS 26, *)
    func glassCard() -> some View {
        padding()
            .glassEffect(.regular, in: .rect(cornerRadius: 16))
    }

    // 利用者の OS に応じて見た目を切り替える関数。
    // 「古い OS では何も表示されない」という事態を防ぐため、必ず else 側に代替を用意する。
    @ViewBuilder
    func adaptiveCard() -> some View {
        if #available(anyAppleOS 26, *) {
            glassCard()
        } else {
            padding().background(.ultraThinMaterial, in: .rect(cornerRadius: 16))
        }
    }
}
```

### 4.6 SDK を選ぶときの判断の目安

| やりたいこと | 選ぶ SDK・設定 | 理由 |
|---|---|---|
| 今すぐ App Store に提出する | Xcode 26 以降のビルド | 2026年4月28日以降の最低要件を満たすため【公式】 |
| 2027年4月以降も提出する | Xcode 27 系（iOS 27 SDK 以降） | 次の最低要件のため【公式】 |
| iPhone Duo に最適化する | Xcode 27.1 以降（iOS 27.1 SDK 以降） | 画面全体を使う表示は 27.1 SDK 以降で有効【公式】 |
| iOS 15・16 の実機で確認する | Xcode 26.x を併用 | Xcode 27 は実機デバッグが iOS 17 以降のため【公式】 |

📖 このセクションで登場した用語

- デプロイメントターゲット：アプリが動作対象とする最も古い iOS のバージョン（Xcode の設定項目）
- `#available`：「この OS 以降なら」という条件で処理を分けるコードの書き方
- `@available`：「この OS 以降でのみ使える」と、関数や型に宣言する書き方
- Liquid Glass：iOS 26 で導入された、ガラスのように見える半透明のデザイン言語
- TestFlight：Apple が提供する、テスト版アプリを関係者に配る仕組み

---

## 5. Step 3：App Store 提出要件（2027年4月に向けて）

💡 この章では、アプリを App Store に出すために「どの SDK でビルドすべきか」を、過去から今後まで整理します。期限を知らないと、提出直前にアップロードを拒否されるためです。

### 5.1 なぜ提出要件を確認するのか

App Store Connect（アプリを App Store に出すための Apple の管理サイト）は、古い SDK でビルドしたアプリを受け付けなくなる時期があります。要件を満たさないと、修正版のリリースも止まります。切り替えは多くの年で春ごろに行われており（2024年4月29日、2026年4月28日など）、毎年この確認が必要です【公式：近日適用開始の要件】。

### 5.2 要件の一覧

| 開始時期 | 要件 | 出典 |
|---|---|---|
| 2026年4月28日から（適用中） | iOS・iPadOS・tvOS・visionOS・watchOS のアプリは、それぞれ 26 SDK 以降でビルドする | 【公式】2026年2月3日のニュース |
| 2026年9月9日から（適用中） | iOS・iPadOS アプリは、デプロイメントターゲットを iOS 13 以降にする | 【報道】Mac Observer |
| 2027年4月から | iOS・iPadOS アプリは iOS 27・iPadOS 27 SDK 以降でビルドする。tvOS・visionOS・watchOS も各 27 SDK 以降 | 【公式】2026年9月9日のニュース |
| 2027年4月から | iOS・iPadOS アプリは iOS 15 以降を対象にする | 【公式】Apple の提出ページの抜粋、【報道】Mac Observer |

2027年4月からの「iOS 15 以降」は Apple の提出ページの抜粋でも確認できる公式要件です【公式】。2026年9月9日からの「iOS 13 以降」は報道（Mac Observer）が Apple の提出ページを引用したものです。いずれも提出前に Apple の「アプリの提出」ページで最新情報を再確認してください。

### 5.3 提出判断の流れ

この図は、「自分のアプリを今出せるか」を判断する流れを表しています。上から下へ読み進めてください。

```mermaid
flowchart TD
    PStart["アプリを提出したい"] --> PQ1{"Xcode 26 以降でビルドしたか"}
    PQ1 -->|いいえ| NG1["今は提出できない Xcode を更新する"]
    PQ1 -->|はい| PQ2{"今日は2027年3月以前か"}
    PQ2 -->|はい| OK1["現行の SDK 要件を満たす（デプロイメントターゲットや5.5・5.6の提出条件も別途確認）"]
    PQ2 -->|いいえ| PQ3{"iOS 27 SDK 以降でビルドしたか"}
    PQ3 -->|はい| OK2["2027年4月以降の SDK 要件を満たす（デプロイメントターゲット iOS 15 以降も別途確認）"]
    PQ3 -->|いいえ| NG2["Xcode 27 系で再ビルドする"]
```

各ノードの意味：

- 「Xcode 26 以降でビルドしたか」（ひし形）：2026年4月28日以降の最低要件です【公式】
- 「今日は2027年3月以前か」（ひし形）：2027年4月の正確な日付は未公表のため、余裕を持って3月までに移行しておく考え方です
- 「Xcode 27 系で再ビルドする」：iOS 27 SDK を含む Xcode 27 系で作り直します

### 5.4 正確な日付は未公表

2027年4月の「何日から」は、Apple が公表していません。Apple Developer Forums では、利用者が「3月時点で Xcode 26 を使えるか」と質問し、Apple の担当者が「将来の SDK 要件の正確な日付は、正式な発表前には開示できない」と回答しています【公式フォーラム】。

そのため、このガイドでは「4月」としか書けません。春休みに慌てないために、2027年2月ごろまでに Xcode 27 系でのビルドとテストを済ませておくことをおすすめします。あと約4か月あります。

### 5.5 iOS 27 SDK で追加される提出時の注意

2026年9月9日の Apple ニュースでは、提出に関する次の準備も案内されています【公式】。

| 項目 | 内容 |
|---|---|
| 年齢制限の質問 | 新しい「利用時間の許可（Time Allowances）」に関連し、ソーシャルメディア機能がある場合は App Store Connect で申告する |
| App Store の素材 | 新しい製品ページのヘッダと検索結果用の素材が用意されている |
| macOS 27 | Apple シリコン専用。Intel Mac と Rosetta をサポートする最後の版は macOS 26 |

また、2027年4月以降の提出では、iOS 27.1 SDK 以降を使用してビルドしたアプリについて iPhone Duo 向けのスクリーンショットが必要になります【公式】。

### 5.6 iOS 27 SDK でビルドしたアプリに必要な追加の条件

iOS 27 SDK のリリースノートには、「最新 SDK でビルドしたアプリ」に影響する条件が書かれています【公式】。次の2つは、提出の拒否や起動失敗に直結するため、先に知っておいてください。

| 条件 | 内容 |
|---|---|
| 起動画面（Launch Screen）が必須 | 27.0 SDK でビルドする iOS・iPadOS アプリは、Info.plist に `UILaunchStoryboardName`、`UILaunchStoryboards`、`UILaunchScreen`、`UILaunchScreens` のいずれかが必要。ない場合、App Store が 27.0 SDK でビルドしたアプリの受付を始めた時点で拒否される |
| シーンベースのライフサイクルが必須 | iOS 27 SDK でビルドしたアプリは、UIKit の「シーンベースのライフサイクル」に移行していないと iOS 27 以降で起動に失敗する（iOS 26 以前では未移行のままでも起動できる） |

📖 このセクションで登場した用語

- App Store Connect：アプリの提出・管理をする Apple のウェブサイト
- Info.plist：アプリの名前や設定を書いた設定ファイル
- Launch Screen：アプリ起動の瞬間に表示される画面
- シーンベースのライフサイクル：iPad の複数ウィンドウなどに対応した、UIKit の新しいアプリ起動の仕組み
- Rosetta：Intel 向けアプリを Apple シリコンの Mac で動かす変換の仕組み

---

## 6. Step 4：iOS 27 SDK の新機能ツアー

💡 この章では、iOS 27 SDK の新機能を「初学者が最初に知っておくべき順」に紹介します。全部を一度に覚える必要はありません。どこに何があるかを把握するための地図として読んでください。

### 6.1 なぜ全体の地図が先なのか

新機能は数百あり、全部を追うと時間が足りません。「自分のアプリに関係がある領域はどこか」を先に見つけると、読む範囲を絞れます。

### 6.2 新機能の地図

この図は、iOS 27 SDK の新機能を5つの領域に分けたものです。中央から外側へ、領域ごとに読んでください。

```mermaid
flowchart LR
    NEWSDK["iOS 27 SDK の新機能"] --> NUI["画面とデザイン"]
    NEWSDK --> NAI["AI と Siri 連携"]
    NEWSDK --> NSW["SwiftUI と UIKit の変更"]
    NEWSDK --> NDATA["データ 配信 計測"]
    NEWSDK --> NDEV["開発ツール"]
    NUI --> NUI1["Liquid Glass 透明度スライダー"]
    NUI --> NUI2["iPhone アプリのサイズ変更対応"]
    NAI --> NAI1["Foundation Models"]
    NAI --> NAI2["Core AI"]
    NAI --> NAI3["App Intents"]
    NSW --> NSW1["State がマクロに"]
    NSW --> NSW2["Document API"]
    NDATA --> NDATA1["Background Assets"]
    NDATA --> NDATA2["MetricKit 新 API"]
    NDEV --> NDEV1["コーディングエージェント"]
    NDEV --> NDEV2["Device Hub"]
```

各ノードの意味：

- 「画面とデザイン」：利用者に見える部分の変化
- 「AI と Siri 連携」：端末内の AI モデルや Siri から、アプリの機能を呼べるようにする仕組み
- 「SwiftUI と UIKit の変更」：画面を作るコードに影響する変更。既存アプリの修正が必要になる可能性がある領域
- 「データ 配信 計測」：アプリの配信やパフォーマンス計測に関する変更
- 「開発ツール」：Xcode 側の新機能

### 6.3 画面とデザイン

**透明度スライダー**：設定アプリに、Liquid Glass の透明度を利用者が調整できるスライダーが追加されました。SwiftUI で作ったアプリは、コードを変えなくても、更新された見た目と透明度の調整に追従します【公式：Apple ニュースルーム、開発者：DEV Community】。

**iPhone アプリのサイズ変更**：iOS 27 では、iPhone アプリもウィンドウのサイズ変更に対応する前提になります。Mac の iPhone ミラーリングや、iPhone Duo の開閉が理由です。Xcode 27 の Live Previews にはサイズ変更用のハンドルが付き、画面サイズの変化をその場で試せます【公式：WWDC26「What's new in SwiftUI」】。

**メニューのアイコンが減る**：iPadOS 27 と macOS 27 のメニューバーでは、項目の画像（シンボル）が原則として非表示になります。残したい場合は、`labelStyle(_:)` に `.titleAndIcon` を指定します【公式：iOS 27 リリースノート】。

### 6.4 AI と Siri 連携

| フレームワーク | 一言で言うと | 初学者向けの補足 |
|---|---|---|
| Foundation Models | 端末内の Apple の AI モデルを Swift から呼ぶ仕組み | iOS 26 で登場。27 では Dynamic Profiles（実行中にモデル・ツール・指示を切り替える機能）と Evaluations フレームワーク（AI 機能の動作を検証する仕組み）が加わった。新しい言語モデルのプロトコルを実装した他社のモデルも、アプリに組み込める【公式：iOS 27 の What's new、Apple ニュースルーム】 |
| Core AI | 自分で用意した AI モデルを端末内で動かす新フレームワーク | Apple シリコンの Neural Engine（AI 計算専用の回路）を前提に設計【公式】 |
| App Intents | アプリの機能や内容を Siri やショートカットに公開する仕組み | 27 では、インテントスキーマや「画面上の内容を Siri に伝える」View Annotations API が追加【公式】 |

Foundation Models を呼ぶ最小の形は、次のとおりです。iOS 26 で導入された基本の書き方で、iOS 27 の追加機能は公式の「What's new in the Foundation Models framework」を参照してください。

```swift
import FoundationModels

// 端末内の言語モデルに質問を送り、文字列の回答を受け取る関数。
// async（非同期）にするのは、モデルの応答に時間がかかり、
// その間に画面が固まらないようにするため。
@available(iOS 26, *)
func askModel() async throws -> String {
    // セッション（会話の単位）を作る。会話の履歴はこのセッションが覚える。
    let session = LanguageModelSession()

    // 質問を送って、回答を待つ。try が必要なのは、モデルが使えない場合などに失敗しうるため。
    let response = try await session.respond(to: "iOS の SDK を一言で説明してください")

    // 回答の本文だけを取り出して返す。
    return response.content
}

// 呼び出し側では #available で OS バージョンを確認し、iOS 26 未満や失敗時の代替表示を用意する。
func fetchAnswer() async -> String {
    guard #available(iOS 26, *) else {
        return "この機能は iOS 26 以降で利用できます。"
    }
    do {
        return try await askModel()
    } catch {
        return "現在、端末内モデルを利用できません。"
    }
}
```

Core AI については、iOS 27 のリリースノートに、モデルを使うアプリの注意が書かれています【公式】。

- バックグラウンドでの Neural Engine の利用は制限され、使う場合は新しい権限（エンタイトルメント）`com.apple.developer.background-tasks.continued-processing.inference` が必要になりました。
- Neural Engine のメモリ使用量が、システムではなくアプリ側の使用量として計上されます。Instruments の Allocations で確認できます。

Apple Intelligence の機能は、対応する地域・端末でのみ使えます【公式：Apple ニュースルーム】。端末内モデルが使えない場合の代替表示を、必ず用意してください。

### 6.5 SwiftUI の主な変更

| 変更 | 内容 | 初学者が気をつける点 |
|---|---|---|
| `@State` がマクロになった | 初期値の式（例：`Model()`）を、画面が作り直されるたびに実行しなくなる | iOS 17 相当まで同じ動作になる【公式】 |
| `ViewBuilder` が `ContentBuilder` に | ビルド時間の短縮が目的 | 名前の変更に伴う互換性の注意が TN3211 にある【公式】 |
| Document API の拡張 | `ReadableDocument` `WritableDocument` `Document` が追加。`FileDocument` は非推奨に | `Document` は iOS 27 以降で利用可能なため、古い iOS を対象とするアプリでは無条件に `FileDocument` を置き換えられない。古い対象では既存の Document API を維持するか、別実装を用意する【公式】 |
| ツールバー | `visibilityPriority`、`topBarPinnedTrailing` などが追加 | 狭い画面で重要なボタンを残す用途【公式：WWDC26】 |
| `AsyncImage` | ダウンロードした画像を HTTP キャッシュの規則で自動保存する | 画像が更新されない場合、サーバー側のキャッシュ設定も確認する【公式】 |
| `TabView` | 選択中のタブが「見えているタブ」でないとクラッシュしうる | 非表示タブを選択状態にしない【公式】 |

`@State` の変更は、初学者が最初に出会いやすい項目です。リリースノートの説明を、学習用に整理します。

```swift
import SwiftUI
import Observation

@Observable
final class StickerPage {
    var title: String
    init(title: String = "") { self.title = title }
}

// 悪い例：宣言で初期値を書き、init でも代入している。
// 旧実装では init の代入が捨てられていた。Xcode 27 のマクロ版では、この書き方はコンパイルできないことがある。
// struct StickerPageView: View {
//     @State private var page = StickerPage()
//     let title: String
//     init(title: String) {
//         self.page = StickerPage(title: title)
//         self.title = title
//     }
//     var body: some View { Text(title) }
// }

// 良い例：宣言では初期値を書かず、init でだけ代入する。
// 初期値の出どころが1か所になり、意図どおりに動く。
struct StickerPageView: View {
    @State private var page: StickerPage
    let title: String

    init(title: String) {
        self.page = StickerPage(title: title)
        self.title = title
    }

    var body: some View {
        Text(page.title)
    }
}
```

なお、`ContentBuilder` によるビルド時間の短縮について、Michael Tsai は Xcode 27 ベータ3で自分の Swift 中心のプロジェクトをビルドし、Xcode 26.6 と比べて約0.3%しか速くならなかったと報告しています【開発者：Michael Tsai】。効果はプロジェクトによって異なるため、自分の環境で計測してから判断してください。

### 6.6 データ・配信・計測

| 領域 | 変更 | 補足 |
|---|---|---|
| Background Assets | 言語ごとのアセットパック（追加データのまとまり）を、利用者の言語に合わせて配信 | 容量削減に役立つ【公式】 |
| On Demand Resources | 非推奨になり、Background Assets への移行が案内された。2027年初頭から、新規アプリおよび同機能を一度も使ったことがないアプリでは On Demand Resources を含むアップロードが App Store Connect で拒否される | 新規アプリや未使用アプリでは採用しない。すでに使用している既存アプリは Background Assets への移行を計画する【公式】 |
| MetricKit | Swift 向けの新しい `MetricManager` が追加。従来の `MXMetricManager` は新規採用が非推奨 | `AsyncStream` で計測レポートを受け取れる【公式】 |
| StoreKit | 定期購入のバンドルやスイートの型、コード引き換え完了時の `VerificationResult` | アプリ内課金を扱う場合に確認【公式】 |
| ネットワーク | 一部のシステム処理で、TLS 1.2 以上と ATS 要件を満たすサーバーのみ接続可 | MDM 管理環境などに影響【公式】 |
| セキュリティ | `arm64e.x1` で追加のハードウェア保護。A20 Pro 以降の iPhone が対象 | Xcode の設定画面から有効化【公式】 |

📖 このセクションで登場した用語

- フレームワーク：特定の機能を使うための部品のまとまり
- Neural Engine：AI の計算を高速にこなす、Apple のチップ内の専用回路
- エンタイトルメント：アプリが特別な機能を使うための許可の宣言
- マクロ：Swift のコードを、ビルド時に別のコードへ自動展開する仕組み
- Instruments：アプリの速度やメモリ使用量を計測する Xcode 付属のツール
- ATS：App Transport Security。通信を暗号化された安全なものに限る仕組み
- MDM：企業が従業員の端末をまとめて管理する仕組み

---

## 7. Step 5：既存アプリを iOS 27 SDK に移行するチェックリスト

💡 この章では、すでにあるアプリを Xcode 27 でビルドし直すときに、何を順番に確認すればよいかを示します。この順に進めると、原因の切り分けがしやすくなります。

### 7.1 なぜ順序が大事なのか

SDK を上げると、コンパイルエラー、警告、実行時の挙動の変化が一度に出ます。全部を同時に直そうとすると、どの修正が効いたのか分からなくなります。そのため、「ビルドが通る」→「警告を見る」→「動かして確かめる」の順に分けます。

### 7.2 移行の流れ

この図は、移行作業の判断の流れを表しています。上から下へ読み進めてください。

```mermaid
flowchart TD
    M1["Step 1 Git で現在の状態を保存"] --> M2["Step 2 Xcode 27 でプロジェクトを開く"]
    M2 --> M3["Step 3 ビルドする"]
    M3 --> MQ1{"エラーがあるか"}
    MQ1 -->|はい| M4["リリースノートと TN3211 を参照して修正"]
    M4 --> M3
    MQ1 -->|いいえ| M5["Step 4 警告を確認"]
    M5 --> M6["Step 5 起動確認 launch screen と scene"]
    M6 --> M7["Step 6 主要画面を iPhone と iPad で操作"]
    M7 --> MQ2{"画面サイズ変更で崩れるか"}
    MQ2 -->|はい| M8["レイアウトを修正"]
    M8 --> M7
    MQ2 -->|いいえ| M9["Step 7 TestFlight で配布して確認"]
```

各ノードの意味：

- 「Git で現在の状態を保存」：元に戻せるように、作業前に記録を残します
- 「リリースノートと TN3211 を参照」：TN3211 は `State` と `ContentBuilder` の互換性についての Apple の技術ノートです【公式】
- 「画面サイズ変更で崩れるか」（ひし形）：iPhone アプリのサイズ変更対応により、これまで確認していなかった画面サイズが出現します

### 7.3 チェックリスト

次のチェックリストは、iOS 27 SDK のリリースノート【公式】にある変更点から、既存アプリに影響しやすい順に選んでいます。

**A. 起動に関わる項目（最優先）**

- [ ] UIKit を使っている場合、シーンベースのライフサイクルに移行済みか。未移行だと、iOS 27 SDK でビルドしたアプリは iOS 27 以降で起動に失敗する（iOS 26 以前では起動できる）
- [ ] Info.plist に `UILaunchScreen` などの起動画面のキーがあるか
- [ ] `canOpenURL:` を使っていないか。非推奨になった。URL を開いて失敗を処理する形に置き換える。ユニバーサルリンクを使えば、事前確認自体が不要になる

**B. SwiftUI に関わる項目**

- [ ] `@State` の宣言で初期値を書き、さらに `init` でも代入していないか（6.5 参照）
- [ ] `TabView` の選択状態が、非表示のタブを指していないか
- [ ] `FileDocument` や `ReferenceFileDocument` を使っていないか。`Document`・`ReadableDocument`・`WritableDocument` への移行を検討する
- [ ] `toolbarMinimizeBehavior` を使っていないか。`toolbarMinimizationBehavior` に置き換わった
- [ ] テキストの選択を `.textSelection(.enabled)` で有効にしている場合、独自のジェスチャーと干渉していないか。必要なら `.highPriorityGesture()` を使う

**C. 画面サイズに関わる項目**

- [ ] iPhone アプリを、任意のウィンドウサイズで確認したか（iPhone ミラーリングで極端なサイズまで広げる）
- [ ] iPad で、対応する画面の向きが4方向すべてでなくても、サイズ変更が連続的になる点を確認したか
- [ ] `UIApplication` の `statusBarFrame` などの旧アクセサを使っていないか。iOS 27 SDK でビルドすると NaN や null を返すことがある

**D. 計測・データ・配信に関わる項目**

- [ ] MetricKit を使っている場合、新しい `HitchTimeRatio` 型に合わせて再コンパイルしたか。再コンパイルしないと、起動時にクラッシュしうる
- [ ] `ScrollHitchTimeMetric` を参照していないか。型がなくなったため、シンボル不足でクラッシュしうる
- [ ] `PHAssetResource` の `originalFilename` を使っていないか。新しい `filename`（nil になりうる）に置き換わる
- [ ] On Demand Resources を使っていないか。Background Assets への移行を計画する

**E. 提出に関わる項目**

- [ ] iOS 27 SDK 以降でビルドしているか（2027年4月に向けて）
- [ ] デプロイメントターゲットを iOS 15 以上にしているか（2027年4月に向けて）【公式】
- [ ] 年齢制限の質問に回答したか（ソーシャルメディア機能の申告を含む）

### 7.4 つまずいたときの調べ方

1. エラーメッセージを、そのまま Apple のリリースノート（iOS & iPadOS 27 Release Notes）で検索します。
2. 見つからなければ、Apple Developer Forums で同じ症状を検索します。
3. それでも原因が分からない場合は、Feedback Assistant（Apple への不具合報告ツール）で報告します。リリースノートの既知の不具合には、報告番号（FB から始まる）が付いたものがあります。

📖 このセクションで登場した用語

- Git：ソースコードの変更履歴を記録・管理する仕組み
- TN（Technical Note）：Apple が出す技術ノート。特定の問題の対処法が書かれている
- ユニバーサルリンク：ウェブの URL でアプリを直接開く仕組み
- ジェスチャー：画面を指でなぞる、長押しするなどの操作
- クラッシュ：アプリが突然終了すること
- Feedback Assistant：Apple に不具合や要望を送るための公式ツール

---

## 8. Step 6：Swift 6.4 入門

💡 この章では、Xcode 27 に入っている Swift 6.4 の変更点を、初学者が先に知っておくべき順に紹介します。コードの書き方が少し楽になる変更と、並行処理（同時に複数の仕事を進める仕組み）の安全性が上がる変更が中心です。

### 8.1 なぜ Swift の更新も見るのか

SDK が「使える部品」を増やすのに対し、Swift の更新は「コードの書き方」を変えます。Swift 6.4 は Xcode 27 に同梱されるため、Xcode を上げると自動的に使えます。Kodeco の解説では、マクロや厳格な並行処理ほど派手ではないが、日々のコードが書きやすくなる小さな変更が積み重なった版だと評価されています【開発者：Kodeco】。

### 8.2 変更点の地図

この図は、Swift 6.4 の主な変更を3つに分けたものです。左から右へ読み進めてください。

```mermaid
flowchart LR
    SW64["Swift 6.4"] --> ERG["書き方の改善"]
    SW64 --> CON["並行処理の改善"]
    SW64 --> LIB["ライブラリとツール"]
    ERG --> ERG1["anyAppleOS"]
    ERG --> ERG2["diagnose 属性"]
    ERG --> ERG3["メンバーワイズ init の改善"]
    CON --> CON1["defer 内で await"]
    CON --> CON2["キャンセルシールド"]
    CON --> CON3["Sendable を明示的に否定"]
    LIB --> LIB1["Swift Testing と XCTest の連携"]
    LIB --> LIB2["Foundation の高速化"]
    LIB --> LIB3["Swift Build が標準に"]
```

各ノードの意味：

- 「書き方の改善」：既存のコードを短く、読みやすくする変更
- 「並行処理の改善」：非同期処理（時間のかかる処理を待たずに進める書き方）の後始末や安全性に関する変更
- 「ライブラリとツール」：テスト、Foundation、ビルドシステムの変更

### 8.3 書き方の改善

**(1) `anyAppleOS`：全 Apple プラットフォームをまとめて指定**

第4章で使いました。これまでは `@available(iOS 26, macOS 26, tvOS 26, watchOS 26, visionOS 26, *)` と5つ並べる必要がありました。Swift 6.4 では `@available(anyAppleOS 26, *)` と1語で書けます。`#if os(anyAppleOS)` という条件コンパイルの書き方も使えます【開発者：InfoQ、Kodeco】。特定の OS だけ除外する場合は、`@available(macOS, unavailable)` を併記します。

**(2) `@diagnose`：警告の扱いを関数ごとに変える**

これまでは、警告をエラー扱いにするビルド設定（`-warnings-as-errors`）が、モジュール全体に効いていました。1か所だけ例外にしたくても、設定全体を外すしかありませんでした。`@diagnose` を使うと、特定の関数だけ警告の扱いを変えられます【公式：swift.org、開発者：Kodeco】。

```swift
// 「非推奨の API を使っている」という警告を、この関数についてだけ無視する。
// 全体の設定は変えないので、他の場所の警告はこれまでどおりエラー扱いのまま。
// reason に理由を書くのは、後から読む人が「なぜ無視しているのか」を分かるようにするため。
@diagnose(DeprecatedDeclaration, as: ignored, reason: "移行のテストが終わるまで一時的に許容する")
func signInUser(username: String, password: String) {
    // 旧方式の保存処理を呼ぶ（本来は Keychain を使う新方式へ移行したい）
}
```

無視ではなく警告に格下げしたい場合は `as: warning` を使います【開発者：Kodeco】。

**(3) メンバーワイズ init の改善**

構造体（`struct`）には、保存プロパティを引数に取る初期化関数が自動で作られます。以前は、初期値付きの `private` プロパティがあると、この自動生成の `init` 全体が `private` になり、外から呼べませんでした。Swift 6.4 では、初期値付きの `private` プロパティが `init` の引数から除かれ、`init` が `internal`（同じモジュール内から使える状態）になります【開発者：Kodeco】。

```swift
struct Session {
    var userID: String
    var token: String
    // 初期値付きの private プロパティ。
    // Swift 6.4 では、自動生成される init の引数から外れる。
    private var retryCount: Int = 0
    // 自動生成される init：init(userID: String, token: String)
}
```

**(4) `some` と `?` の組み合わせ**

`(some Rocket)?` と書いていた部分を `some Rocket?` と書けます（SE-0521）【公式：swift.org】。

### 8.4 並行処理の改善

**なぜ重要か**：非同期処理では、途中でキャンセルされても、ファイルを閉じる、一時データを消すといった「後始末」は必ず終わらせたい場面があります。Swift 6.4 は、この後始末を書きやすくします。

**(1) `defer` の中で `await` が使える（SE-0493）**

`defer` は「この関数を抜けるときに必ず実行する」処理を書く構文です。これまで、非同期の後始末を書くには別の `Task` で包む必要がありました。Swift 6.4 では、`defer` の中で直接 `await` でき、関数を抜ける前に完了まで待たれます【公式：swift.org、開発者：Antoine van der Lee（Michael Tsai の記事経由）、InfoQ】。

**(2) キャンセルシールド（SE-0504）**

キャンセルされたタスクの中でも、「ここだけはキャンセルの影響を受けずに最後まで実行する」範囲を作れます。この範囲の内側では `Task.isCancelled` が常に `false` を返します【開発者：Khoa Pham（Michael Tsai の記事経由）】。

次の例は、2つを組み合わせた iOS 27 以降向けの学習用コードです（`withTaskCancellationShield` は iOS 27 以降の API のため `@available(iOS 27, *)` を付けています。iOS 17 など古い OS を対象にする場合は `if #available(iOS 27, *)` で分岐し、旧 OS 向けの後始末を用意してください）。関数名や型は説明用の架空のものです。構文の最終確認は、SE-0493・SE-0504 の提案文書と Xcode 27 で行ってください【要確認】。

```swift
// 一時データを管理する架空の型。
actor TempStore {
    func cleanUp() async {
        // 一時ファイルを削除する処理が入る想定
    }
}

@available(iOS 27, *)
func processReport(store: TempStore) async throws {
    // defer は、この関数を正常終了・エラー終了・キャンセルのどれで抜けても実行される。
    // Swift 6.4 では、defer の中で await を直接書ける。
    defer {
        // この後始末が、キャンセルの影響で途中で止まらないように、シールドで包む。
        // 後始末が止まると、一時ファイルが残ってしまうため。
        await withTaskCancellationShield {
            await store.cleanUp()
        }
    }

    // 本来の処理。ここがキャンセルされても、上の defer は最後まで実行される。
    try await Task.sleep(for: .seconds(1))
}
```

**(3) `~Sendable`（SE-0518）**

`Sendable` は「スレッド（処理の実行の流れ）をまたいで安全に渡せる型」の印です。Swift 6.4 では、「この型は検討したうえで、あえて `Sendable` にしない」と明示できます。コードを読む人に意図が伝わり、移行中の警告の整理に役立ちます【開発者：Antoine van der Lee（Michael Tsai の記事経由）】。

**(4) その他**

`Task` の初期化で、throw するタスクの戻り値を無視する書き方をコンパイラが警告する変更（SE-0520）、非同期の `Result` 対応（SE-0530）、`@Observable` の細かな変更通知（SE-0506）も入りました【公式：swift.org、開発者：Antoine van der Lee（Michael Tsai の記事経由）】。

### 8.5 ライブラリとツール

| 変更 | 内容 | 初学者向けの補足 |
|---|---|---|
| Swift Testing と XCTest の連携 | XCTest の失敗が Swift Testing の問題として報告され、逆に XCTest の中で Swift Testing の API も使える | 古いテストから新しいテストへ、少しずつ移行できる【公式、InfoQ】 |
| Foundation の高速化 | URL の解析が最大4倍速くなった | コードを変えなくても恩恵がある【公式】 |
| `ProgressManager` | 進捗を扱う API が `async/await` に対応 | ダウンロードなどの進捗表示で使う【公式：swift.org】 |
| Swift Build が標準に | 全プラットフォームでビルドツールが統一された | 普段は意識しなくてよい【InfoQ、AlternativeTo】 |
| Subprocess 1.0 | 外部プロセスを起動するための、クロスプラットフォームなパッケージ | macOS 向けのツール作りで使える【InfoQ】 |
| `@c` と `@implementation` | C のヘッダの実装を、Swift だけで書ける | C との連携が必要な場面で使う【InfoQ】 |

SwiftLee Weekly の #346 では、パッケージの管理者に影響する Swift 6.4 の変更や、Xcode 27.2 beta で追加された新しい CLI が取り上げられています。ライブラリを公開している場合は、そちらも確認してください【開発者：SwiftLee Weekly】。

### 8.6 初学者の優先順位

| 優先度 | 内容 | 理由 |
|---|---|---|
| 高 | `anyAppleOS`、`defer` 内の `await` | 日常のコードで頻繁に使う |
| 中 | `@diagnose`、メンバーワイズ init | 既存コードの警告整理に役立つ |
| 中 | Swift Testing と XCTest の連携 | テストを書く人は移行計画に使う |
| 低 | `Iterable`、`UniqueArray` などの性能向けの型 | 性能が重要な部分を書くときに学ぶ |

📖 このセクションで登場した用語

- 非同期処理：時間のかかる処理の完了を待たずに、他の処理を進める書き方
- `defer`：関数を抜けるときに必ず実行する処理を書く構文
- アクター（`actor`）：複数の処理から同時に触られても壊れないように守られた型
- Sendable：スレッドをまたいで安全に渡せる型の印
- SE-xxxx：Swift Evolution の提案番号。言語の変更を議論・採択する仕組みの番号
- 条件コンパイル：ビルドする環境によって、含めるコードを切り替える仕組み
- Swift Testing：Swift の新しいテストフレームワーク

---

## 9. Step 7：Xcode 27 の AI エージェントと Device Hub

💡 この章では、Xcode 27 の目玉である「コーディングエージェント」と、実機とシミュレータをまとめて扱う「Device Hub」を紹介します。初学者にとっても、使い方によっては学習の助けになります。

### 9.1 コーディングエージェントとは

エージェント（＝指示を受けて、自分で手順を考えながらコードの作成や修正を進める AI）が、Xcode の中で動きます。Apple は、Anthropic・Google・OpenAI のモデルとエージェントを、開発者の作業に直接組み込めると発表しました【公式：Apple ニュースルーム、2026年6月8日】。

| 機能 | 内容 |
|---|---|
| モデルの選択 | コーディングアシスタントは、自分で選んだモデルで動かせる【公式：Xcode の What's new】 |
| エージェント自身の検証 | テストの作成と実行、Playgrounds での試行、プレビューでの見た目の確認、アプリの操作などで、自分の作業を確かめられる【公式】 |
| プラグイン | カスタムスキル、Model Context Protocol（MCP）によるツール連携、Agent Client Protocol 対応のエージェントの接続ができる【公式】 |
| 外部ツールとの連携 | GitHub と Figma が、Xcode へのシームレスなインストールを最初に提供する【公式】 |
| ローカライズ支援 | 言語の追加、文字列カタログの更新、翻訳をエージェントに任せられる【公式：Xcode の What's new】 |
| SwiftUI のスキル | SwiftUI の作法を適用し、2027年世代の新 API を案内するスキルがコーディングアシスタント向けに用意されている【公式：SwiftUI の What's new】 |

利用できる機能や地域は変わる場合があります。Apple の各ページには、機能は地域や言語によって提供状況が異なるという注記があります【公式】。

### 9.2 エージェントとの付き合い方の流れ

この図は、エージェントに作業を任せるときの安全な進め方を表しています。左から右へ読み進めてください。なお、この進め方はこのガイドの筆者による学習上の提案で、Apple の公式手順ではありません。

```mermaid
flowchart LR
    AG1["小さな依頼を出す"] --> AG2["エージェントがコードを変更"]
    AG2 --> AG3["テストとプレビューで確認"]
    AG3 --> AG4{"意図どおりか"}
    AG4 -->|はい| AG5["差分を自分で読んで理解"]
    AG4 -->|いいえ| AG6["依頼を具体的に書き直す"]
    AG6 --> AG2
    AG5 --> AG7["Git にコミット"]
```

各ノードの意味：

- 「小さな依頼を出す」：大きな依頼ほど、変更が広がって確認しにくくなるためです
- 「テストとプレビューで確認」：Xcode 27 ではエージェント自身も実行できますが、人間も結果を見ます
- 「差分を自分で読んで理解」：初学者にとって、変更の内容を読むこと自体が学習になります
- 「Git にコミット」：問題が見つかったときに、元に戻せるようにするためです

### 9.3 Device Hub

Device Hub は、物理デバイスとシミュレータを1か所で扱う Xcode 27 の新機能です【公式：Xcode の What's new】。

| できること | 補足 |
|---|---|
| 実機の管理 | 接続した iPhone などをまとめて確認できる |
| シミュレータのサイズ変更 | 「iOS resizable simulator」で、画面サイズを動的に変えて試せる |
| 操作しながらのテスト | 1つの画面で、デバイスの状態確認と操作を行える |
| iPhone Duo の確認 | Xcode 27.1 の Device Hub で iPhone Duo シミュレータを使い、開く・閉じる・回転・折りたたむを試せる |

### 9.4 そのほかの Xcode 27 の変更

| 領域 | 内容 |
|---|---|
| カスタマイズ | ツールバーを自由に変更でき、エディタ全体の色を決めるテーマの仕組みが追加【公式】 |
| Xcode Cloud | 最大2倍高速化。Metal を使うアプリと visionOS のビルドに対応【公式】 |
| Instruments | Swift Concurrency インストゥルメントで、非同期タスクの実行順や、アクターの競合、スレッド使用量を見られる【公式】 |
| 実行比較 | 計測の「run comparison」で、修正前後の差を並べて確認できる【公式】 |

📖 このセクションで登場した用語

- エージェント：指示を受けて、手順を考えながら作業を進める AI
- MCP：Model Context Protocol。AI が外部のツールやデータを使うための共通の約束事
- プロトコル：機器やソフト同士がやり取りするときの約束事
- Playgrounds：コードを小さく試す実験の場
- プレビュー：Xcode 上で、画面の見た目をすぐに確認する機能
- 差分（diff）：変更前と変更後の違い
- コミット：Git に変更を記録すること

---

## 10. Step 8：iPhone Duo（折りたたみ iPhone）への対応

💡 この章では、2026年10月23日に発売された折りたたみ式の iPhone Duo に、アプリをどう対応させるかを説明します。内側と外側の2つのディスプレイを持つため、これまでの iPhone とは画面の扱いが変わります。

### 10.1 なぜ今、対応を考えるのか

iPhone Duo は、iOS 27.1 を搭載して出荷される端末と報じられています【報道：9to5Mac】。iOS 27 SDK 以降でビルドしたアプリは、サイズ変更に対応します。さらに iOS 27.1 SDK でビルドすると、画面全体を使う表示になります【公式】。対応の質で、画面の使われ方が変わります。

### 10.2 SDK ごとの動作の違い

この図は、アプリをビルドした SDK によって、iPhone Duo での表示がどう変わるかを表しています。上から下へ読み進めてください。

```mermaid
flowchart TD
    DU1["アプリをビルドした SDK"] --> DU2{"どの SDK か"}
    DU2 -->|iOS 26 SDK| DU3["以前のサイズで表示 閉じると外側画面の左側に表示"]
    DU2 -->|iOS 27 SDK| DU4["内側画面の大部分を使う ただしステータスバー側は避ける"]
    DU2 -->|iOS 27.1 SDK 以降| DU5["両方の画面の端まで広がる ツールバーとタブバーは縦向きに"]
```

各ノードの意味：

- 「iOS 26 SDK」：再ビルドなしでも iPhone Duo で動きます。ただし余白が多く出ます【公式】
- 「iOS 27 SDK」：サイズ変更に対応し、余白が減ります【公式】
- 「iOS 27.1 SDK 以降」：iPhone Duo に最適化されます。ツールバーとタブバーが、ステータスバーの下に縦に並びます【公式】

### 10.3 対応の手順

Apple の「Prepare your app for iPhone Duo」の内容【公式】を、初学者向けに整理します。

1. **Xcode 27.1 以降を入れます。** iPhone Duo の SDK とシミュレータは 27.1 以降に含まれます。
2. **Device Hub で iPhone Duo シミュレータを選びます。** 画面下のコントロールで、開く・閉じる・回転・折りたたむを試します。
3. **サイズクラス（画面の大きさの区分）を使ったレイアウトにします。** 画面が iPad のように広がるため、内側画面では iPad に近いレイアウトが自然に見えるようにします。
4. **画面サイズを決め打ちしません。** 端末の画面サイズを固定値として扱うコードは、開閉で崩れます。
5. **標準のナビゲーションを使います。** 標準部品は、バーの縦向き配置に自動で追従します。
6. **セーフエリアを守ります。** 27.1 SDK では、バーが縦向きになるため、左右のセーフエリアの大きさが非対称になるという指摘があります。左右で同じ余白を前提にしたコードは見直してください【要確認：開発者コミュニティの資料】。
7. **角の形に合わせます。** SwiftUI では `ConcentricRectangle`、UIKit では `UICornerConfiguration` を使います。iOS 26 で導入された同心の角の API が、iPhone Duo の画面形状に合わせて更新されています【公式】。
8. **iPhone ミラーリングでも確認します。** macOS 27 の iPhone ミラーリングで、ウィンドウを極端なサイズまで広げて試します【公式】。

### 10.4 注意点

| 項目 | 内容 |
|---|---|
| 「再ビルドだけ」では終わらない | John Gruber は、iPhone Duo への対応は単なる再ビルドではなく、ほとんどのアプリで大きな作業になると指摘している【開発者：Daring Fireball】 |
| 開閉でアプリは裏に回らない | 開閉に合わせて、アプリはその場で表示を適応させる。裏に回らない【公式：Group Lab のまとめ】 |
| `UIRequiresFullScreen` | iPhone Duo でも尊重される。ただし、開閉時のサイズ変更は起きる【公式】 |
| `UserDefaults` と `@AppStorage` | アプリ全体で共有され、ウィンドウごとではない【公式：Group Lab のまとめ】 |
| カメラのシミュレータ | Device Hub のシミュレータにはカメラ映像がない。カメラが使えない端末として報告される【報道・二次資料：要確認】 |
| Xcode Cloud | 時期によって 27.1 が既定でなかった事例がある。ワークフローで確認する |

📖 このセクションで登場した用語

- サイズクラス：画面の幅と高さを「コンパクト」「レギュラー」で大まかに区分する仕組み
- セーフエリア：ステータスバーやカメラ部分を避けた、安全に表示できる範囲
- 同心（コンセントリック）：角の丸みを、外側の枠の角と同じ中心を持つように揃えること
- iPhone ミラーリング：iPhone の画面を Mac 上のウィンドウに映し、操作できる機能
- Group Lab：開発者の質問に Apple の技術者が答えるオンラインの場

---

## 11. Step 9：はじめてのハンズオン

💡 この章では、ここまでの知識を使い、Xcode 27 で最小のアプリを作って動かします。目的は、「SDK のバージョン」「サイズ変更」「`@State`」を、自分の手で確かめることです。

### 11.1 なぜ手を動かすのか

文章だけでは、SDK やデプロイメントターゲットの感覚がつかみにくいためです。小さなアプリで、数字が実際にどこに現れるかを見ると、理解が定着します。

### 11.2 作業の流れ

この図は、ハンズオンの手順を表しています。上から下へ読み進めてください。

```mermaid
flowchart TD
    HO1["Step 1 新しい iOS App プロジェクトを作成"] --> HO2["Step 2 デプロイメントターゲットを確認"]
    HO2 --> HO3["Step 3 カウンターのコードを貼り付け"]
    HO3 --> HO4["Step 4 シミュレータで実行"]
    HO4 --> HO5["Step 5 サイズを変えて表示を確認"]
    HO5 --> HO6["Step 6 利用可否の分岐を追加"]
    HO6 --> HO7["Step 7 Git に保存"]
```

各ノードの意味：

- 「新しい iOS App プロジェクトを作成」：Xcode の File メニューからプロジェクトを作ります【公式：Xcode 27 の WWDC26 セッション】
- 「デプロイメントターゲットを確認」：第4章で学んだ「最低対応 iOS」の設定を、実際に見ます
- 「サイズを変えて表示を確認」：第6章の「iPhone アプリのサイズ変更対応」を体験します

### 11.3 手順

**手順1：プロジェクトを作ります。**
Xcode の File メニューから、新規プロジェクトを選びます。「iOS」の「App」を選び、Interface に「SwiftUI」、Language に「Swift」を指定します。メニューの名前は、Xcode の版によって少し変わることがあります。

**手順2：デプロイメントターゲットを確認します。**
プロジェクトの設定画面で、iOS のデプロイメントターゲットを見ます。このハンズオンの `@Observable` は iOS 17 以上が前提です。17 以上になっていることを確認してください。

**手順3：コードを貼り付けます。** `ContentView.swift` を、次の内容に置き換えます。

```swift
import SwiftUI
import UIKit
import Observation

// 数を覚えておくためのモデル。
// @Observable を付けると、count が変わったときに、画面が自動で更新される。
@Observable
final class CounterModel {
    var count = 0
}

struct ContentView: View {
    // Xcode 27 では @State がマクロになり、この初期化式 CounterModel() の実行が
    // 画面の作り直しごとではなく、画面の存続中に1回だけになる。
    @State private var model = CounterModel()

    var body: some View {
        VStack(spacing: 16) {
            Text("カウント：\(model.count)")
                .font(.largeTitle)

            Button("増やす") {
                // ボタンが押されたら count を1つ増やす。
                model.count += 1
            }
            .buttonStyle(.borderedProminent)

            // 3つの数字のうち、「利用者の端末の iOS」を画面に表示する。
            // ビルドに使った SDK とは別の数字であることを、目で確かめるため。
            Text("実行中の iOS：\(UIDevice.current.systemVersion)")
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
        .padding()
    }
}

#Preview {
    ContentView()
}
```

**手順4：シミュレータで実行します。**
Xcode の上部で iPhone のシミュレータを選び、実行ボタン（⌘R）を押します。「増やす」を押すと数が増え、下に実行中の iOS が表示されます。

**手順5：サイズを変えて確認します。**
Xcode 27 の Live Previews にあるサイズ変更のハンドルで、プレビューの大きさを変えます。縦長・横長・正方形に近い形で、文字が切れないか確認します【公式：WWDC26「What's new in SwiftUI」】。

**手順6：利用可否の分岐を追加します。**
第4章の `View` 拡張（`glassCard()` と `adaptiveCard()` の両方）を `ContentView.swift` の末尾に追加し、カウント表示に `.adaptiveCard()` を付けてみます。`#available` の分岐はデプロイメントターゲットではなく**実行時の OS** で決まるため、デプロイメントターゲットを下げたうえで iOS 17〜25 のシミュレータと iOS 26 以降のシミュレータの両方で実行し、`#available` の両分岐（従来の素材表示と `glassCard()`）を確かめます（iOS 27 シミュレータ上で実行するだけでは、デプロイメントターゲットを下げても `glassCard()` 側が選ばれます）。

**手順7：Git に保存します。**
動いた状態を記録しておくと、後で実験を戻せます。

### 11.4 理解の確認

| 質問 | 答え |
|---|---|
| 画面に表示された iOS のバージョンは、何の数字か | 実行しているシミュレータまたは端末の iOS（3つの数字のうちの「利用者の端末」） |
| ビルドに使った SDK の版は、どこで確かめるか | 提出用アーカイブの `Info.plist`（`DTSDKName`）やビルド設定で確認する。ローカル CLI で選択中の SDK は `xcrun --sdk iphoneos --show-sdk-version`（第3章） |
| iOS 17 より古い端末を対象にしたい場合、何が増えるか | `@Observable` を使えなくなる。別の書き方が必要になる |

📖 このセクションで登場した用語

- プロジェクト：アプリを作るためのファイルや設定をまとめた単位
- `@Observable`：値の変化を画面に自動で伝える Swift の仕組み
- モデル：アプリが扱うデータと、その操作をまとめた部分
- プレビュー：コードを書きながら、その場で見た目を確認する画面
- ⌘R：Xcode でアプリを実行するショートカットキー

---

## 12. 参考にした情報源（URL 一覧）

💡 この章では、このガイドの根拠になった情報源の URL をまとめます。実装や提出の前に、最新の内容を各ページで確認してください。

### 12.1 なぜ URL を示すのか

ガイドの内容は、2026年12月3日時点のものです。Apple は更新を重ねるため、数字や日付が変わることがあります。URL から一次情報に戻れるようにするためです。

### 12.2 Apple 公式（一次情報）

| 内容 | URL |
|---|---|
| SDK およびシステム要件（Xcode のバージョン表）★指定ページ | <a href="https://developer.apple.com/jp/xcode/system-requirements/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/jp/xcode/system-requirements/</a> |
| SDK の今後の最低要件（2026年2月3日）★指定ページ | <a href="https://developer.apple.com/jp/news/?id=ueeok6yw" target="_blank" rel="noopener noreferrer">https://developer.apple.com/jp/news/?id=ueeok6yw</a> |
| App Store 提出が最新 OS 向けに開始（2026年9月9日） | <a href="https://developer.apple.com/news?id=k1mtkt1k" target="_blank" rel="noopener noreferrer">https://developer.apple.com/news?id=k1mtkt1k</a> |
| 近日適用開始の要件（一覧） | <a href="https://developer.apple.com/news/upcoming-requirements/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/news/upcoming-requirements/</a> |
| アプリの提出（最低要件のまとめ） | <a href="https://developer.apple.com/app-store/submissions/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/app-store/submissions/</a> |
| iOS & iPadOS 27 リリースノート | <a href="https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes" target="_blank" rel="noopener noreferrer">https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes</a> |
| Xcode 27.1 リリースノート | <a href="https://developer.apple.com/documentation/xcode-release-notes/xcode-27_1-release-notes" target="_blank" rel="noopener noreferrer">https://developer.apple.com/documentation/xcode-release-notes/xcode-27_1-release-notes</a> |
| Xcode の What's new | <a href="https://developer.apple.com/xcode/whats-new/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/xcode/whats-new/</a> |
| iOS 27 の What's new（WWDC26 ガイド） | <a href="https://developer.apple.com/wwdc26/guides/ios/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/wwdc26/guides/ios/</a> |
| SwiftUI の What's new（WWDC26 ガイド） | <a href="https://developer.apple.com/wwdc26/guides/swiftui/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/wwdc26/guides/swiftui/</a> |
| Swift の What's new（WWDC26 ガイド） | <a href="https://developer.apple.com/wwdc26/guides/swift/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/wwdc26/guides/swift/</a> |
| WWDC26 セッション：What's new in Xcode 27 | <a href="https://developer.apple.com/videos/play/wwdc2026/258/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/videos/play/wwdc2026/258/</a> |
| WWDC26 セッション：What's new in SwiftUI | <a href="https://developer.apple.com/videos/play/wwdc2026/269/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/videos/play/wwdc2026/269/</a> |
| WWDC26 セッション：What's new in Swift | <a href="https://developer.apple.com/videos/play/wwdc2026/262/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/videos/play/wwdc2026/262/</a> |
| iPhone Duo 対応の3ステップ | <a href="https://developer.apple.com/iphone-duo/prepare/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/iphone-duo/prepare/</a> |
| Tech Talk：Prepare your app for iPhone Duo | <a href="https://developer.apple.com/videos/play/tech-talks/111461/" target="_blank" rel="noopener noreferrer">https://developer.apple.com/videos/play/tech-talks/111461/</a> |
| iPhone Duo Group Lab のまとめ（Forums） | <a href="https://developer.apple.com/forums/thread/847644" target="_blank" rel="noopener noreferrer">https://developer.apple.com/forums/thread/847644</a> |
| 提出要件の正確な日付についての質問（Forums） | <a href="https://developer.apple.com/forums/thread/839939" target="_blank" rel="noopener noreferrer">https://developer.apple.com/forums/thread/839939</a> |
| Xcode Cloud の既定の Xcode についての報告（Forums） | <a href="https://developer.apple.com/forums/thread/852601" target="_blank" rel="noopener noreferrer">https://developer.apple.com/forums/thread/852601</a> |
| Apple ニュースルーム：新しいインテリジェンスフレームワークと Xcode 27（2026年6月8日） | <a href="https://www.apple.com/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/" target="_blank" rel="noopener noreferrer">https://www.apple.com/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/</a> |

### 12.3 Swift 公式

| 内容 | URL |
|---|---|
| Swift 6.4 Released | <a href="https://www.swift.org/blog/swift-6.4-released/" target="_blank" rel="noopener noreferrer">https://www.swift.org/blog/swift-6.4-released/</a> |
| What's new in Swift: June 2026 Edition | <a href="https://swift.org/blog/whats-new-in-swift-june-2026/" target="_blank" rel="noopener noreferrer">https://swift.org/blog/whats-new-in-swift-june-2026/</a> |

### 12.4 著名で国際的な開発者・技術メディア

| 発信者 | 内容 | URL |
|---|---|---|
| Michael Tsai | Swift 6.4 の解説をまとめた記事。Antoine van der Lee、Khoa Pham、Wade Tregaskis、Matt Massicotte の記事を引用 | <a href="https://mjtsai.com/blog/2026/06/24/swift-6-4/" target="_blank" rel="noopener noreferrer">https://mjtsai.com/blog/2026/06/24/swift-6-4/</a> |
| Antoine van der Lee（SwiftLee） | Swift 6.4 の並行処理の変更（※原文は上記 Michael Tsai の記事経由で内容を確認） | <a href="https://www.avanderlee.com/concurrency/swift-6-4-whats-new-in-concurrency/" target="_blank" rel="noopener noreferrer">https://www.avanderlee.com/concurrency/swift-6-4-whats-new-in-concurrency/</a> |
| SwiftLee Weekly | #346：Swift 6.4 のパッケージ管理者向け変更、Xcode 27.2 beta の新 CLI など | <a href="https://swiftlee-weekly.com/issues/346/" target="_blank" rel="noopener noreferrer">https://swiftlee-weekly.com/issues/346/</a> |
| Khoa Pham | Swift 6.4 の WWDC26 での新機能（※Michael Tsai の記事経由） | <a href="https://onmyway133.com/posts/whats-new-in-swift-6.4-at-wwdc26/" target="_blank" rel="noopener noreferrer">https://onmyway133.com/posts/whats-new-in-swift-6.4-at-wwdc26/</a> |
| Wade Tregaskis | Swift 6.4 で来るもの（※Michael Tsai の記事経由） | <a href="https://wadetregaskis.com/whats-coming-in-swift-6-4/" target="_blank" rel="noopener noreferrer">https://wadetregaskis.com/whats-coming-in-swift-6-4/</a> |
| Matt Massicotte | WWDC26 で選ばれなかった Q&A への回答（※Michael Tsai の記事経由） | <a href="https://www.massicotte.org/blog/wwdc26-unanswered-qa/" target="_blank" rel="noopener noreferrer">https://www.massicotte.org/blog/wwdc26-unanswered-qa/</a> |
| John Gruber（Daring Fireball） | iPhone Duo 対応の SDK 公開の遅れについて | <a href="https://daringfireball.net/linked/2026/09/16/xcode-27-iphone-duo" target="_blank" rel="noopener noreferrer">https://daringfireball.net/linked/2026/09/16/xcode-27-iphone-duo</a> |
| Kodeco（Mani Ramezan） | What's New in Swift 6.4? | <a href="https://www.kodeco.com/53754585-what-s-new-in-swift-6-4" target="_blank" rel="noopener noreferrer">https://www.kodeco.com/53754585-what-s-new-in-swift-6-4</a> |
| InfoQ | Swift 6.4 リリースの解説 | <a href="https://www.infoq.com/news/2026/09/swift-6-4-released/" target="_blank" rel="noopener noreferrer">https://www.infoq.com/news/2026/09/swift-6-4-released/</a> |
| InfoQ | Swift 6.4 ベータの解説 | <a href="https://infoq.com/news/2026/06/swift-6-4-beta-features" target="_blank" rel="noopener noreferrer">https://infoq.com/news/2026/06/swift-6-4-beta-features</a> |
| DEV Community（ArshTechPro） | WWDC26 の SwiftUI の新機能の解説 | <a href="https://dev.to/arshtechpro/wwdc26-whats-new-in-swiftui-a-developers-breakdown-1333" target="_blank" rel="noopener noreferrer">https://dev.to/arshtechpro/wwdc26-whats-new-in-swiftui-a-developers-breakdown-1333</a> |
| Paul Hudson（Hacking with Swift） | WWDC26 直後に開催した「What's new in iOS 27?」イベントの告知（記事ではなくイベント情報） | <a href="https://luma.com/bwg9eoer" target="_blank" rel="noopener noreferrer">https://luma.com/bwg9eoer</a> |

### 12.5 報道

| 内容 | URL |
|---|---|
| Xcode 27.1 リリース（2026年10月15日、ビルド 27A9275） | <a href="https://www.macobserver.com/news/xcode-27-1-swift-6-4-release/" target="_blank" rel="noopener noreferrer">https://www.macobserver.com/news/xcode-27-1-swift-6-4-release/</a> |
| 提出時の iOS 13 以降・iOS 15 以降の要件 | <a href="https://www.macobserver.com/?p=493897" target="_blank" rel="noopener noreferrer">https://www.macobserver.com/?p=493897</a> |
| 2027年4月の SDK 要件の解説 | <a href="https://www.macobserver.com/news/april-2027-sdk-requirement-five-platforms/" target="_blank" rel="noopener noreferrer">https://www.macobserver.com/news/april-2027-sdk-requirement-five-platforms/</a> |
| Xcode 27.1 ベータと iPhone Duo（2026年9月18日） | <a href="https://9to5mac.com/2026/09/18/apple-releases-xcode-27-1-beta-enabling-iphone-duo-app-development/" target="_blank" rel="noopener noreferrer">https://9to5mac.com/2026/09/18/apple-releases-xcode-27-1-beta-enabling-iphone-duo-app-development/</a> |
| iOS 27 の配信日（9月14日） | <a href="https://www.mactech.com/2026/09/10/app-store-submissions-now-open-for-the-latest-os-releases/amp/" target="_blank" rel="noopener noreferrer">https://www.mactech.com/2026/09/10/app-store-submissions-now-open-for-the-latest-os-releases/amp/</a> |

### 12.6 このガイドの限界

- 取得できなかった原文があります。Antoine van der Lee、Khoa Pham、Wade Tregaskis、Matt Massicotte の記事は、Michael Tsai のブログに載っている引用を通して内容を確認しました。原文の細部は直接読んで確認してください。
- Apple 公式ページの Xcode 27.1 の表記（RC）と、報道されたリリース日（10月15日）に差があります（2.3 参照）。
- 2027年4月の正確な日付は未公表です。
- iPhone Duo の価格や詳細な仕様は、開発に必要な範囲を超えるため扱っていません。
- 本文中のコード例は学習用です。実際のプロジェクトでは、Xcode 27 でビルドして動作を確認してください。

📖 このセクションで登場した用語

- 一次情報：情報を出した本人（Apple、swift.org）が直接公開した情報
- 二次情報：他の人が一次情報を引用・要約した情報
- CLI：コマンドラインインターフェース。文字で操作するツールのこと

---

## 13. よくある質問と学習ロードマップ

💡 この章では、初学者がつまずきやすい質問に答え、次に何を学べばよいかの道筋を示します。

### 13.1 よくある質問

| 質問 | 答え |
|---|---|
| 今から学び始めるなら、どの Xcode を使えばよいか | Xcode 27.2 です。macOS Tahoe 26.6 以降が必要です【公式】 |
| Xcode のベータ版は使ってよいか | 試験版なので、学習や普段の開発には安定版の Xcode 27.2 をおすすめします。新機能を先取りして試したい場合にベータ版を使います |
| iOS 15 の端末は対象にできるか | アプリの対象としては指定できます。ただし Xcode 27 では、iOS 17 より前の実機・シミュレータで動作確認できません【公式】 |
| 古い SDK のまま出し続けられるか | 2027年4月から、iOS 27 SDK 以降が必須になります。2026年12月時点では、Xcode 26 以降が必要です【公式】 |
| `anyAppleOS` は iOS だけのアプリでも使うか | 使えます。iOS だけを対象にしていても、将来 iPad や Mac に広げるときに書き換えが減ります |
| AI エージェントに任せれば、学ばなくてよいか | 任せた結果を理解できないと、不具合の原因を追えません。差分を読む習慣をつけてください |
| 情報が古くなったらどうするか | 第12章の Apple 公式 URL から、最新の情報を確認してください |

### 13.2 学習ロードマップ

この図は、このガイドを読み終えた後の学習の道筋を表しています。左から右へ読み進めてください。

```mermaid
flowchart LR
    RM1["環境を整える Xcode 27.2"] --> RM2["Swift の基礎"]
    RM2 --> RM3["SwiftUI で画面を作る"]
    RM3 --> RM4["データの保存と通信"]
    RM4 --> RM5["Swift Concurrency"]
    RM5 --> RM6["テストを書く Swift Testing"]
    RM6 --> RM7["TestFlight で配布"]
    RM7 --> RM8["App Store に提出"]
    RM3 --> RM9["Foundation Models で AI 機能"]
    RM8 --> RM10["年1回の SDK 更新に追従"]
```

各ノードの意味：

- 「環境を整える」：第3章の内容です
- 「Swift の基礎」から「SwiftUI」：アプリの画面を作る基本です
- 「Swift Concurrency」：第8章の非同期処理の土台になります
- 「テストを書く」：Swift Testing と XCTest の連携（第8章）を使います
- 「年1回の SDK 更新に追従」：毎年春の最低要件に合わせて、SDK を更新し続けます

### 13.3 次に読む公式ページ

1. Apple Developer の「学ぶ」ページにある入門教材
2. WWDC26「What's new in SwiftUI」と「What's new in Swift」
3. iOS & iPadOS 27 リリースノート（移行時の辞書として使う）
4. Apple Developer の「近日適用開始の要件」（毎年の期限確認）

📖 このセクションで登場した用語

- ロードマップ：学習や開発の進め方を、順を追って示した道筋
- 追従：新しい版が出るたびに、自分のアプリを合わせていくこと

---

*作成日：2026年12月3日。このガイドは、同日までに公開されていた情報に基づきます。Apple の公式ページで最新の情報を確認してください。*
