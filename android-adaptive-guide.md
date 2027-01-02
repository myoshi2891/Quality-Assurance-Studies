# 初学者向け Android アダプティブ対応とテスト 完全ステップガイド

> 情報の基準日：2026年12月27日
> 本文の `[S1]` などの番号は、末尾の「参考ソース一覧」のURLに対応します。
> コード例は学習用の最小構成で、このガイドの作成時にビルド実行はしていません。導入時は各ライブラリのリリースノートで版を確認してください。

## 目次

1. アダプティブ対応とは
2. いつまでに何が必要か
3. 品質ガイドラインの3つのTier
4. ウィンドウサイズクラス
5. 実装ステップ
6. テスト戦略
7. 自動テストの実装
8. 手動テストとテストケース
9. よくある不具合と対策
10. 完了チェックリスト
11. 参考ソース一覧

---

## 1. アダプティブ対応とは

💡 この章では「何に対応するのか」と「なぜ必要なのか」を説明します。

アダプティブ対応（＝アプリが使える表示領域に合わせて画面の組み立てを変えること）が必要なのは、同じアプリがスマホ、折りたたみ端末、タブレット、デスクトップ型端末など、形の違う画面で使われるからです [S2]。

例えるなら「水」です。コップに入れればコップの形に、皿に入れれば皿の形になります。アプリも入れ物（ウィンドウ）の形に合わせます。

### 似た言葉の整理

| 言葉 | 意味 | 例 |
|---|---|---|
| レスポンシブ | 同じ構成のまま、幅や余白を伸び縮みさせる | グリッドの列が2列から4列になる |
| アダプティブ | 構成そのものを切り替える | 下部ナビが左端のレールになる |
| 継続性 | 画面が変化しても作業の続きができる | 端末を開いても入力中の文章が残る |

最も大切な考え方は、**端末の種類ではなくウィンドウの大きさで判断する**ことです。タブレットでも分割画面にすればアプリの幅は狭くなるため、`isTablet` という判定では正しい画面を選べません [S5]。

📖 このセクションで登場した用語

- ウィンドウ：アプリが実際に使える表示領域
- 折りたたみ端末（Foldable）：画面を開閉できる端末
- 下部ナビ：画面の下に並ぶ切り替えボタン
- ナビゲーションレール：画面の端に縦に並ぶ切り替えボタン

---

## 2. いつまでに何が必要か

💡 この章では Google Play と Android OS の期限を整理します。

予定を立てる前に期限を知る理由は、期限を過ぎると更新の公開ができなくなる可能性があるからです。Google は2026年11月18日に新しい品質要件を発表しました [S1]。

| 時期 | 内容 |
|---|---|
| 2026年11月（開始済み） | Play Console で折りたたみ端末のスクリーンショットを公開できる。Tier 2 / Tier 1 のバッジ申請が可能 [S1] |
| 2027年4月 | 折りたたみ端末について Tier 3 以上が必須。新規公開と更新時に折りたたみ端末のスクリーンショット3枚（スマホ2枚に追加）が必要 [S1] |
| 2027年8月 | 新規アプリと更新は API レベル37（Android 17）を対象にする必要がある [S1] |

補足です [S1]。

- 基準を満たさないアプリは公開や更新ができなくなり、ストアでの表示が制限される可能性があります。
- 更新していない既存アプリは、引き続きダウンロードできます。
- ゲームには専用の大画面品質要件があります [S14]。
- スクリーンショットは、1:1 の内側画面を持つ端末と、4:3 の内側画面を持つ端末の形式が案内されています。詳しい構成は公式記事を確認してください。

### Android 17 で変わること

API レベル37を対象にすると、大画面（最小幅 sw が 600dp 以上）では画面の向きやサイズ変更の制限が無視されます。Android 16 にあった一時的な除外指定は使えなくなります [S6]。

| 無視される指定 | 意味 |
|---|---|
| `screenOrientation` / `setRequestedOrientation()` の縦固定・横固定 | 向きを固定できない |
| `resizeableActivity` | サイズ変更を拒否できない |
| `minAspectRatio` / `maxAspectRatio` | 縦横比を制限できない |

例外は、sw 600dp 未満の画面と、`android:appCategory` でゲームに分類されたアプリです。また、ユーザーは端末の設定で、アプリが要求する元の動作を選ぶこともできます [S6]。

📖 このセクションで登場した用語

- dp：画面密度が違っても見た目の大きさがそろう長さの単位
- sw（smallest width）：画面の短い辺の長さ
- API レベル：Android の版を表す番号
- targetSdk：アプリが「この版の動作に対応済み」と宣言する値

---

## 3. 品質ガイドラインの3つのTier

💡 この章では、目標の段階を決めるための基準を説明します。

段階が分かれている理由は、最低限の動作と、大画面を活かした体験とを分けて評価するためです [S2]。

この図は目指す順番を表しています。上から下へ読んでください。

