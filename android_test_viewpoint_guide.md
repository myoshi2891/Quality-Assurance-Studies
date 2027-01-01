# Androidのテスト観点の作り方 ― 新機能追加と保守対応(初学者向け)

(最終更新日: 2026-12-31)

> **情報の基準日**: 2026年12月29日
> **対象読者**: Androidのテストをこれから担当する開発者・QAエンジニア
> **ゴール**: 変更内容を聞いてから、根拠を説明できる「テスト観点表」を自分で作れるようになる

本文中の `[1]` などの番号は、末尾の[参考資料](#参考資料)に対応します。

## 目次

1. [テスト観点とは何か](#1-テスト観点とは何か)
2. [全体の流れ](#2-全体の流れ)
3. [STEP1 変更内容を理解する](#3-step1-変更内容を理解する)
4. [STEP2 影響範囲を調べる](#4-step2-影響範囲を調べる)
5. [STEP3 観点を洗い出す](#5-step3-観点を洗い出す)
6. [STEP4 テストケースに具体化する](#6-step4-テストケースに具体化する)
7. [STEP5 優先順位を決める](#7-step5-優先順位を決める)
8. [STEP6 テストの階層に割り当てる](#8-step6-テストの階層に割り当てる)
9. [STEP7 実装して実行する](#9-step7-実装して実行する)
10. [保守対応の進め方](#10-保守対応の進め方)
11. [完成例 テスト観点表](#11-完成例-テスト観点表)
12. [リリース前後の確認](#12-リリース前後の確認)
13. [参考資料](#参考資料)

---

## 1. テスト観点とは何か

> 💡 この章では「テスト観点」という言葉の意味をそろえます。ここがあいまいだと、後の手順で何を書けばよいか迷います。

**テスト観点**(=「何を確かめるか」という切り口)は、健康診断の「検査項目」に似ています。「血圧を測る」が観点で、「右腕で座って測り、130未満なら正常」がテストケースです。

| 用語 | 答える問い | 例(メモアプリの写真添付) |
| --- | --- | --- |
| テスト観点 | 何を確かめるか | 添付枚数の上限 |
| テスト条件 | どんな状況で確かめるか | すでに5枚添付している |
| テストケース | 何を操作し、何が起きれば合格か | 6枚目を選ぶと追加されず、上限の案内が出る |

観点を先に作るのは、いきなりケースを書くと「思いついた操作」だけに偏るためです。

📖 このセクションで登場した用語

- テスト観点:何を確かめるかという切り口
- テストケース:操作手順と期待結果の組
- 期待結果:合格と判断する条件

---

## 2. 全体の流れ

> 💡 この章では7つの手順の全体像を示します。先に地図を持つと、今どこを作業しているかが分かります。

次の図は、変更の依頼を受けてからリリースするまでの流れです。上から下へ読んでください。

```mermaid
flowchart TD
    A["依頼を受ける"] --> S1["STEP1 変更内容を理解する"]
    S1 --> S2["STEP2 影響範囲を調べる"]
    S2 --> S3["STEP3 観点を洗い出す"]
    S3 --> S4["STEP4 テストケースに具体化する"]
    S4 --> S5["STEP5 優先順位を決める"]
    S5 --> S6["STEP6 テストの階層に割り当てる"]
    S6 --> S7["STEP7 実装して実行する"]
    S7 --> R{"合格基準を満たすか"}
    R -->|いいえ| F["修正して影響範囲を見直す"]
    F --> S2
    R -->|はい| L["リリースして監視する"]
    L -->|不具合を発見| S1
```

各ノードの意味:

- 「依頼を受ける」:新機能の要望や不具合報告が届いた状態
- 「STEP1」から「STEP7」:本ガイドの3章から9章
- 「合格基準を満たすか」(ひし形):事前に決めた条件で判定する
- 「リリースして監視する」:公開後の不具合も次の観点の材料にする

このガイドでは、次の2つを例に進めます。

| 例 | 種類 | 内容 |
| --- | --- | --- |
| 例A | 新機能追加 | メモアプリに写真添付を追加する(1メモにつき最大5枚) |
| 例B | 保守対応 | 同じアプリを `targetSdk` 36から37へ更新する |

`targetSdk`(=アプリが「このAndroidバージョンの振る舞いに対応済み」と宣言する値)です。

📖 このセクションで登場した用語

- 合格基準:テストを終えてよいと判断する条件
- targetSdk:対応済みと宣言するAPIレベル
- APIレベル:Androidのバージョンを表す番号。Android 17は37

---

## 3. STEP1 変更内容を理解する

> 💡 この章では、観点を作る前に集める情報を整理します。理解が浅いまま進むと、観点の抜けに気づけません。

### 3-1. 新機能と保守の違い

新機能は「新しい部屋の増築」、保守は「住んでいる家の修理」に似ています。修理では、直した場所だけでなく「今まで使えていた場所が壊れていないか」が重要になります。

| 比較項目 | 新機能追加 | 保守対応 |
| --- | --- | --- |
| 主な問い | 要件どおりに動くか | 今までの動きが保たれるか |
| 主な情報源 | 仕様書、デザイン、受け入れ条件 | 現行の動作、不具合履歴、差分 |
| 中心となるテスト | 機能テスト、例外系 | 確認テスト、回帰テスト |
| 見落としやすい点 | 失敗時や中断時の動き | 旧版からのアップデート |

**確認テスト**は「直したはずの不具合が直ったか」、**回帰テスト**は「ほかが壊れていないか」を調べます。

### 3-2. 依頼者に聞くこと

| 質問 | 例Aの回答例 |
| --- | --- |
| 誰が、何のために使うか | 利用者が、メモに写真で記録を残す |
| 正常な流れは何か | メモを開く、写真を選ぶ、保存する |
| 上限や制約は何か | 最大5枚、画像のみ |
| 失敗したらどうするか | 本文は失わず、理由を表示する |
| 対応する端末とOSは何か | `minSdk` 以上の電話、タブレット、折りたたみ |
| 今回やらないことは何か | 動画添付、クラウド同期 |

回答がない項目は、推測で埋めずに「未確定」と書いて確認します。推測で書いた期待結果は、誤った合格を生むためです。

📖 このセクションで登場した用語

- 受け入れ条件:依頼者が完成と認める条件
- 確認テスト:修正した不具合が直ったかの確認
- 回帰テスト:変更で既存機能が壊れていないかの確認
- minSdk:アプリが動作を保証する最低のAPIレベル

---

## 4. STEP2 影響範囲を調べる

> 💡 この章では、変更がアプリのどこまで届くかを調べます。影響範囲が分かると、テストする場所としない場所を説明できます。

水道管を1本交換すると、その先の蛇口すべてを確認します。コードも同じで、変更点から「呼び出している側」と「呼び出されている側」をたどります。

次の図は、例Aの影響が届く部品を表しています。矢印はデータや呼び出しの向きです。

```mermaid
flowchart TD
    UI["メモ編集画面"] --> VM["ViewModel"]
    UI --> PICK["写真選択ツール"]
    VM --> REPO["Repository"]
    REPO --> DB["データベース"]
    REPO --> FILE["画像ファイル保存"]
    DB --> LIST["メモ一覧画面"]
    DB --> DEL["メモ削除処理"]
    DB --> MIG["旧版からのデータ移行"]
```

各ノードの意味:

- 「ViewModel」:画面の状態を持ち、画面の回転をまたいで残る部品
- 「Repository」:データの出し入れをまとめる部品
- 「写真選択ツール」:Androidが提供する写真ピッカー(Photo Picker)
- 「メモ一覧画面」:サムネイル表示の影響を受ける
- 「メモ削除処理」:添付ファイルも消す必要がある
- 「旧版からのデータ移行」:添付用のテーブルを足すため必要になる

差分を確認するコマンドを実行するのは、口頭の説明に出てこない変更を見つけるためです。

```bash
# 変更されたファイルの一覧を出す。説明されていない変更に気づくため
git diff --stat main...HEAD

# 権限やコンポーネントの変更を確認する。権限追加は利用者への影響が大きいため
git diff main...HEAD -- '**/AndroidManifest.xml'

# ライブラリの依存関係を出力する。間接的に版が上がるライブラリを見落とさないため
./gradlew :app:dependencies --configuration releaseRuntimeClasspath
```

📖 このセクションで登場した用語

- 影響範囲:変更によって動きが変わる可能性がある場所
- 写真ピッカー:権限を要求せずに、利用者が選んだ写真だけを受け取る仕組み
- AndroidManifest:権限や画面構成を宣言する設定ファイル
- 依存関係:アプリが利用するライブラリのつながり

---

## 5. STEP3 観点を洗い出す

> 💡 この章では、思いつきに頼らず観点を出す方法を説明します。2つの道具を重ねて使うと抜けが減ります。

### 5-1. 道具その1 SFDIPOT

テストの専門家James Bach氏の「Heuristic Test Strategy Model」は、製品を7つの面から見る考え方です [6], [7]。頭文字を取ってSFDIPOTと呼ばれます。**ヒューリスティック**(=必ず正しいわけではないが、考える助けになる経験則)として使います。

| 面 | 意味 | 例Aでの観点 |
| --- | --- | --- |
| Structure(構造) | 何でできているか | 追加した権限、ライブラリ、テーブル |
| Function(機能) | 何ができるか | 添付、表示、削除 |
| Data(データ) | 何を扱うか | 大きい画像、壊れた画像、0枚と5枚 |
| Interfaces(接点) | 何とつながるか | 写真ピッカー、共有メニュー |
| Platform(環境) | 何に依存するか | OSの版、画面サイズ、空き容量 |
| Operations(使われ方) | 実際にどう使うか | 片手操作、電車内の圏外、TalkBack |
| Time(時間) | 時間やタイミングの影響 | 連打、保存中の回転、翌日の再表示 |

### 5-2. 道具その2 Android固有の観点

SFDIPOTは汎用の考え方なので、Android特有の出来事は別の表で補います。多くは公式の「コアアプリ品質ガイドライン」にも含まれます [14]。

| 分類 | 確かめること | 起こし方の例 |
| --- | --- | --- |
| 画面の再作成 | 回転や折りたたみで入力が残るか | 端末を回転する |
| プロセス終了 | OSがアプリを終了した後に復元できるか | 9章のadb手順 |
| 中断と再開 | 着信、画面ロック、アプリ切替の後も続けられるか | ホームへ戻り、再び開く |
| 権限 | 拒否や後からの取り消しに耐えるか | 設定で権限を外す |
| 通信 | 圏外、低速、途中切断で壊れないか | 機内モード |
| 保存領域 | 空き不足で失敗しても本文が残るか | 容量を埋めたエミュレータ |
| 画面サイズ | タブレットや分割画面で崩れないか | 画面分割 |
| 見た目 | ダークテーマ、文字拡大、多言語で読めるか | 文字サイズを200%にする |
| アクセシビリティ | 読み上げで操作でき、タップ領域が48dp以上か | TalkBack |
| 性能と安定性 | クラッシュ、ANR、メモリ過多がないか | Android Studio Profiler |
| 戻る操作 | 戻るジェスチャーで意図せずデータを失わないか | 編集中に戻る |
| アップデート | 旧版のデータが新版で使えるか | 旧版の上に新版を入れる |

**ANR**(=Application Not Responding。アプリが固まって応答しない状態)です。

### 5-3. 単体テスト向けの境界と異常

公式ドキュメントは、単体テストで境界値、通信エラー、壊れたデータ、保存領域の満杯、処理中の画面再作成といった端のケースも扱うよう例示しています [2]。

📖 このセクションで登場した用語

- ヒューリスティック:発想を助ける経験則
- プロセス:実行中のアプリの本体。終了するとメモリ上の情報は消える
- dp:画面密度に左右されない長さの単位
- TalkBack:画面を読み上げるAndroidの機能
- ANR:応答がない状態

---

## 6. STEP4 テストケースに具体化する

> 💡 この章では、観点を「実行できるケース」に変える4つの技法を説明します。技法を使うと、少ない件数で効率よく確認できます。

### 6-1. 同値分割と境界値分析

**同値分割**は、同じ扱いになる値をまとめて代表を1つ試す方法です。**境界値分析**は、扱いが切り替わる境目を試す方法です。不具合は「以下」と「未満」の書き間違いが起きる境目に集まりやすいためです。

| 添付の合計枚数 | 区分 | 期待結果 |
| --- | --- | --- |
| 0 | 有効(下限) | 本文があれば保存できる(本文も空なら保存ボタンは無効) |
| 1 | 有効 | 保存できる |
| 5 | 有効(上限) | 保存できる |
| 6 | 無効(上限超え) | 追加されず、案内が出る |

### 6-2. デシジョンテーブル

**デシジョンテーブル**は、条件の組み合わせを表にする方法です。組み合わせの抜けを目で確認できます。「-」は結果に影響しないことを表します。

| 条件と結果 | 規則1 | 規則2 | 規則3 | 規則4 |
| --- | --- | --- | --- | --- |
| 本文か添付がある | いいえ | はい | はい | はい |
| 画像の取り込み中 | - | はい | いいえ | いいえ |
| 空き容量が足りる | - | - | いいえ | はい |
| **保存ボタン** | 無効 | 無効 | 有効 | 有効 |
| **保存の結果** | - | - | 失敗を表示し内容を保持 | 成功 |

### 6-3. 状態遷移テスト

**状態遷移テスト**は、状態とその移り変わりを確かめる方法です。信号機の色と切り替わりを順に確認するのと似ています。次の図は、画像1枚の取り込み状態です。

```mermaid
stateDiagram-v2
    state "未選択" as Idle
    state "取り込み中" as Importing
    state "添付済み" as Attached
    state "失敗" as Failed
    [*] --> Idle
    Idle --> Importing: 写真を選ぶ
    Importing --> Attached: 成功
    Importing --> Failed: エラー
    Importing --> Idle: 取り消し
    Failed --> Importing: 再試行
    Failed --> Idle: 閉じる
    Attached --> Idle: 削除
```

各状態の意味:

- 「未選択」:まだ画像がない
- 「取り込み中」:選んだ画像をアプリの保存領域へコピーしている
- 「添付済み」:保存して表示できる
- 「失敗」:理由を表示し、再試行できる

確認するのは矢印のある遷移だけではありません。「取り込み中に同じ写真をもう一度選ぶ」のような、図にない操作が起きても壊れないかも調べます。

### 6-4. 経験に基づく推測

過去の不具合から「起きそうな失敗」を考える方法(エラー推測)です。例Aでは「選んだ直後は表示できるのに、アプリの再起動後に表示できない」が候補です。写真ピッカーから受け取るアクセス権は期限があるため、アプリ内へのコピーか、永続的なアクセス権の取得が必要になります。

📖 このセクションで登場した用語

- 同値分割:同じ扱いの値をグループにする技法
- 境界値分析:境目の値を試す技法
- デシジョンテーブル:条件と結果の組み合わせ表
- 状態遷移テスト:状態の移り変わりを確かめる技法
- URI:データの場所を指す文字列

---

## 7. STEP5 優先順位を決める

> 💡 この章では、限られた時間でどれを先に確かめるかを決めます。すべてを同じ深さで試すことはできないためです。

**リスク**(=困ったことが起きる可能性と、その被害の大きさ)を点数にします。

| 点数 | 影響度 | 発生の可能性 |
| --- | --- | --- |
| 3 | データ消失、情報漏えい、起動不可 | 新規の処理、過去に不具合が多い |
| 2 | 主要な操作ができないが回避できる | 既存の処理を一部変更 |
| 1 | 見た目の軽い乱れ | 変更がほとんどない |

次の図は優先度の判定手順です。

```mermaid
flowchart TD
    A["観点を1つ選ぶ"] --> B{"データ消失や情報漏えいがあるか"}
    B -->|はい| H["優先度 高"]
    B -->|いいえ| C["影響度と可能性を掛ける"]
    C --> D{"点数は6以上か"}
    D -->|はい| H
    D -->|いいえ| E{"点数は3以上か"}
    E -->|はい| M["優先度 中"]
    E -->|いいえ| L["優先度 低"]
```

各ノードの意味:

- 「データ消失や情報漏えいがあるか」:可能性が低くても最優先にする条件
- 「影響度と可能性を掛ける」:1点から9点の値になる
- 「高」「中」「低」:実行する順番と、自動化する順番に使う

この点数の区切りは説明用の一例です。チームで合意した基準に置き換えてください。

📖 このセクションで登場した用語

- リスク:発生可能性と影響の大きさの組
- リスクベースドテスト:リスクの大きい所から確かめる進め方

---

## 8. STEP6 テストの階層に割り当てる

> 💡 この章では、各ケースを「どの大きさのテスト」で確かめるかを決めます。大きさを誤ると、遅くて不安定なテストが増えます。

### 8-1. 公式の5階層

小さいテストは部品の検品、大きいテストは完成車の試乗にあたります。Android公式は、小さいテストを多く、大きいテストを少なくする方針を示し、5階層の例を挙げています [1]。

| 階層 | 範囲 | 主な実行場所 | 実行の時期 |
| --- | --- | --- | --- |
| Unit | 1つの関数やクラス | 開発PC上のJVM | コミットごと |
| Component | モジュールや部品 | JVM、エミュレータ | コミットごと |
| Feature | 機能全体の連携 | JVM、エミュレータ、実機 | マージ前 |
| Application | アプリ全体(デバッグ版) | エミュレータ、実機 | マージ後など |
| Release Candidate | 最適化した公開版相当 | エミュレータ、実機 | リリース前 |

次の図は、階層を選ぶときの考え方です。**できるだけ下の階層で確かめられないか**を順に問います。

```mermaid
flowchart TD
    A["テストケース"] --> B{"Androidに依存しない計算や判定か"}
    B -->|はい| U["Unit"]
    B -->|いいえ| C{"1つの部品の表示や操作か"}
    C -->|はい| P["Component"]
    C -->|いいえ| D{"偽物の接続先で確認できるか"}
    D -->|はい| F["Feature"]
    D -->|いいえ| E{"公開版でのみ分かる問題か"}
    E -->|いいえ| AP["Application"]
    E -->|はい| RC["Release Candidate"]
```

各ノードの意味:

- 「偽物の接続先」:本物のサーバーやDBの代わりに置く、振る舞いを制御できる部品
- 「公開版でのみ分かる問題」:コードの縮小や最適化で起きる不具合、実環境の性能など

### 8-2. 何を重視して選ぶか

GoogleのAdam Bender氏は、テストの配分を考える軸としてSMURFを紹介しています [4]。

| 頭文字 | 意味 | 小さいテスト | 大きいテスト |
| --- | --- | --- | --- |
| Speed | 速さ | 有利 | 不利 |
| Maintainability | 保守のしやすさ | 有利 | 不利 |
| Utilization | 資源の使用量 | 有利 | 不利 |
| Reliability | 結果の安定性 | 有利 | 不利 |
| Fidelity | 本番環境への近さ | 不利 | 有利 |

大きいテストに偏ると、失敗の原因を特定しにくく、結果も遅くなります。同じGoogle Testing Blogでは、Mike Wacker氏が70対20対10(単体、結合、E2E)を最初の目安として挙げています [5]。これは2015年の目安で、Android公式の戦略ページは比率の数値を定めていません [1]。

自動化だけでなく、台本を決めずに触る**探索的テスト**も併用します。公式も手動テストを戦略の一部にできるとしています [1]。

📖 このセクションで登場した用語

- JVM:開発PC上でKotlinやJavaを動かす実行環境
- テストダブル:本物の代わりに使う部品の総称
- フェイク:簡易的だが実際に動く代用品
- E2E:利用者の操作を最初から最後まで通して確かめるテスト
- 不安定なテスト:コードが同じでも成功したり失敗したりするテスト

---

## 9. STEP7 実装して実行する

> 💡 この章では、例Aのケースをコードと端末操作で確かめます。観点表の行とテストを対応させると、何が確認済みか分かります。

### 9-1. 単体テスト 枚数の境界値

上限の判定を画面から切り離すのは、端末なしで速く何度でも確かめるためです。

```kotlin
// 判定をAndroidに依存しない形にする。JVMだけでテストできるようにするため
object AttachmentPolicy {
    // 上限を1か所にまとめる。仕様変更時の直し忘れを防ぐため
    const val MAX = 5

    fun canAdd(currentCount: Int, adding: Int): Boolean =
        // 不正な入力を先に除く。負の数で上限をすり抜けないようにするため
        currentCount >= 0 && adding > 0 &&
            // 足し算ではなく引き算で比べる。極端に大きい値の桁あふれを避けるため
            adding <= MAX - currentCount
}
```

```kotlin
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AttachmentPolicyTest {
    // 境目の内側と外側を対で書く。「以下」と「未満」の取り違えを検出するため
    @Test fun fifthImageIsAccepted() = assertTrue(AttachmentPolicy.canAdd(4, 1))
    @Test fun sixthImageIsRejected() = assertFalse(AttachmentPolicy.canAdd(5, 1))

    // 写真ピッカーは複数選択できるため、一度に超える場合も確かめる
    @Test fun sixAtOnceIsRejected() = assertFalse(AttachmentPolicy.canAdd(0, 6))

    // 何も選ばずに閉じた場合に、追加扱いにしないことを確かめる
    @Test fun addingNothingIsRejected() = assertFalse(AttachmentPolicy.canAdd(0, 0))
}
```

**動作トレース**(`canAdd(4, 1)` の場合)

| 順番 | 評価する式 | 値 |
| --- | --- | --- |
| 1 | `currentCount >= 0` | `4 >= 0` は true |
| 2 | `adding > 0` | `1 > 0` は true |
| 3 | `MAX - currentCount` | `5 - 4 = 1` |
| 4 | `adding <= 1` | `1 <= 1` は true |
| 結果 | すべて true | **追加できる** |

`canAdd(5, 1)` では順番3が `0` になり、`1 <= 0` が false なので追加できません。

この単体テストで分かるのは、追加できるかどうかの判定だけです。A01の「案内を表示」は、画面部品を表示するComponentテストで確かめます。`AttachmentSection` は説明用の画面部品です。

```kotlin
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Rule
import org.junit.Test

class AttachmentLimitTest {
    @get:Rule val rule = createComposeRule()

    @Test fun sixthImageShowsGuidance() {
        rule.setContent {
            // 写真ピッカーは別の画面なので、「1枚選んだ」という結果だけを返す偽物に置き換える
            AttachmentSection(initialCount = 5, pickPhotos = { onPicked -> onPicked(1) })
        }

        rule.onNodeWithTag("addPhoto").performClick()

        // 判定の戻り値ではなく、利用者に見える案内を確かめる
        rule.onNodeWithText("写真は5枚まで添付できます").assertIsDisplayed()
        // 案内を出しながら6枚目を追加してしまう不具合も検出する
        rule.onNodeWithTag("photoCount").assertTextEquals("5/5")
    }
}
```

### 9-2. UIの状態復元テスト

回転などで入力が消えないかは、状態の保存と復元を擬似的に起こして確かめます。`NoteEditor` は説明用の画面部品で、本文欄に `body` というタグがある想定です。

```kotlin
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTextInput
import org.junit.Rule
import org.junit.Test

class NoteEditorRestoreTest {
    // Composeの画面を単独で表示する。アプリ全体を起動せず速く確かめるため
    @get:Rule val rule = createComposeRule()

    @Test fun bodySurvivesStateRestore() {
        // 専用のテスターで表示する。保存と復元を任意の時点で起こすため
        val restorer = StateRestorationTester(rule)
        restorer.setContent { NoteEditor() }

        rule.onNodeWithTag("body").performTextInput("milk")
        // 保存と復元を模擬する。rememberSaveableの使い忘れを検出するため
        restorer.emulateSavedInstanceStateRestore()

        rule.onNodeWithTag("body").assertTextContains("milk")
    }
}
```

このテストは**プロセス終了そのものではありません**。ViewModelだけが持つ状態などは、次の9-4で確かめます。また、Composeのバージョンによって推奨されるテストAPIが変わるため、非推奨の警告が出たら公式の移行案内に従ってください。

### 9-3. データ移行テスト

旧版のデータを失うと取り返しがつかないため、優先度は「高」です。次の `MigrationTestHelper` コンストラクタは Room 2.4.0 以降が必要で、Room 2.0〜2.3 とは互換性がありません。Room 3系もAPIが異なります [17]。

```kotlin
import androidx.room.testing.MigrationTestHelper
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

private const val TEST_DB = "migration-test"

@RunWith(AndroidJUnit4::class)
class NoteMigrationTest {
    // 出力済みのスキーマ定義を使う。過去の版のDBを再現するため
    @get:Rule val helper = MigrationTestHelper(
        InstrumentationRegistry.getInstrumentation(),
        AppDatabase::class.java
    )

    @Test fun existingNoteSurvivesMigration() {
        // 版1のDBに利用者データを入れる。空のDBではデータ消失に気づけないため
        helper.createDatabase(TEST_DB, 1).apply {
            execSQL("INSERT INTO notes (id, body) VALUES (1, 'milk')")
            close()
        }

        // 版2へ移行し、表の構造も検証する。定義とのずれを公開前に見つけるため
        val db = helper.runMigrationsAndValidate(TEST_DB, 2, true, MIGRATION_1_2)

        // 構造だけでなく中身も確かめる。構造が正しくても値が消える場合があるため
        db.query("SELECT body FROM notes WHERE id = 1").use { cursor ->
            assertTrue(cursor.moveToFirst())
            assertEquals("milk", cursor.getString(0))
        }
    }
}
```

`AppDatabase` と `MIGRATION_1_2` は、アプリ側に定義がある前提です。ほかに、次の準備が必要です([公式の手順](https://developer.android.com/training/data-storage/room/migrating-db-versions)。例はRoom 3系の名前で書かれています)。

- **スキーマの出力設定**:版1と版2の両方のスキーマを出力しておきます。
- **テスト用の依存関係**:`MigrationTestHelper` を含む `room-testing` を、Room本体と同じ版で追加します。
- **スキーマの読み込み設定**:スキーマの出力先を、テスト用のassetsに追加します。追加しないと、テストがスキーマを読み込めません。Room Gradle Pluginが自動で追加するのは、Room 2.7.0以降([2.7.0-alpha07で導入](https://developer.android.com/jetpack/androidx/releases/room#2.7.0-alpha07))だけです。Room 2.6.1などの2.6系では、プラグインを使っていても、次の設定が必要です。

```kotlin
// build.gradle.kts
android {
    sourceSets {
        // テストが出力済みのスキーマを読めるようにするため。Room 2.7.0以降でRoom Gradle Pluginを使う場合だけ省略できる
        // パスは、スキーマの出力先(プラグインではschemaDirectory)に合わせる
        getByName("androidTest").assets.srcDir("$projectDir/schemas")
    }
}

dependencies {
    // roomVersion はRoom本体と共通の変数。版の食い違いを防ぐため
    androidTestImplementation("androidx.room:room-testing:$roomVersion")
}
```

### 9-4. プロセス終了を手で確かめる

回転や「アクティビティを保持しない」設定ではプロセスが残るため、プロセス終了の確認にはなりません [18]。手順は次のとおりです。

1. アプリで本文を入力し、写真を選ぶ
2. ホームボタンで背景に回す
3. 下のコマンドでプロセスを終了し、PID(=プロセス番号)が消えたことを確かめる
4. **最近使ったアプリ**の一覧から開き直す
5. 入力内容と画面の位置が戻るか確認する

```bash
# 背景のアプリのプロセスを終了する。OSによる終了に近い状況を作るため
adb shell am kill com.example.memo

# 何も表示されなければ終了できている。終了に失敗したまま合格にしないため
adb shell pidof com.example.memo
```

`am force-stop` は利用者による強制停止の扱いになり、画面の履歴も失われるため、この確認には使いません [18]。

### 9-5. 環境を切り替えるコマンド

手作業の設定変更を減らし、同じ条件を再現するために使います。端末によって使えない場合があります。

```bash
# 変更前の設定を控える。確認後に、その端末の元の値へ戻すため
FONT_SCALE=$(adb shell settings get system font_scale | tr -d '\r')
NIGHT_MODE=$(adb shell cmd uimode night | tr -d '\r' | sed 's/^Night mode: //')
echo "font_scale=$FONT_SCALE night=$NIGHT_MODE"

# 文字サイズを2倍にする。文字の切れや重なりを見つけるため
adb shell settings put system font_scale 2.0

# ダークテーマにする。背景と同じ色の文字を見つけるため
adb shell cmd uimode night yes

# 旧版を入れられる端末を用意する（新版が入ったままだと旧版の導入に失敗するため、対象アプリが未導入の検証専用端末を使うのを優先する）
# やむを得ず事前に対象アプリを削除すると、端末内のメモを含むローカルデータが失われるため、必要なデータは必ず先にバックアップする
# 旧版を入れ、Success で完了したことと、入った版が旧版であることを確認する
adb install app-old.apk
adb shell dumpsys package com.example.memo | grep -E "versionCode|versionName"

# 上の2点を確認できたあとだけ旧版を起動する。.MainActivity は、アプリの起動画面の名前に置き換える
adb shell am start -n com.example.memo/.MainActivity

# ここで端末を操作し、旧版でメモを作って保存する。データがないと、移行の失敗に気づけないため

# 新版を上書きする。実際の更新と同じ経路を通すため
# Success で完了したことと、入った版が新版であることを確認する。失敗すると旧版とメモが残り、移行できたように見えるため
adb install -r app-new.apk
adb shell dumpsys package com.example.memo | grep -E "versionCode|versionName"

# 上の2点を確認できたあとだけ新版を起動し、旧版で作ったメモが残っているか確かめる
adb shell am start -n com.example.memo/.MainActivity

# 確認後は控えた値に戻す。次のテストに影響を残さないため
# null は未設定だったことを表す。1.0 を書き込まず、設定ごと消して元の状態にする
if [ "$FONT_SCALE" = "null" ]; then
  adb shell settings delete system font_scale
else
  adb shell settings put system font_scale "$FONT_SCALE"
fi
adb shell cmd uimode night "$NIGHT_MODE"
```

控えた値は、同じターミナルを開いている間だけ残ります。途中で閉じても戻せるように、`echo` で表示した値も記録してください。

📖 このセクションで登場した用語

- rememberSaveable:画面の再作成後も値を残すComposeの仕組み
- スキーマ:データベースの表の構造
- マイグレーション:旧い構造のデータを新しい構造へ移す処理
- adb:PCからAndroid端末を操作するツール

---

## 10. 保守対応の進め方

> 💡 この章では、保守に特有の観点の作り方を説明します。新機能と違い「現在の動き」が基準になります。

### 10-1. 保守の種類ごとの着眼点

| 保守の種類 | 最初にすること | 主な観点 |
| --- | --- | --- |
| 不具合修正 | 再現するテストを書き、失敗を確認する | 修正の確認、同じ原因を持つ別の箇所 |
| リファクタリング | 現在の動きをテストに記録する | 外から見た動きが変わらないこと |
| ライブラリ更新 | 変更履歴と依存関係を確認する | 使っている機能、公開版のビルド |
| targetSdk更新 | 動作変更の一覧を読む | OSの新しい制限、権限、画面 |
| DBや保存形式の変更 | 旧版のデータを用意する | 移行、空データ、大量データ |

**リファクタリング**(=外から見た動きを変えずに内部を整理すること)です。

### 10-2. 不具合修正の流れ

先に失敗するテストを作るのは、そのテストが本当に不具合を検出できると確かめるためです。

```mermaid
flowchart TD
    A["不具合報告"] --> B["手元で再現する"]
    B --> C["失敗するテストを書く"]
    C --> D["原因を調べて修正する"]
    D --> E{"テストは成功するか"}
    E -->|いいえ| D
    E -->|はい| F["同じ原因の箇所を探す"]
    F --> G["影響範囲の回帰テスト"]
    G --> H["テストを残してマージする"]
```

各ノードの意味:

- 「手元で再現する」:端末、OS、操作、データをそろえる
- 「同じ原因の箇所を探す」:同じ書き方をした別の画面などを確認する
- 「テストを残してマージする」:再発を自動で検出できる状態にする

### 10-3. テストのない古いコードを直すとき

Michael Feathers氏が名付けた**仕様化テスト**(characterization test)は、「あるべき動き」ではなく「今の実際の動き」を記録するテストです [8]。引っ越し前に部屋の写真を撮り、元どおりか比べるのに似ています。

```kotlin
@Test fun currentBehaviorOfTitle() {
    // 仕様書ではなく現在の出力を期待値にする。整理の前後で変化を検出するため
    assertEquals("(no title)", titleOf(""))
    // 不自然に見える動きもそのまま記録する。依存する画面があるかもしれないため
    assertEquals("   ", titleOf("   "))
}
```

`titleOf` は説明用の関数です。記録した動きが不具合だと分かった場合は、依頼者に確認してから別の変更として直します。整理と仕様変更を混ぜると、失敗の原因が分からなくなるためです。

### 10-4. 例B targetSdk 37への更新

Android 17の変更には、**すべてのアプリに影響するもの**と、**targetSdk 37にしたアプリだけに影響するもの**があります [9], [10]。

| 適用対象 | 変更点 | 追加する観点 |
| --- | --- | --- |
| 全アプリ | 端末のRAMに応じたアプリのメモリ上限 [9] | 大きい画像を繰り返し扱っても終了しないか |
| 全アプリ | Keystoreの鍵の数の上限 [11] | 鍵を使うたびに作り続けていないか |
| 全アプリ | 背景での音声操作の制限 [11] | 背景再生や音量操作が必要な機能が動くか |
| 全アプリ | SMSのワンタイムパスワード保護の拡張 [9] | SMS認証が遅れたり失敗したりしないか |
| targetSdk 37 | `MessageQueue` の実装刷新 [12] | 内部構造に依存するコードやテストが動くか |
| targetSdk 37 | `static final` フィールドの変更不可 [10] | リフレクションで書き換える処理がないか |
| targetSdk 37 | ローカルネットワーク権限の必須化 [10] | 許可と拒否の両方で、LAN内の機器と通信を確認 |
| targetSdk 37 | 大画面で向きやサイズ変更の制限を回避できない [11] | 横向きや分割画面で崩れないか(最小幅 `sw` が600dp以上の画面) |
| targetSdk 37 | 証明書の透明性が既定で有効 [13] | すべての接続先とHTTPS通信できるか |

`sw`(=smallest width。画面の短い辺の長さ)は、端末を回転しても変わりません。横向きにしたときの幅だけが600dpを超えるスマートフォンで試しても、この変更を確認したことにはなりません。

テストツールも影響を受けます。公式は、Robolectricを4.17以上にすることなどを案内しています [12]。

**端末の版とtargetSdkを組み合わせる**と、原因を切り分けられます。

| 組み合わせ | Android 16端末 | Android 17端末 |
| --- | --- | --- |
| targetSdk 36 | 現状の基準 | 全アプリ向け変更の影響が分かる |
| targetSdk 37 | 古いOSで壊れていないか分かる | targetSdk 37向け変更の影響が分かる |

メモリ上限の影響を受けた終了は、`ApplicationExitInfo` で調べられます。見る場所は、Android 17の版によって異なります [9]。

| Android 17の版 | 判定方法 |
| --- | --- |
| QPR2(APIレベル37.2)以降 | `getReason()` が `REASON_MEMORY_LIMITER` を返す。説明の文字列には頼らない |
| 最初の版とQPR1(37.0、37.1) | `getReason()` が `REASON_OTHER` を返し、`getDescription()` に `MemoryLimiter:AnonSwap` が含まれる |

**Google Playの要件**: 2026年8月31日以降、電話向けの新規アプリと更新はAndroid 16(APIレベル36)以上が必要です。延長申請の期限だった11月1日も過ぎています [15]。Wear OSやTVなどは必要な値が異なります。API 37必須化の日付は、今回の調査では確認できませんでした。

📖 このセクションで登場した用語

- リフレクション:実行中にクラスの中身を調べたり書き換えたりする仕組み
- Keystore:暗号鍵を安全に保管するAndroidの仕組み
- RAM:アプリが実行中に使う作業用メモリ
- LAN:家庭や社内などの限られた範囲のネットワーク

---

## 11. 完成例 テスト観点表

> 💡 この章では、ここまでの手順の成果物を示します。この形をひな形にして、自分のアプリに置き換えてください。

「根拠」の列を置くのは、レビューで「なぜこのテストがあるのか」を説明できるようにするためです。

### 11-1. 例A 写真添付

| ID | 観点 | 条件と操作 | 期待結果 | 根拠 | 優先度 | 階層・方法 |
| --- | --- | --- | --- | --- | --- | --- |
| A01 | 枚数の上限 | 5枚ある状態で追加 | 追加せず案内を表示 | 境界値 | 中 | Unit(追加の可否)、Component(案内の表示) |
| A02 | 選択の取り消し | 何も選ばず閉じる | 変化なし | 状態遷移 | 中 | Component |
| A03 | 壊れた画像 | 読めないファイルを選ぶ | 落ちずに失敗を表示 | Data | 高 | Feature |
| A04 | 大きい画像 | 高解像度を5枚 | 落ちずに操作できる | メモリ | 高 | Application |
| A05 | 容量不足 | 空きがない状態で保存 | 本文を保持し理由を表示 | データ消失 | 高 | Feature |
| A06 | 画面の回転 | 取り込み中に回転 | 二重追加も消失もない | Time | 高 | Feature |
| A07 | プロセス終了 | 背景で終了して復帰 | 本文と添付が戻る | Android固有 | 高 | 手動 |
| A08 | 再起動後の表示 | 端末を再起動して開く | 画像が表示される | エラー推測 | 高 | 手動 |
| A09 | メモの削除 | 添付付きメモを削除 | 画像ファイルも消える | 影響範囲 | 高 | Feature |
| A10 | データ移行 | 旧版から更新 | 既存メモが残る | データ消失 | 高 | Component(端末で実行) |
| A11 | 連打 | 保存を素早く2回 | 1件だけ保存 | Time | 中 | Component |
| A12 | 文字拡大とテーマ | 文字200%とダーク | 読めて操作できる | 見た目 | 中 | Component |
| A13 | 読み上げ | TalkBackで添付と削除 | 各ボタンの意味が分かる | アクセシビリティ | 中 | 手動 |
| A14 | 大画面 | タブレットと分割画面 | 崩れず全機能が使える | Platform | 中 | Application |
| A15 | 公開版ビルド | 縮小と最適化を有効化 | 主要な流れが通る | 公開版のみの問題 | 高 | RC |

見た目の確認には、画面の画像を比べる**スクリーンショットテスト**も使えます。Googleのサンプルアプリ「Now in Android」は、文字倍率2や複数の画面幅のスクリーンショットを取り、モックライブラリではなくフェイクを使う方針を公開しています [3]。

### 11-2. 例B targetSdk 37

| ID | 観点 | 条件と操作 | 期待結果 | 優先度 |
| --- | --- | --- | --- | --- |
| B01 | 主要な流れ | 2×2の4通りで実行 | すべて同じ結果 | 高 |
| B02 | テスト基盤 | ツール更新後に全テスト | 環境起因の失敗がない | 高 |
| B03 | 大画面の向き | 最小幅 `sw` が600dp以上の画面で回転 | 崩れず入力が残る | 高 |
| B04 | 通信 | 全接続先へHTTPS | 証明書エラーがない | 高 |
| B05 | メモリ | 画像の表示を繰り返す | 強制終了しない | 高 |
| B06 | 旧OS | `minSdk` の端末で起動 | 従来どおり動く | 中 |

### 11-3. 観点表のレビュー項目

| 確認すること | はい/いいえ |
| --- | --- |
| 正常、異常、境界のすべてがあるか | |
| 中断、復帰、再起動を考えたか | |
| 旧版からの更新を考えたか | |
| 期待結果が、誰が見ても判定できる文になっているか | |
| テストしない範囲と、その理由を書いたか | |
| 未確定の仕様が残っていないか | |

---

## 12. リリース前後の確認

> 💡 この章では、公開の判断と公開後の監視を説明します。テストで見つからなかった問題を早く知るためです。

### 12-1. 合格基準の例

| 項目 | 基準の例 |
| --- | --- |
| 優先度「高」 | すべて成功 |
| 優先度「中」 | 失敗がある場合は、対応方針を合意 |
| 自動テスト | すべて成功。再実行で通っただけのものは原因を記録 |
| 未実施 | 理由とリスクを記録して承認を得る |

公式の例では、Release Candidateのテストを夜間に電話、折りたたみ、タブレットで実行し、リリース前には多数の端末で実行します [1]。

### 12-2. Android vitalsでの監視

**Android vitals**(=Google Playが収集する、安定性などの品質指標)には、超えると掲載の見つかりやすさに影響する基準があります [16]。

| 指標 | 全体の基準 | 電話1機種あたりの基準 |
| --- | --- | --- |
| ユーザーが認識するクラッシュ率 | 1.09% | 8% |
| ユーザーが認識するANR率 | 0.47% | 8% |

メモリ使用量などの基準を超えたアプリは、**2027年2月15日**から掲載に影響が出る可能性があります [16]。本ガイドの基準日から約7週間後です。基準値は端末のRAMやアプリの状態で異なるため、公式の表を確認してください。

公開は少ない割合の利用者から始め(段階的公開)、指標を見ながら広げると、被害を小さくできます。

📖 このセクションで登場した用語

- クラッシュ:アプリが異常終了すること
- 段階的公開:一部の利用者から順に配信する方法

---

## まとめ

| 手順 | 自分への問い |
| --- | --- |
| STEP1 | 何が、なぜ変わるのか |
| STEP2 | その変更はどこまで届くのか |
| STEP3 | SFDIPOTとAndroid固有の表で抜けはないか |
| STEP4 | 境目、組み合わせ、状態の移り変わりを試したか |
| STEP5 | 壊れたら一番困るのはどれか |
| STEP6 | もっと小さいテストで確かめられないか |
| STEP7 | 観点表の行と実行結果が対応しているか |

最初の一歩として、直近の変更を1つ選び、観点を10行書いてみてください。リリース後に見つかった不具合は観点表に追記し、次の変更で使います。

---

## 参考資料

| No | 資料 | 著者・発行元 | 本ガイドで使った内容 |
| --- | --- | --- | --- |
| 1 | [Testing strategies](https://developer.android.com/training/testing/fundamentals/strategies)(2026-12-21更新) | Android Developers | 5階層、実行時期、手動テスト |
| 2 | [What to test in Android](https://developer.android.com/training/testing/fundamentals/what-to-test)(2026-11-23更新) | Android Developers | 単体テストの対象と端のケース |
| 3 | [Testing strategy and how to test](https://www.github.com/android/nowinandroid/wiki/Testing-strategy-and-how-to-test) | Now in Androidチーム | フェイクとスクリーンショットテスト |
| 4 | [SMURF: Beyond the Test Pyramid](https://testing.googleblog.com/2024/10/smurf-beyond-test-pyramid.html) | Adam Bender(Google) | テスト配分の5つの軸 |
| 5 | [Just Say No to More End-to-End Tests](https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html) | Mike Wacker(Google) | E2Eに偏る問題と比率の目安 |
| 6 | [Heuristic Test Strategy Model](https://developsense.com/htsm) | James Bach | 製品を見る面の考え方 |
| 7 | [SFDPOT or SFDIPOT?](https://testland.io/blog/sfdpot-sfdipot-product-factors)(二次資料) | Testland | SFDIPOTの7要素と版の確認 |
| 8 | [The regression tests nobody writes](https://stackoverflow.blog/2026/10/22/the-regression-tests-nobody-writes-capturing-how-software-actually-behaves/) | Stack Overflow Blog | 仕様化テストとFeathers氏の考え |
| 9 | [Behavior changes: all apps](https://developer.android.com/about/versions/17/behavior-changes-all) | Android Developers | Android 17の全アプリ向け変更 |
| 10 | [Behavior changes: targeting Android 17](https://developer.android.com/about/versions/17/behavior-changes-17) | Android Developers | targetSdk 37向け変更 |
| 11 | [Android 17 features and changes](https://developer.android.com/about/versions/17/summary) | Android Developers | 変更一覧 |
| 12 | [MessageQueue behavior change](https://developer.android.com/about/versions/17/changes/messagequeue) | Android Developers | テストツールへの影響 |
| 13 | [The Fourth Beta of Android 17](https://android-developers.googleblog.com/2026/04/the-fourth-beta-of-android-17.html) | Dan Galpin(Google) | 互換性テストとメモリ上限 |
| 14 | [Core app quality guidelines](https://developer.android.com/docs/quality-guidelines/core-app-quality) | Android Developers | Android固有の品質観点 |
| 15 | [Target API level requirements](https://support.google.com/googleplay/android-developer/answer/11926878) | Google Play Help | 対象APIレベルの要件 |
| 16 | [Android vitals](https://developer.android.com/google/play/vitals) | Android Developers | 品質基準値と2027年の適用 |
| 17 | [MigrationTestHelper(Room 3)](https://developer.android.com/reference/androidx/room3/testing/MigrationTestHelper) | Android Developers | Room 3系でAPIが異なること |
| 18 | [Did your process death test actually kill the process?](https://dev.to/byfedin/did-your-process-death-test-actually-kill-the-process-503d)(個人の投稿) | Evgenii Fedin | プロセス終了の確認方法 |

さらに学ぶには、Google Developer ExpertのJaewoong Eum(skydoves)氏が公開する [android-testing-skills](https://github.com/skydoves/android-testing-skills) も参考になります。

**調査上の注意**

- 9から13の資料は、主にウェブ検索の抜粋で確認しました。実装前に本文を読んでください。
- 7章の点数基準、11章の観点表、12-1の合格基準は、本ガイドで作成した例です。
- コードは説明用で、このガイドの作成時にはビルドも実行もしていません。