```mermaid
flowchart TD
    A["現状のアプリを確認"] --> B["Tier 3 アダプティブ対応"]
    B --> C["Tier 2 アダプティブ最適化"]
    C --> D["Tier 1 アダプティブ差別化"]
```

各ノードの意味：

- 「現状のアプリを確認」：出発点の調査
- 「Tier 3」：全画面で動き、重要な操作ができる（必須の土台）
- 「Tier 2」：あらゆる画面でレイアウトを最適化する
- 「Tier 1」：折りたたみの姿勢やドラッグ＆ドロップなどで差をつける

### Tier 3 の主な要件 [S3]

| ガイドラインID | 内容 |
|---|---|
| `Config_Changes` | 表示領域を埋める。レターボックス（黒帯表示）にしない。回転・開閉・サイズ変更でスクロール位置、入力文字、再生位置を保つ |
| `Config_Combinations` | 「サイズ変更の後に回転」のような組み合わせにも耐える |
| `Multi-Window_Functionality` | マルチウィンドウで全機能が使える |
| `Multi-Resume` | フォーカスがなくても画面を更新し続ける。カメラやマイクは適切に手放し、取り戻す |
| `Camera_Preview` / `Media_Projection` | どの向きや状態でも比率と向きが正しい |
| `Keyboard_Input` / `Mouse_Trackpad_Basic` | 外部キーボードの入力と、クリック・選択・スクロール |
| `Stylus_Basic` / `Stylus_Text_Input` | タッチペンの基本操作と、入力欄への手書き |

> **読むときの注意**：[S1] の要約では、外部キーボードやマウスの基本対応が Tier 2 の説明に含まれています。一方、ガイドライン本体 [S2] [S3] では Tier 3 にも基本的な入力対応があります。テスト計画はガイドライン本体を基準にしてください。

### Tier 2 の主な要件 [S4]

| 分類 | 内容 |
|---|---|
| レイアウト | ウィンドウサイズクラスに応じた構成、必要に応じた複数ペイン |
| 補助UI | ボトムシート、ボタン、入力欄を大画面で全幅に引き伸ばさない |
| タッチ領域 | 48dp 以上 |
| フォーカス | 独自部品にもフォーカス表示を付ける |
| キーボード | Tab・矢印キー移動、コピーなどのショートカット、Space で再生、Enter で送信、Esc で閉じる |
| マウス | 右クリックメニュー、Ctrl＋ホイールの拡大、ホバー表示 |

Tier 1 には、デスクトップ、折りたたみ、カメラ・音声、タッチペンの体験別ガイドがあります [S2]。

📖 このセクションで登場した用語

- ペイン：画面を区切った1つの領域
- フォーカス：キー入力を受け取る対象になっている状態
- ホバー：カーソルを重ねた状態
- テーブルトップ：半開きで机に置いた姿勢

---

## 4. ウィンドウサイズクラス

💡 この章では、レイアウトを切り替える基準を説明します。

1dp ごとに画面を作り分けるのは現実的でないため、幅と高さを区分にまとめて扱います。服の S・M・L サイズと同じ考え方です [S5]。

| 幅の区分 | 範囲 | 代表的な構成（このガイドの推奨例） |
|---|---|---|
| Compact | 600dp 未満 | 1ペイン＋下部ナビ |
| Medium | 600dp 以上 840dp 未満 | 1ペイン＋レール |
| Expanded | 840dp 以上 1200dp 未満 | 2ペイン＋レール |
| Large | 1200dp 以上 1600dp 未満 | 2ペイン以上 |
| Extra-large | 1600dp 以上 | 2〜3ペイン |

高さも別に分類されます（Compact は480dp未満、Medium は480dp以上900dp未満、Expanded は900dp以上）[S5]。横向きのスマホは幅が広くても高さが低いので、高さの確認も必要です。

### 動作トレース：公式の推奨テスト端末に当てはめる

公式の推奨テストサイズ [S2] を区分に当てはめると、次のようになります。

| 端末 | サイズ | 幅の区分 | 注目点 |
|---|---|---|---|
| 1:1 折りたたみ内側 | 802×802dp | **Medium** | 840dp を2ペインの境目にすると1ペインになる |
| 4:3 折りたたみ内側 | 1024×768dp | Expanded | 2ペイン |
| 8インチタブレット | 1024×640dp | Expanded | 高さが比較的低い |
| 10.5インチタブレット | 1280×800dp | Large | 引き伸ばしに注意 |
| 13インチ Chromebook | 1600×900dp | Extra-large | 余白が大きくなる |

「折りたたみを開けば必ず2ペインになる」とは限らないことが、この表から分かります。

📖 このセクションで登場した用語

- ブレークポイント：レイアウトを切り替える境目の値
- ウィンドウサイズクラス：幅や高さをまとめた区分
- 正方形に近い画面：縦横比が 1:1 付近の画面

---

## 5. 実装ステップ

💡 この章では、Jetpack Compose でアダプティブ対応を組み込む順番を説明します。

順番を決める理由は、状態の保持が不安定なままレイアウトを変えると、不具合の原因を切り分けにくくなるからです。

```mermaid
flowchart TD
    S1["手順1 現状調査"] --> S2["手順2 ライブラリ追加"]
    S2 --> S3["手順3 状態の保持"]
    S3 --> S4["手順4 ナビゲーション切り替え"]
    S4 --> S5["手順5 2ペイン化"]
    S5 --> S6["手順6 入力と折りたたみ対応"]
    S6 --> S7["手順7 テスト"]
    S7 --> Q{"不具合があるか"}
    Q -->|あり| S3
    Q -->|なし| R["リリース準備"]
```

各ノードの意味：

- 「手順1〜6」：以下の小見出しの作業
- 「手順7」：第6章以降のテスト
- 「不具合があるか」（ひし形）：テスト結果の判定。あれば状態の保持から見直す

### 手順1：現状調査

修正の範囲を先に知るために、次を検索します。

| 探すもの | 問題になる理由 |
|---|---|
| `screenOrientation`、`resizeableActivity`、`AspectRatio` | Android 17 の大画面では無視される [S6] |
| `isTablet` のような端末判定 | 分割画面で判定がずれる |
| 画面全体のサイズを使う計算 | ウィンドウの大きさと一致しない |
| `fillMaxWidth()` を付けたボタンや入力欄 | 大画面で引き伸ばされる [S4] |

Android Studio の Compose UI Check は、UI を自動で点検して改善案を出すため、調査の補助になります [S6]。

### 手順2：ライブラリ追加

公式部品を使うと、区分の計算やペインの切り替えを自作せずに済みます。2026年12月時点の安定版は、Material 3 Adaptive が 1.3.0 [S8]、Material 3 が 1.5.0 [S9] です。

```kotlin
// app/build.gradle.kts
dependencies {
    // ウィンドウ情報（サイズクラスや折りたたみ姿勢）を取得するため
    implementation("androidx.compose.material3.adaptive:adaptive:1.3.0")
    // ペインの配置を自作せずに済むようにするため
    implementation("androidx.compose.material3.adaptive:adaptive-layout:1.3.0")
    // ペイン間の移動と「戻る」操作を扱うため
    implementation("androidx.compose.material3.adaptive:adaptive-navigation:1.3.0")
    // 下部ナビとレールを自動で切り替えるため
    implementation("androidx.compose.material3:material3-adaptive-navigation-suite:1.5.0")
    // Icons.Default.Home を使うため。Material 3 はこの部品を自動では追加しない
    implementation("androidx.compose.material:material-icons-core:1.7.8")
}
```

### 手順3：状態の保持

回転や開閉などの構成変更（configuration change）が起きると、既定では Activity（＝画面の土台）が作り直されます [S6]。普通の変数に置いた値は消えるため、保存される仕組みを使います。

| 保持方法 | 構成変更 | プロセス終了後の復元 | 向いているデータ |
|---|---|---|---|
| `remember` | 消える | 消える | 一時的な見た目の値 |
| `rememberSaveable` | 残る | 残る | 入力文字、選択中のID |
| `ViewModel` | 残る | 消える | 読み込んだデータ |
| `SavedStateHandle` | 残る | 残る | 画面復元に必要な小さな値 |

```kotlin
@Composable
fun MemoField(modifier: Modifier = Modifier) {
    // remember ではなく rememberSaveable を使う。
    // 端末の開閉で Activity が作り直されても入力を失わないため。
    var memo by rememberSaveable { mutableStateOf("") }

    OutlinedTextField(
        value = memo,
        onValueChange = { memo = it },
        label = { Text("メモ") },
        modifier = modifier
            .widthIn(max = 480.dp) // 大画面で横に伸びすぎるのを防ぐため [S4]
            .fillMaxWidth()        // 狭い画面では幅を使い切るため
            .testTag("memo")       // 表示文言が変わってもテストが壊れないようにするため
    )
}
```

Compose では Activity の再作成を止め、再コンポーズ（＝画面の描き直し）で対応する設定も選べます [S6]。その場合も、プロセス終了に備えた保存は必要です。

### 手順4：ナビゲーション切り替え

親指が届きやすい位置は画面の大きさで変わるため、大画面では下部ナビをレールに置き換えます [S4]。

```kotlin
@Composable
fun AppShell() {
    // 選択中のタブも開閉で失わないように保存する
    var selected by rememberSaveable { mutableStateOf("ホーム") }

    // ウィンドウに合わせて下部ナビかレールかを部品側が選ぶ。
    // 自分で if 分岐を書くと区分の追加に追従しにくいため。
    NavigationSuiteScaffold(
        navigationSuiteItems = {
            listOf("ホーム", "設定").forEach { name ->
                item(
                    selected = selected == name,
                    onClick = { selected = name },
                    // ラベルが別にあるので、アイコンの読み上げは重複させない
                    icon = { Icon(Icons.Default.Home, contentDescription = null) },
                    label = { Text(name) }
                )
            }
        }
    ) {
        Text(selected) // ここに各画面の中身を置く
    }
}
```

### 手順5：一覧と詳細の2ペイン化

メール一覧と本文のような関係は、広い画面では並べると行き来が減ります。`NavigableListDetailPaneScaffold` は、幅に応じた1ペインと2ペインの切り替えと、戻る操作を扱います [S4]。

```kotlin
// id はサーバーなどが発行し、並び順が変わっても同じメールを指す値
data class Mail(val id: String, val subject: String, val body: String)

@OptIn(ExperimentalMaterial3AdaptiveApi::class) // 一部が試験的APIの場合に備える
@Composable
fun MailScreen(mails: List<Mail>) {
    // どの項目を開いているかをペイン構成の変化後も保つ係
    val navigator = rememberListDetailPaneScaffoldNavigator<String>()
    val scope = rememberCoroutineScope() // navigateTo は中断関数のため

    NavigableListDetailPaneScaffold(
        navigator = navigator,
        listPane = {
            AnimatedPane { // 切り替わりを滑らかに見せるため
                LazyColumn {
                    items(mails, key = { it.id }) { mail ->
                        ListItem(
                            headlineContent = { Text(mail.subject) },
                            modifier = Modifier.clickable {
                                scope.launch {
                                    // 本文ではなく ID を渡す。保存する値を小さくするため。
                                    // 一覧の番号だと、新着が前に入ったときに別のメールへ変わってしまう
                                    navigator.navigateTo(ListDetailPaneScaffoldRole.Detail, mail.id)
                                }
                            }
                        )
                    }
                }
            }
        },
        detailPane = {
            AnimatedPane {
                val mailId = navigator.currentDestination?.contentKey
                val mail = mails.firstOrNull { it.id == mailId }
                // 2ペインでは未選択でも詳細側が見えるので、空表示を用意する。削除されたメールでも使う
                // key で囲み、別のメールを選んだら先頭から表示する。前のメールのスクロール位置を引き継がないため
                key(mailId) {
                    Text(
                        text = mail?.body ?: "項目を選んでください",
                        // 長い本文でも最後まで読めるようにする
                        modifier = Modifier.verticalScroll(rememberScrollState())
                    )
                }
            }
        }
    )
}
```

### 手順6：入力と折りたたみ対応

独自の判定が必要な場合は、`currentWindowAdaptiveInfoV2()` を使います。Large と Extra-large も既定で扱えるためです [S7]。判定は画面から分離した関数にすると、テストしやすくなります。

```kotlin
enum class PaneLayout { SINGLE, DUAL }

// 画面に依存しない純粋な関数にする。端末なしで境界値を試せるようにするため。
fun choosePaneLayout(sizeClass: WindowSizeClass): PaneLayout =
    if (sizeClass.isWidthAtLeastBreakpoint(WindowSizeClass.WIDTH_DP_EXPANDED_LOWER_BOUND)) {
        PaneLayout.DUAL
    } else {
        PaneLayout.SINGLE
    }

@Composable
fun AdaptiveRoute(
    // 引数にする理由は、テストから任意の値を渡せるようにするため
    sizeClass: WindowSizeClass = currentWindowAdaptiveInfoV2().windowSizeClass
) {
    when (choosePaneLayout(sizeClass)) {
        PaneLayout.SINGLE -> Text("1ペイン", Modifier.testTag("single"))
        PaneLayout.DUAL -> Text("2ペイン", Modifier.testTag("dual"))
    }
}
```

折りたたみ端末では、折り目やヒンジ（＝2つの面をつなぐ部分）の上に重要な内容を置かないようにします。姿勢の情報は同じ API の `windowPosture` から取得できます [S7]。

カメラを使う場合は、向きと比率の調整を引き受ける CameraX の `PreviewView` が第一候補です [S6]。

📖 このセクションで登場した用語

- Jetpack Compose：Kotlin のコードで画面を作る公式の仕組み
- Composable：画面の部品を作る関数
- プロセス終了：OS がメモリ確保のためにアプリを終了させること
- 中断関数：途中で待機して後から再開できる関数
- 純粋な関数：同じ入力には同じ結果を返し、外部を変えない関数

---

## 6. テスト戦略

💡 この章では、どのテストを何に使うかを説明します。

全部の組み合わせを実機で確認すると時間がかかりすぎるため、速いテストを多く、遅いテストを少なくします。公式も、多くの UI テストは複数端末で繰り返さず、一部を画面サイズ別に実行する方針を示しています [S10]。

検証の観点は大きく2つです。**見た目がサイズごとに正しいか**と、**構成変更で状態が保たれるか**です [S11]。

```mermaid
flowchart TD
    A["確かめたいこと"] --> B{"判定ロジックだけか"}
    B -->|はい| C["ローカル単体テスト"]
    B -->|いいえ| D{"見た目の崩れか"}
    D -->|はい| E["スクリーンショットテスト"]
    D -->|いいえ| F{"端末の姿勢や実機機能が必要か"}
    F -->|いいえ| G["Compose UIテスト"]
    F -->|はい| H["エミュレータや実機のテスト"]
```

各ノードの意味：

- 「判定ロジックだけか」（ひし形）：画面を描かずに確認できるかの判定
- 「ローカル単体テスト」：PC上の JVM だけで実行する
- 「スクリーンショットテスト」：基準画像と現在の画像を比べる [S13]
- 「Compose UIテスト」：部品の表示や操作結果を確認する
- 「エミュレータや実機のテスト」：開閉、姿勢、カメラなどを確認する

| ツール | 得意なこと | 端末 |
|---|---|---|
| JUnit | 境界値の確認 | 不要 |
| `DeviceConfigurationOverride` | 小さな端末で大きな画面を再現 [S10] | ローカル実行環境または端末 |
| `StateRestorationTester` | 状態の保存と復元 [S10] | 同上 |
| Robolectric | JVM 上の UI テスト [S10] | 不要 |
| Compose Preview Screenshot Testing | プレビューの画像比較 [S12] | 不要 |
| Roborazzi / Paparazzi | JVM 上の画像比較 [S15] | 不要 |
| Window Testing | 仮の折り目を注入 [S10] | 必要 |
| Espresso Device（アルファ版） | 姿勢や表示サイズの操作 [S10] | エミュレータ |
| Gradle Managed Devices | テスト用端末の定義と CI 実行 [S10] | 自動起動 |
| Firebase Test Lab | 手元にない端末で実行（無料枠のある有料サービス）[S10] | クラウド |

📖 このセクションで登場した用語

- 単体テスト：小さな単位を確認するテスト
- UIテスト：画面の表示と操作を確認するテスト
- JVM：Kotlin や Java のプログラムを動かす土台
- CI：変更のたびにビルドとテストを自動実行する仕組み

---

## 7. 自動テストの実装

💡 この章では、速いものから順に4段階の自動テストを作ります。

テスト用の依存関係を先に追加します。版をそろえるために Compose BOM（＝Compose 系の版をまとめて管理する一覧）を使う前提です。

```kotlin
// app/build.gradle.kts
dependencies {
    testImplementation("junit:junit:4.13.2") // ローカル単体テストのため
    implementation(platform(libs.androidx.compose.bom)) // debugImplementation にも効かせ、下の ui-test-manifest の版を決めるため
    androidTestImplementation(platform(libs.androidx.compose.bom)) // 版の食い違いを防ぐため
    androidTestImplementation("androidx.compose.ui:ui-test-junit4") // Compose の画面操作のため
    debugImplementation("androidx.compose.ui:ui-test-manifest") // テスト用の空の Activity が必要なため
    // 発展の「折り目を注入するテスト」のため。window の版を固定するので、adaptive 1.3.0 が使う 1.5.0 に合わせる
    androidTestImplementation("androidx.window:window-testing:1.5.0")
}
```

### ステップ1：境界値の単体テスト

不具合は区分の境目で起きやすいため、境目の直前と直後を確認します。

```kotlin
// src/test/kotlin/PaneLayoutTest.kt
class PaneLayoutTest {
    // ウィンドウ寸法から公式の区分を計算する。WindowSizeClass(839, 900) は下限値の直接指定になるため使わない
    private fun sizeOf(widthDp: Float, heightDp: Float) =
        WindowSizeClass.BREAKPOINTS_V2.computeWindowSizeClass(widthDp = widthDp, heightDp = heightDp)

    @Test
    fun width600_isSinglePane() {
        // Medium 区分の下限（600dp）は1ペインのままであること
        assertEquals(PaneLayout.SINGLE, choosePaneLayout(sizeOf(600f, 900f)))
    }

    @Test
    fun width839_isSinglePane() {
        // 境目の1dp手前（839dp は Medium の 600dp 区分に丸められる）。「以上」と「超える」の書き間違いを検出するため
        assertEquals(PaneLayout.SINGLE, choosePaneLayout(sizeOf(839f, 900f)))
    }

    @Test
    fun width840_isDualPane() {
        // ちょうど境目の値（840dp は Expanded の 840dp 区分になる）は2ペインになる仕様
        assertEquals(PaneLayout.DUAL, choosePaneLayout(sizeOf(840f, 900f)))
    }
}
```

| 入力幅 | 判定の流れ | 結果 |
|---|---|---|
| 600dp | Medium（600dp 区分）であり 840dp 以上ではない | SINGLE |
| 839dp | Medium（600dp 区分）であり 840dp 以上ではない | SINGLE |
| 840dp | Expanded（840dp 区分）であり 840dp 以上である | DUAL |

### ステップ2：サイズを変える UI テスト

`ForcedSize` は、テスト対象に指定の表示領域を与えます [S10]。ただし、アプリがウィンドウ全体の情報を直接読む作りでは、期待どおりにならない場合があります。そのため、このガイドではサイズクラスを引数で渡します。Now in Android のテストも、サイズの強制とウィンドウ情報の指定を組み合わせています [S16]。

```kotlin
class AdaptiveRouteTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun tabletSize_showsDualPane() {
        rule.setContent {
            // 手元の端末が小さくても、タブレット相当の領域で描くため
            DeviceConfigurationOverride(
                DeviceConfigurationOverride.ForcedSize(DpSize(1280.dp, 800.dp))
            ) {
                // 実行端末のウィンドウに左右されないように、ウィンドウ寸法から区分を計算して明示的に渡す
                AdaptiveRoute(
                    sizeClass = WindowSizeClass.BREAKPOINTS_V2.computeWindowSizeClass(
                        widthDp = 1280f,
                        heightDp = 800f
                    )
                )
            }
        }
        rule.onNodeWithTag("dual").assertIsDisplayed()   // 期待する構成が出ること
        rule.onNodeWithTag("single").assertDoesNotExist() // 両方出る不具合を防ぐこと
    }
}
```

### ステップ3：状態復元テスト

`StateRestorationTester` は、Activity を作り直さずに保存と復元を再現するため、速く安定して実行できます [S10]。

```kotlin
class MemoRestorationTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun memo_survivesStateRestoration() {
        val tester = StateRestorationTester(rule)
        // 通常の rule.setContent ではなく tester を使う。復元を再現できるようにするため
        tester.setContent { MemoField() }

        rule.onNodeWithTag("memo").performTextInput("開閉テスト")
        tester.emulateSavedInstanceStateRestore() // 保存と復元を発生させる

        // rememberSaveable を remember に変えると失敗する。回帰を検出できる
        rule.onNodeWithTag("memo").assertTextContains("開閉テスト")
    }
}
```

このテストは保存処理の確認です。回転や開閉そのものの確認は、第8章の手動テストも行ってください。

### ステップ4：スクリーンショットテスト

見た目の崩れは文字の有無の確認では見つけにくいため、画像で比べます。

> **重要な変更**：以前の単独プラグイン `com.android.compose.screenshot` は保守終了です。公式は AGP 9.5 系以降の test suites への移行を推奨しています [S12]。2026年12月時点の手順は試験的フラグが必要で、Android Studio Rabbit 1 Canary 4 以降、AGP 9.5.0-alpha03 以降、JDK 17 以降などが条件です [S13]。安定版だけで運用したい場合は Roborazzi や Paparazzi も候補です [S15]。

```properties
# gradle.properties（試験的機能を明示的に有効にする必要がある）
android.experimental.enableScreenshotTest=true
android.experimental.testSuiteSupport=true
```

```kotlin
// app/build.gradle.kts
android {
    testOptions {
        screenshotTests.create("screenshotTest") { // この名前がソースフォルダ名になる
            engineVersion = "0.0.1-alpha16"        // 版を固定して画像の差を減らすため
            targetVariants.add("debug")            // 対象を絞って実行時間を抑えるため
            dependencies {
                implementation(libs.androidx.compose.ui.tooling) // プレビューを描くため
                implementation("com.android.tools.screenshot:screenshot-validation-api:0.0.1-alpha16")
            }
        }
    }
}
```

```kotlin
// src/screenshotTest/kotlin/ 配下に置く
@PreviewTest // 画像比較の対象にする目印
// 公式の推奨サイズを名前付きで指定し、どの端末で崩れたか分かるようにする
@Preview(name = "phone", device = "spec:width=411dp,height=891dp")
@Preview(name = "fold_1_1", device = "spec:width=802dp,height=802dp")
@Preview(name = "fold_4_3", device = "spec:width=1024dp,height=768dp")
@Preview(name = "tablet", device = "spec:width=1280dp,height=800dp")
@Composable
fun MemoFieldScreenshot() {
    MemoField()
}
```

```bash
# 基準画像を作る。初回と、意図して見た目を変えたときだけ実行する
./gradlew updateDebugScreenshotTestDefaultTestSuite

# 基準画像と比較する。CI ではこちらを実行する
./gradlew testDebugScreenshotTestDefaultTestSuite
```

基準画像の更新は、差分を人が確認してから行います。確認せずに更新すると、不具合が正解として登録されるためです。

### 発展：折り目を注入するテスト

実機がなくても、Window Testing ライブラリで半開きのヒンジを作れます [S10]。操作部品が存在することだけを確かめると、折り目に反応しない画面でも合格します。そのため、折り目の有無で変わる位置を比べます。

次の例の `MediaPlayerScreen` は、縦の折り目で半開きになると、操作部品を折り目の右側へ移す仕様とします。

```kotlin
class FoldingTest {
    // 表示を作る前に差し替えの準備が必要なので、順番を指定する
    @get:Rule(order = 1) val composeRule = createAndroidComposeRule<ComponentActivity>()
    @get:Rule(order = 2) val windowRule = WindowLayoutInfoPublisherRule()

    @Test
    fun halfOpenedHinge_movesControlsToRightOfHinge() {
        composeRule.setContent { MediaPlayerScreen() } // 検証したい自作画面
        fun controlsLeft() =
            composeRule.onNodeWithTag("MEDIA_CONTROLS").fetchSemanticsNode().boundsInWindow.left

        val hinge = FoldingFeature(
            activity = composeRule.activity,
            state = HALF_OPENED,     // 半開きの状態を再現する
            orientation = VERTICAL,  // 縦の折り目（本のような開き方）
            size = 2
        )

        // 折り目がない状態では右側に寄っていないこと。最初から右側にあると、折り目への反応を確認できないため
        windowRule.overrideWindowLayoutInfo(TestWindowLayoutInfo(emptyList()))
        composeRule.waitForIdle() // 反映前に確認して不安定になるのを防ぐため
        assertTrue(controlsLeft() < hinge.bounds.right)

        // 折り目を注入すると、折り目に重ならない右側へ移ること
        windowRule.overrideWindowLayoutInfo(TestWindowLayoutInfo(listOf(hinge)))
        composeRule.waitForIdle()
        assertTrue(controlsLeft() >= hinge.bounds.right)
    }
}
```

📖 このセクションで登場した用語

- 境界値テスト：判定が変わる境目を確認するテスト
- 回帰：以前は動いた機能が壊れること
- 基準画像（reference / golden）：正しい見た目として保存した画像
- AGP：Android Gradle Plugin。Android アプリをビルドする仕組み

---

## 8. 手動テストとテストケース

💡 この章では、QA 担当者がそのまま使える確認手順を説明します。

手動テストが必要な理由は、実際の開閉、カメラ、キーボード、タッチペンの操作感は自動テストだけでは確認しきれないからです。

### テスト環境

| 環境 | 用途 |
|---|---|
| 1:1 折りたたみエミュレータ | 正方形に近い画面 [S2] |
| 4:3 折りたたみエミュレータ | 横長の内側画面 [S2] |
| タブレット、デスクトップエミュレータ | 大画面とウィンドウ操作。デスクトップ（プレビュー版）は Canary が必要 [S2] |
| サイズ変更可能エミュレータ | 構成の切り替え [S2] |
| Android Device Streaming | 遠隔の実機 [S1] |

```mermaid
flowchart TD
    A["画面を開き文字入力やスクロールをする"] --> B["回転する"]
    B --> C["折りたたむ、または開く"]
    C --> D["分割画面で幅を変える"]
    D --> E{"状態と表示が正しいか"}
    E -->|はい| F["次の画面へ"]
    E -->|いいえ| G["構成とサイズを記録して起票"]
```

各ノードの意味：

- 「画面を開き〜」：失われては困る状態を作る
- 「回転」「開閉」「分割画面」：構成変更を続けて発生させる [S3]
- 「状態と表示が正しいか」（ひし形）：合否の判定
- 「起票」：再現手順を不具合管理に残す

### テストケース例

| ID | 対応する公式テストID | 手順 | 期待結果 |
|---|---|---|---|
| TC-01 | `T-Config_Orientation` | 縦、横、分割、開いた状態で表示 | 黒帯や互換モードがなく内容が収まる |
| TC-02 | `T-Config_State` | 入力・スクロール・再生中に回転と開閉 | 文字、位置、再生箇所が保たれる |
| TC-03 | `T-Config_Combinations` | サイズ変更、回転、開閉を連続実行 | 落ちず、状態が保たれる |
| TC-04 | `T-Multi-Window_Focus` | 動画再生中に別アプリを操作 | 再生が続く |
| TC-05 | `T-Multi-Window_Resources` | カメラ使用中に別アプリへ移り、戻る | 手放して、再取得する |
| TC-06 | `T-Camera_Preview` | 各向き・開閉・分割でカメラ起動 | 歪みや向きの誤りがない |
| TC-07 | `T-Keyboard_Input` | 外部キーボードを接続して入力し、外す | アプリが再起動せず入力できる |
| TC-08 | `T-Mouse_Trackpad_Basic` | クリック、選択、スクロール | すべて操作できる |
| TC-09 | `T-Layout_Flow` | 各サイズで画面を確認 | ナビ、列数、ペインが適切 |
| TC-10 | `T-Keyboard_Navigation` | Tab と矢印キーで主要操作 | フォーカスが見えて完了できる |

TC-01〜08 は Tier 3 [S3]、TC-09〜10 は Tier 2 [S4] に対応します。

### 不具合票に書く項目

| 項目 | 記入例 |
|---|---|
| 端末と OS | 1:1 折りたたみエミュレータ、API 37 |
| ウィンドウサイズ | 401×802dp |
| 変化の順番 | 開く、入力、分割、回転 |
| 期待結果と実際 | 入力が残るはずが空になった |
| 再現率 | 5回中5回 |

📖 このセクションで登場した用語

- エミュレータ：PC上で端末を再現するソフト
- 起票：不具合を管理ツールに登録すること
- 再現率：同じ手順で不具合が起きた割合

---

## 9. よくある不具合と対策

💡 この章では、症状から原因を絞り込みます。

| 症状 | 考えられる原因 | 対策 |
|---|---|---|
| 開くと入力が消える | `remember` だけで保持 | `rememberSaveable` や `SavedStateHandle` |
| 横向きで保存ボタンが押せない | スクロールできない画面 | `verticalScroll` を追加 [S6] |
| ボタンが横に伸びる | `fillMaxWidth` だけ指定 | `widthIn` で最大幅を指定 [S6] |
| カメラが歪む | 画面全体のサイズや固定の向きを前提 | CameraX、ウィンドウの測定値 [S6] |
| 分割画面で2ペインが窮屈 | 端末種別で分岐 | ウィンドウサイズクラスで分岐 [S5] |
| 黒帯が出る | 縦横比や向きの制限 | 制限を外してレイアウトを修正 [S3] |

📖 このセクションで登場した用語

- レターボックス：画面の余りが黒い帯になる表示
- 互換モード：古いアプリを無理に合わせて表示する方式

---

## 10. 完了チェックリスト

💡 この章では、リリース前の確認項目をまとめます。

- [ ] 向き、縦横比、サイズ変更の制限に依存していない
- [ ] 回転、開閉、分割の後も状態が保たれる
- [ ] Compact から Extra-large まで表示が崩れない
- [ ] 1:1 と 4:3 の折りたたみ構成で確認した
- [ ] 外部キーボード、マウス、タッチペンで基本操作ができる
- [ ] 境界値、状態復元、画像比較のテストが CI で動く
- [ ] 折りたたみ端末のスクリーンショット3枚を Play Console に準備した [S1]
- [ ] API レベル37対応の計画がある

### 学習の進め方（提案）

| 週 | 目標 |
|---|---|
| 1 | 第1〜4章を読み、現状調査をする |
| 2 | 状態の保持と復元テスト |
| 3 | ナビゲーションと2ペイン化 |
| 4 | 画像比較テストと手動テスト |

週の割り振りは目安です。アプリの規模に合わせて調整してください。

AI エージェントを使う場合は、公式の Jetpack Compose アダプティブ スキルも利用できます [S17]。生成された変更は、この章の項目で人が確認してください。

---

## 11. 参考ソース一覧

著者名があるものは併記しています。

| 番号 | タイトル・著者 | URL |
|---|---|---|
| S1 | Google Play の新しいアダプティブ品質基準（Mekka Okereke, Google Play） | <https://developer.android.com/blog/posts/google-play-adaptive-quality-standards?hl=ja> |
| S2 | アダプティブ アプリの品質に関するガイドライン | <https://developer.android.com/docs/quality-guidelines/adaptive-app-quality?hl=ja> |
| S3 | Tier 3 Adaptive ready | <https://developer.android.com/docs/quality-guidelines/adaptive-app-quality/tier-3> |
| S4 | Tier 2 Adaptive optimized | <https://developer.android.com/docs/quality-guidelines/adaptive-app-quality/tier-2> |
| S5 | Use window size classes | <https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes> |
| S6 | Prepare your app for the resizability and orientation changes in Android 17（Miguel Montemayor, Google） | <https://android-developers.googleblog.com/2026/02/prepare-your-app-for-resizability-and.html?hl=en> |
| S7 | Make your app fold aware / currentWindowAdaptiveInfoV2 | <https://developer.android.com/develop/adaptive-apps/guides/foldables/make-your-app-fold-aware> |
| S8 | Compose Material 3 Adaptive リリースノート | <https://developer.android.com/jetpack/androidx/releases/compose-material3-adaptive> |
| S9 | Compose Material 3 リリースノート | <https://developer.android.com/jetpack/androidx/releases/compose-material3> |
| S10 | Libraries and tools to test different screen sizes | <https://developer.android.com/training/testing/different-screens/tools> |
| S11 | Test different screen and window sizes | <https://developer.android.com/training/testing/different-screens?hl=en> |
| S12 | Compose Preview Screenshot Testing | <https://developer.android.com/studio/preview/compose-screenshot-testing> |
| S13 | Screenshot testing with test suites | <https://developer.android.com/studio/preview/compose-screenshot-testing-with-testsuites> |
| S14 | ゲームの大画面と折りたたみ式デバイス向け品質基準（Aurash Mahbod, Google） | <https://developer.android.com/blog/posts/elevating-game-quality-foldables-large-screens-google-play?hl=ja> |
| S15 | Android screenshot testing playground（Sergio Sastre、コミュニティ開発者） | <https://github.com/sergio-sastre/Android-screenshot-testing-playground> |
| S16 | Now in Android の画面サイズ別スクリーンショットテスト | <https://github.com/android/nowinandroid/blob/main/app/src/testDemo/kotlin/com/google/samples/apps/nowinandroid/ui/NiaAppScreenSizesScreenshotTests.kt> |
| S17 | Jetpack Compose adaptive skill | <https://github.com/android/skills/blob/main/jetpack-compose/adaptive/SKILL.md> |
