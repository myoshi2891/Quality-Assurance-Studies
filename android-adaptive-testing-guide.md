# Android アダプティブ対応とテスト 実践ガイド（中級〜上級者向け）

> 情報の基準日: **2026年12月27日**
> 対象: Jetpack Compose を使う Android 開発者、QA エンジニア
> 本文の `[S1]` などは、末尾の「参考ソース」の番号です。
> コード例は公式 API をもとにした**説明用の抜粋**です。ビルドや実行の確認はしていないため、利用するライブラリのバージョンに合わせて検証してください。

## 目次

1. 全体像と期限
2. 品質ティアと合格基準
3. プラットフォームの変更点（Android 16・17・18）
4. ウィンドウサイズクラスによる設計
5. レイアウトとナビゲーションの実装
6. 状態の保持
7. 折りたたみ姿勢への対応
8. 入力デバイス・カメラ・マルチウィンドウ
9. テスト戦略の設計
10. 自動テストの実装
11. 手動テストと端末上の検証
12. CI とリリース判定
13. 不具合の切り分けとチェックリスト
14. 参考ソース

---

## 第1章 全体像と期限

💡 この章では、何を、いつまでに行う必要があるかを整理します。

**アダプティブ対応**（画面そのものではなく、アプリに割り当てられた表示領域に合わせて UI を組み替えること）は、例えると「部屋の広さに合わせて配置を変えられる組み立て家具」です。同じ部品を使い、広い部屋では横に並べ、狭い部屋では重ねます。

### 1.1 Google Play の新要件 [S1]

| 時期 | 内容 |
|---|---|
| 2026年11月 | 折りたたみ端末用スクリーンショットの公開が可能に。Tier 2・Tier 1 を満たすアプリはバッジを申請可能 |
| 2027年4月 | 新規公開と更新に **Tier 3** を適用。折りたたみ端末用スクリーンショット3枚が、スマートフォン用2枚に加えて必須 |
| 2027年8月 | 新規公開と更新は **API レベル 37**（Android 17）をターゲットにすることが必須 |

- 2027年4月以降、基準を満たさないアプリは公開や更新ができなくなり、ストア上の表示が制限される可能性があります [S1]。
- 更新していない既存アプリは、引き続きダウンロードできます [S1]。
- ゲームには専用の大画面向け品質要件があります [S1]。
- 要件は将来、Tier 2 と Tier 1 へ段階的に拡大される予定です [S1]。

### 1.2 スクリーンショットの要件 [S1]

| 端末の種類 | 用意する画像 |
|---|---|
| 内側画面が 1:1 の折りたたみ端末 | 1:1 の内側画面を1枚以上 |
| 内側画面が 4:3 の折りたたみ端末 | 4:3 の内側画面を1枚以上、10:16 縦向きの外側画面を1枚以上。16:10 横向きは任意 |
| 標準スマートフォン | 9:16 縦向きに加え、16:9 横向きも掲載可能 |

### 1.3 対応の進め方

手戻りを減らすには、実装より先に現状を把握する必要があります。次の図は、調査からリリースまでの順序を表します。上から下へ読んでください。

```mermaid
flowchart TD
    A[現状の棚卸し] --> B[API 37 相当の挙動で起動確認]
    B --> C[Tier 3 の不具合を修正]
    C --> D[自動テストを追加]
    D --> E[Tier 2 のレイアウト最適化]
    E --> F[Tier 1 の差別化]
    F --> G[スクリーンショット登録とリリース]
```

各ノードの意味:

- 「現状の棚卸し」: 向きの固定、端末種別の判定、画面サイズ取得の古いコードを洗い出します。
- 「API 37 相当の挙動で起動確認」: 制限が無視された状態で壊れる画面を特定します。
- 「Tier 3 の不具合を修正」: Play の必須基準を先に満たします。
- 「自動テストを追加」: 修正した内容が再び壊れないようにします。
- 「Tier 2」「Tier 1」: 体験の質を順に高めます。

棚卸しに使える検索コマンドは次のとおりです。

```bash
# 向きやサイズの制限は、大画面の Android 17 で無視されるため洗い出す
grep -rnE "screenOrientation|setRequestedOrientation|resizeableActivity|AspectRatio" app/src/main

# 端末全体の寸法や向きに依存する分岐は、分割画面で誤判定するため洗い出す
grep -rnE "getRealMetrics|getDefaultDisplay|isTablet|\.orientation" app/src/main
```

📖 このセクションで登場した用語

- アダプティブ対応: 表示領域に合わせて UI の構成を変えること
- API レベル: Android OS の機能の世代を示す番号
- ターゲット API: アプリが「この世代の挙動に対応済み」と宣言する値

---

## 第2章 品質ティアと合格基準

💡 この章では、合否を判定する基準を確認します。テスト設計の土台になります。

### 2.1 3つのティア [S2]

| ティア | 名称 | 目標 | Play 上の意味 |
|---|---|---|---|
| Tier 3 | アダプティブ対応 | 全画面で表示し、主要な操作を完了できる | 必須の品質基準 |
| Tier 2 | アダプティブ最適化 | すべての画面サイズと状態でレイアウトを最適化 | バッジや露出強化の対象 |
| Tier 1 | アダプティブ差別化 | 端末の形状や用途を活かした体験 | 同上 |

すべてのティアに共通する前提として、[アプリの中核品質](https://developer.android.com/docs/quality-guidelines/core-app-quality?hl=ja)も満たす必要があります [S3]。

### 2.2 Tier 3 の項目とテスト ID [S3]

| 分類 | テスト ID | 合格条件の要約 |
|---|---|---|
| 構成変更 | T-Config_Orientation | レターボックス（左右や上下の黒帯）や互換モードが発生しない |
| 構成変更 | T-Config_State | スクロール位置、入力中の文字、再生位置が保たれる |
| 構成変更 | T-Config_Combinations | 回転、折りたたみ、リサイズを組み合わせても動作する |
| 複数ウィンドウ | T-Multi-Window_Functionality | 分割画面でもすべての機能が使える |
| 複数ウィンドウ | T-Multi-Window_Focus | フォーカスがなくても表示の更新が続く |
| 複数ウィンドウ | T-Multi-Window_Resources | カメラやマイクの喪失と再取得を処理する |
| カメラ・画面投影 | T-Camera_Preview、T-Media_Projection | 向きと縦横比が正しい |
| 入力 | T-Keyboard_Input、T-Mouse_Trackpad_Basic | 外部キーボード、マウス、トラックパッドの基本操作 |
| 入力 | T-Stylus_Basic、T-Stylus_Text_Input | タッチペンの操作と手書き入力 |

### 2.3 Tier 2 の主な項目 [S4]

| 分類 | 合格条件の要約 |
|---|---|
| レイアウト | ウィンドウサイズクラスに基づいて、列数やペイン数を変える |
| 二次的な UI | ボトムシート、ボタン、テキスト欄を大画面で引き伸ばさない |
| タップ領域 | 48dp 以上 |
| フォーカス | 独自描画の操作部品にもフォーカス表示がある |
| キーボード | Tab と矢印での移動、編集ショートカット、Space で再生、Enter で送信、Esc で閉じる |
| ポインタ | 右クリックメニュー、Ctrl とホイールやピンチでのズーム、ホバー表示 |

📖 このセクションで登場した用語

- レターボックス: 表示領域が余り、黒帯が出る状態
- 互換モード: 古い設計のアプリを、画面の一部で擬似的に動かす仕組み
- ペイン: 画面内の区画

---

## 第3章 プラットフォームの変更点

💡 この章では、OS の挙動がどう変わったかを説明します。アプリを直さなくても動きが変わるため、先に理解してください。

### 3.1 向き・サイズ・縦横比の制限が無視される [S5]

Android 16 では一時的なオプトアウト（適用を見送る設定）がありましたが、**API 37 をターゲットにするとオプトアウトできません**。

| 無視されるもの | 対象の値 |
|---|---|
| `screenOrientation` と `setRequestedOrientation()` | portrait 系と landscape 系の指定 |
| `resizeableActivity` | すべて |
| `minAspectRatio`、`maxAspectRatio` | すべて |

次の図は、制限が適用されるかどうかの判定です。ひし形が条件分岐です。

```mermaid
flowchart TD
    A[API 37 以上をターゲット] --> B{最小幅が 600dp 以上}
    B -->|いいえ| C[従来どおり指定が有効]
    B -->|はい| D{ゲームに分類されている}
    D -->|はい| C
    D -->|いいえ| E[向きとサイズの指定は無視される]
```

各ノードの意味:

- 「最小幅が 600dp 以上」: `sw600dp`（画面の短い辺が 600dp 以上）かどうかです。
- 「ゲームに分類されている」: `android:appCategory` の指定で判定されます。
- なお、利用者はシステムの縦横比設定で、表示の挙動を選び直せます [S5]。

### 3.2 一部の構成変更で Activity が再起動されない [S5]

**構成変更**（画面サイズや入力機器など、実行環境の変化）のうち、次の項目は Android 17 以降、Activity を再起動せず `onConfigurationChanged` で通知されます。

`keyboard`、`keyboardHidden`、`navigation`、`touchscreen`、`colorMode`、`uiMode`（デスク接続の切り替えのみの場合）

再起動してリソースを読み直す前提のコードは、`android:recreateOnConfigChanges` で明示的に指定する必要があります。ただし、デスク接続の切り替え（`uiMode`）を同属性で再起動対象にオプトインできるかについては、Android 17 のリリースノートと `android:recreateOnConfigChanges` の属性リファレンスで記述が食い違っています。公式資料どうしの記述が一致するまでは確定した仕様とみなさず、`uiMode` を追加する前に対象 SDK で実際に受け付けられる値を確認してください。なお、画面サイズや向きの変更はこの一覧に含まれないため、状態保持の対策は引き続き必要です。

### 3.3 Android 18 Beta 1（2026年12月公開）[S6]

正式版ではなく、今後変わる可能性があります。アダプティブ対応に関係する点は次の2つです。

| 変更 | テストで確認すること |
|---|---|
| デスクトップ表示中に端末を回転すると、フリーフォームのウィンドウが再配置され、左右分割は維持される | リサイズへの追従と状態の復元 |
| 端末メーカーが既定フォントを差し替えられる | 高さや行数を固定した UI で文字が欠けないか |

📖 このセクションで登場した用語

- オプトアウト: 新しい挙動の適用を、開発者が見送ること
- dp: 画面の密度に左右されにくい長さの単位
- フリーフォーム: 自由な大きさと位置のウィンドウ

---

## 第4章 ウィンドウサイズクラスによる設計

💡 この章では、レイアウトを切り替える判断基準を説明します。

**ウィンドウサイズクラス**（ウィンドウの幅や高さを数段階に分類したもの）は、例えると服の S・M・L です。1cm 単位で作り分ける代わりに、区分ごとに型紙を用意します。

### 4.1 区分 [S7]

| 幅の区分 | 範囲 | ペイン数の目安 |
|---|---|---|
| Compact | 600dp 未満 | 1 |
| Medium | 600dp 以上 840dp 未満 | 1（内容によって2） |
| Expanded | 840dp 以上 1200dp 未満 | 2 |
| Large | 1200dp 以上 1600dp 未満 | 2〜3 |
| Extra-large | 1600dp 以上 | 2〜3 |

高さは、480dp 未満が Compact、480dp 以上 900dp 未満が Medium、900dp 以上が Expanded です [S7]。ペイン数は設計上の目安で、内容に合わせて判断してください。

### 4.2 公式の検証サイズを区分に当てはめる

公式が挙げる検証端末 [S2] を上の表に当てはめると、設計の盲点が見えます。

| 検証端末 | サイズ（dp） | 幅の区分 | 高さの区分 |
|---|---|---|---|
| 1:1 折りたたみ | 802 × 802 | **Medium** | Medium |
| 4:3 折りたたみ | 1024 × 768 | Expanded | Medium |
| 8インチタブレット | 1024 × 640 | Expanded | Medium |
| 10.5インチタブレット | 1280 × 800 | Large | Medium |
| 13インチ Chromebook | 1600 × 900 | Extra-large | Expanded |

> ⚠️ **重要**: 1:1 の内側画面は幅が Medium です。「Expanded のときだけ2ペイン」という実装では、開いた状態でも1ペインになります。それが意図どおりかを、設計の段階で決めてください。

Googlebook（160ppi）も検証対象です [S2]。

### 4.3 実装

判定を1か所に集めるのは、画面ごとに異なる閾値が散らばるのを防ぐためです。`currentWindowAdaptiveInfoV2()` は Large と Extra-large に対応し、旧 `currentWindowAdaptiveInfo()` は Material 3 Adaptive 1.3 系で非推奨になりました [S8]。2026年12月時点の安定版は 1.3.0 です [S8]。

```kotlin
// 画面の型を列挙する。真偽値を複数持つと矛盾した組み合わせが生まれるため
enum class ScreenLayout { SinglePane, TwoPane, ShortWindow }

// Composable から切り離した純粋な関数にする。端末なしで境界値を高速に検証できる
fun layoutFor(size: WindowSizeClass): ScreenLayout = when {
    // 高さを先に調べる。横向きスマートフォンは幅が広くても縦の余裕がないため
    !size.isHeightAtLeastBreakpoint(WindowSizeClass.HEIGHT_DP_MEDIUM_LOWER_BOUND) ->
        ScreenLayout.ShortWindow
    // 「以上」で判定する。Large などの上位区分も2ペイン側に含めるため
    size.isWidthAtLeastBreakpoint(WindowSizeClass.WIDTH_DP_EXPANDED_LOWER_BOUND) ->
        ScreenLayout.TwoPane
    else -> ScreenLayout.SinglePane
}

@Composable
fun MailRoute(
    // 引数にして差し替え可能にする。テストで任意の区分を渡せる
    windowSizeClass: WindowSizeClass = currentWindowAdaptiveInfoV2().windowSizeClass,
) {
    MailScreen(layout = layoutFor(windowSizeClass))
}
```

📖 このセクションで登場した用語

- ウィンドウサイズクラス: ウィンドウの大きさの区分
- 閾値（いきち）: 判定が切り替わる境目の値
- 純粋な関数: 同じ入力に対して同じ出力を返し、外部の状態を変えない関数

---

## 第5章 レイアウトとナビゲーションの実装

💡 この章では、区分に応じて画面構成を組み替える方法を説明します。

### 5.1 手段の選び方

| 目的 | 使うもの |
|---|---|
| ナビゲーションをバーからレールへ切り替える | `NavigationSuiteScaffold` |
| 一覧と詳細 | `NavigableListDetailPaneScaffold`、または Navigation 3 の `ListDetailSceneStrategy` |
| 主コンテンツと補助情報 | `SupportingPaneScaffold`、または `SupportingPaneSceneStrategy` |
| 列数が自然に増える一覧 | `LazyVerticalGrid` と `GridCells.Adaptive` |
| より細かい2次元配置や折り返し | Compose の `Grid`、`FlexBox` [S9]（採用前に API の安定度を確認） |

Navigation 3 を使っている、または移行する場合は、**Scene**（複数の画面をどう並べて見せるかを決める単位）を使う構成が選べます。`adaptive-navigation3` は 1.3 系で提供されています [S8]。

### 5.2 一覧と詳細の例

自作の `if` 分岐ではなく公式の足場を使うのは、戻る操作、予測型バック、状態保存を自分で実装する量を減らせるためです [S8]。

```kotlin
@OptIn(ExperimentalMaterial3AdaptiveApi::class)
@Composable
fun MailListDetail(mails: List<Mail>) {
    // 型引数は保存できる String にする。大きなオブジェクトは再生成時の保存に向かないため
    val navigator = rememberListDetailPaneScaffoldNavigator<String>()
    // navigateTo は suspend 関数なので、コルーチンから呼ぶ必要がある
    val scope = rememberCoroutineScope()

    NavigableListDetailPaneScaffold(
        navigator = navigator,
        listPane = {
            AnimatedPane {
                MailList(mails) { id ->
                    scope.launch {
                        // ID だけを渡す。詳細の中身はデータ層から取り直せる
                        navigator.navigateTo(ListDetailPaneScaffoldRole.Detail, id)
                    }
                }
            }
        },
        detailPane = {
            AnimatedPane {
                // 未選択の表示を用意する。2ペインでは起動直後に詳細側が見えるため
                navigator.currentDestination?.contentKey
                    ?.let { MailDetail(it) }
                    ?: EmptyDetail()
            }
        },
    )
}
```

### 5.3 引き伸ばしを防ぐ

大画面でフォームが横いっぱいになると読みにくく、Tier 2 の基準にも反します [S4]。

```kotlin
Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    Column(
        Modifier
            // 先に上限幅を決める。順序を逆にすると fillMaxWidth が優先されてしまう
            .widthIn(max = 600.dp)
            // 上限の範囲内では幅を使い切り、小さい画面の見た目を保つ
            .fillMaxWidth()
            // 高さが足りないウィンドウでも、下のボタンに到達できるようにする
            .verticalScroll(rememberScrollState())
    ) { FormContent() }
}
```

📖 このセクションで登場した用語

- ナビゲーションレール: 画面の横に置く縦型のナビゲーション
- 予測型バック: 戻る操作の途中で、戻り先を先に見せる仕組み
- コルーチン: 処理を中断して後で再開できる、Kotlin の非同期の仕組み

---

## 第6章 状態の保持

💡 この章では、回転やリサイズでも利用者の作業が消えないようにする方法を説明します。

状態の置き場所は、例えると「手元のメモ、机の引き出し、金庫」です。消えては困る度合いで使い分けます。

次の図は、置き場所を選ぶ順序です。

```mermaid
flowchart TD
    A[状態がある] --> B{アプリを閉じても残す必要がある}
    B -->|はい| C[Room や DataStore などに永続化]
    B -->|いいえ| D{業務データや通信の結果}
    D -->|はい| E[ViewModel で保持]
    D -->|いいえ| F[rememberSaveable で保持]
    E --> G[復元に必要な ID は SavedStateHandle]
```

各ノードの意味:

- 「永続化」: 下書きなど、端末の再起動後も必要なデータです。
- 「ViewModel」: Activity の再生成をまたいで残りますが、**プロセス終了**（OS がメモリ確保のためにアプリを停止すること）では消えます。
- 「rememberSaveable」: 入力中の文字や選択中のタブなど、小さな UI の状態に使います。
- 「SavedStateHandle」: プロセス終了後の復元に必要な最小限の値を置きます。

```kotlin
class SearchViewModel(private val handle: SavedStateHandle) : ViewModel() {
    // 検索語はプロセス終了後も戻したいので SavedStateHandle に置く
    val query: StateFlow<String> = handle.getStateFlow("query", "")

    fun onQueryChange(value: String) {
        // 書き込み先を一本化する。別の変数にも持つと値がずれるため
        handle["query"] = value
    }
}

@Composable
fun NoteEditor() {
    // remember だけでは再生成で消えるため、rememberSaveable を使う
    var text by rememberSaveable { mutableStateOf("") }
    TextField(value = text, onValueChange = { text = it })
}
```

レイアウトを切り替えるときは、次の点にも注意してください。

| 落とし穴 | 対策 |
|---|---|
| 1ペインと2ペインで別の Composable を呼び、内部状態が消える | 状態を分岐より上へ移す（状態ホイスティング）か、`movableContentOf` を使う |
| スクロール状態を分岐の中で作る | `rememberLazyListState()` を分岐の外で作る |
| 動画プレーヤーを Composable 内で生成する | 画面より寿命の長い層で保持する |

📖 このセクションで登場した用語

- ViewModel: 画面の状態を、再生成をまたいで保持する部品
- 状態ホイスティング: 状態を呼び出し元へ移し、部品には値と通知だけを渡す設計
- プロセス終了: OS がアプリの実行自体を止めること

---

## 第7章 折りたたみ姿勢への対応

💡 この章では、半分開いた状態を活かす Tier 1 の実装を説明します。

| 姿勢 | 条件 | UI の例 |
|---|---|---|
| テーブルトップ | 半開き、かつ折り目が水平 | 上に映像、下に操作部 |
| ブック | 半開き、かつ折り目が垂直 | 左右に見開き |
| 平ら | 完全に開いている | 通常の大画面レイアウト |

```kotlin
@Composable
fun PlayerRoute() {
    // ウィンドウ情報と一緒に姿勢も取得する。端末の機種名で判定しないため
    val info = currentWindowAdaptiveInfoV2()

    if (info.windowPosture.isTabletop) {
        // 折り目をまたぐと映像や操作部が歪むため、上下に分ける
        TabletopPlayer()
    } else {
        // 非対応端末もここに入る。通常の画面を必ず用意しておく
        StandardPlayer()
    }
}
```

折り目の正確な位置が必要な場合は、Jetpack WindowManager の `WindowInfoTracker` から `FoldingFeature` の `bounds` を取得してください。固定値を使わないのは、折り目の位置がウィンドウの配置で変わるためです。

Tier 1 には、このほかにカメラの切り替え継続、ピクチャー・イン・ピクチャー、複数インスタンス、タッチペン、デスクトップ向けの項目があります [S1] [S2]。

📖 このセクションで登場した用語

- 姿勢（ポスチャー）: 折りたたみ端末の開き具合と向き
- ヒンジ: 端末の折り曲げ部分

---

## 第8章 入力デバイス・カメラ・マルチウィンドウ

💡 この章では、レイアウト以外で見落としやすい項目を扱います。

### 8.1 キーボード操作

Esc で閉じられるようにするのは、Tier 2 の基準であり、マウスに手を伸ばさず操作したい利用者のためでもあります [S4]。

```kotlin
fun Modifier.onEscape(onClose: () -> Unit): Modifier = onKeyEvent { event ->
    // キーを離した時点だけ処理する。押下と解放で2回実行されないようにするため
    if (event.type == KeyEventType.KeyUp && event.key == Key.Escape) {
        onClose()
        true  // 処理済みを返し、親が同じキーで別の画面を閉じるのを防ぐ
    } else {
        false // 他のキーは親や子に処理を任せる
    }
}
```

キーイベントは、フォーカスがある要素かその祖先でなければ届きません。テストでも先にフォーカスを与えます。

### 8.2 カメラ

「端末の向き」と「ウィンドウの向き」は一致しないことがあります。端末の向きからプレビューの回転を計算せず、CameraX の `PreviewView` や `camera-viewfinder` のように変換を扱う部品を使ってください。

### 8.3 マルチウィンドウ

**マルチ再開**（複数のアプリが同時に RESUMED 状態になること）では、「再開中」と「最前面でフォーカスがある」が同じではありません。

| リソース | 方針 |
|---|---|
| 画面の更新や動画の再生 | フォーカスがなくても、見えている間は続ける |
| カメラ、マイク | 他のアプリに奪われる前提で、喪失の通知と再取得を実装する [S3] |

📖 このセクションで登場した用語

- フォーカス: 入力を受け取る対象になっている状態
- RESUMED: 画面が操作可能な状態にあるライフサイクルの段階

---

## 第9章 テスト戦略の設計

💡 この章では、全組み合わせを試さずに品質を確保する考え方を説明します。

画面サイズ × 向き × 姿勢 × 入力機器 × 画面数をすべて実機で試すのは現実的ではありません。**確認したい内容に対して、最も軽い手段**を選びます。

次の図は、下の層ほど数を多くする構成です。下から順に読んでください。

```mermaid
flowchart BT
    A[JVM の単体テスト] --> B[スクリーンショットテスト]
    B --> C[Compose の UI テスト]
    C --> D[エミュレータの結合テスト]
    D --> E[実機の探索的テスト]
```

各ノードの意味:

- 「JVM の単体テスト」: レイアウト判定の境界値を確認します。
- 「スクリーンショットテスト」: 見た目の崩れを差分で検出します。
- 「Compose の UI テスト」: 操作と状態保持を確認します。
- 「エミュレータの結合テスト」: 実際の回転、折りたたみ、リサイズを確認します。
- 「実機の探索的テスト」: 手触り、カメラ、周辺機器を確認します。

### 9.1 テスト条件の絞り込み

| 技法 | 適用例 |
|---|---|
| 同値分割 | 幅は区分ごとに代表値を1つ選ぶ |
| 境界値分析 | 599/600、839/840、1199/1200、1599/1600、高さ 479/480 |
| ペアワイズ法 | テーマ、フォント倍率、言語、サイズの2因子の組み合わせを網羅する |
| 状態遷移テスト | 下の図の遷移をたどる |

次の図は、折りたたみ端末で起こる主な状態遷移です。

```mermaid
stateDiagram-v2
    [*] --> Folded
    Folded --> Unfolded: 開く
    Unfolded --> Folded: 閉じる
    Unfolded --> Tabletop: 半分閉じる
    Tabletop --> Unfolded: 開ききる
    Unfolded --> SplitScreen: 分割する
    SplitScreen --> Unfolded: 全画面に戻す
    SplitScreen --> Folded: 閉じる
```

各状態の意味: `Folded` は閉じた状態、`Unfolded` は開いた状態、`Tabletop` は半開き、`SplitScreen` は分割画面です。**往復**（開いて閉じて、また開く）を必ず含めると、復元の不具合を見つけやすくなります。

📖 このセクションで登場した用語

- 同値分割: 同じ振る舞いをする入力をまとめ、代表値で試す技法
- 境界値分析: 判定の境目とその前後を重点的に試す技法
- ペアワイズ法: どの2因子の組み合わせも一度は試す技法
- フレイキー: コードが同じでも、成功と失敗が変わる不安定なテスト

---

## 第10章 自動テストの実装

💡 この章では、層ごとのテストコードを示します。

### 10.1 道具の一覧 [S10]

| 道具 | 得意なこと | 限界 |
|---|---|---|
| `DeviceConfigurationOverride` | 1台で複数のサイズやフォント倍率を試す | 実際のウィンドウや OS の挙動は変わらない |
| `StateRestorationTester` | 保存状態の復元を高速に試す | Activity 全体の再生成は行わない |
| `WindowLayoutInfoPublisherRule` | 折り目の情報を擬似的に与える | 物理的な開閉ではない |
| Espresso Device（alpha） | エミュレータの姿勢やサイズを操作する | 対応する仮想端末が必要 |
| Robolectric | JVM 上で UI テストを動かす | 実機の描画とは差がある |

### 10.2 境界値の単体テスト

境目の「直前」と「ちょうど」を組で調べるのは、`>` と `>=` の取り違えを検出するためです。

```kotlin
class LayoutForTest {
    // 公式の区分表と同じ計算を使う。テスト側で区分を手作りすると実態とずれるため
    private fun sizeOf(w: Float, h: Float) =
        WindowSizeClass.BREAKPOINTS_V2.computeWindowSizeClass(widthDp = w, heightDp = h)

    @Test fun width839_isSinglePane() =
        assertEquals(ScreenLayout.SinglePane, layoutFor(sizeOf(839f, 800f)))

    @Test fun width840_isTwoPane() =
        assertEquals(ScreenLayout.TwoPane, layoutFor(sizeOf(840f, 800f)))

    // 1:1 の折りたたみ端末の仕様を固定する。意図せず変わったら気づけるようにする
    @Test fun square802_isSinglePane() =
        assertEquals(ScreenLayout.SinglePane, layoutFor(sizeOf(802f, 802f)))

    // 幅が広く高さが低い場合。高さの分岐が先に働くことを確認する
    @Test fun height479_isShortWindow() =
        assertEquals(ScreenLayout.ShortWindow, layoutFor(sizeOf(900f, 479f)))
}
```

### 10.3 サイズを強制する UI テスト

```kotlin
class MailScreenTest {
    @get:Rule val rule = createComposeRule()

    @Test fun twoPane_showsListAndDetail() {
        rule.setContent {
            // 小さな端末でも大画面の寸法で描画でき、CI の端末数を抑えられる
            DeviceConfigurationOverride(
                DeviceConfigurationOverride.ForcedSize(DpSize(1280.dp, 800.dp))
            ) {
                // レイアウトは明示的に渡す。ウィンドウ情報の取得方法に結果を左右させないため
                MailScreen(layout = ScreenLayout.TwoPane)
            }
        }
        // 両方のペインが表示されることが、2ペインの合格条件
        rule.onNodeWithTag("mail_list").assertIsDisplayed()
        rule.onNodeWithTag("mail_detail").assertIsDisplayed()
    }
}
```

`ForcedSize` は対象の Composable の領域を変える仕組みです [S10]。`currentWindowAdaptiveInfoV2()` のようにウィンドウを参照する API の結果まで期待どおりになるかは、利用するバージョンで確認してください。上の例のように引数で渡すと、この依存を避けられます。

### 10.4 状態復元のテスト

```kotlin
@Test fun inputSurvivesRestoration() {
    // setContent はテスター経由で呼ぶ。直接呼ぶと復元を模擬できないため
    val tester = StateRestorationTester(rule)
    tester.setContent { NoteEditor() }

    rule.onNode(hasSetTextAction()).performTextInput("下書き")

    // 保存と復元を模擬する。rememberSaveable の付け忘れはここで失敗する
    tester.emulateSavedInstanceStateRestore()

    rule.onNode(hasSetTextAction()).assertTextContains("下書き")
}
```

Activity 全体の再生成も確認する場合は、`createAndroidComposeRule<MainActivity>()` を使い、`rule.activityRule.scenario.recreate()` を呼びます。ViewModel は残るため、**プロセス終了の確認にはなりません**。そちらは第11章の手順で行います。

### 10.5 折り目のテスト [S10]

```kotlin
class TabletopTest {
    @get:Rule(order = 1) val rule = createAndroidComposeRule<ComponentActivity>()
    @get:Rule(order = 2) val windowRule = WindowLayoutInfoPublisherRule()

    @Test fun halfOpenedHorizontal_switchesToTabletopControls() {
        rule.setContent { PlayerRoute() }

        // 先に折り目がない状態を確認する。常にテーブルトップを表示する不具合を見逃さないため
        rule.onNodeWithTag("standard_controls").assertIsDisplayed()
        rule.onNodeWithTag("tabletop_controls").assertDoesNotExist()

        // 水平の折り目で半開きにする。これがテーブルトップの条件
        val fold = FoldingFeature(
            activity = rule.activity,
            state = FoldingFeature.State.HALF_OPENED,
            orientation = FoldingFeature.Orientation.HORIZONTAL,
        )
        windowRule.overrideWindowLayoutInfo(TestWindowLayoutInfo(listOf(fold)))

        // Flow の反映と再描画が終わるまで待ち、不安定な失敗を防ぐ
        rule.waitForIdle()
        rule.onNodeWithTag("tabletop_controls").assertIsDisplayed()
    }
}
```

`standard_controls` は `StandardPlayer`、`tabletop_controls` は `TabletopPlayer` の操作部に付けたタグです。

テスト用の `FoldingFeature` は `androidx.window.testing.layout`、状態の型は `androidx.window.layout.FoldingFeature` です。名前が同じなので、片方を import の別名にしてください。

### 10.6 キーボード操作のテスト

```kotlin
@OptIn(ExperimentalTestApi::class)
@Test fun escape_closesDialog() {
    var closed = false
    rule.setContent { SearchPanel(onClose = { closed = true }) }

    val field = rule.onNodeWithTag("search_field")
    // フォーカスがないとキーイベントが届かないため、先に与える
    field.requestFocus()
    field.performKeyInput { pressKey(Key.Escape) }

    // 画面の見た目ではなく、閉じる処理の呼び出しを確認する
    rule.runOnIdle { assertTrue(closed) }
}
```

マウスは `performMouseInput`、トラックパッドは Compose 1.11 で追加された `performTrackpadInput` で自動化できます [S9]。

### 10.7 スクリーンショットテスト [S11] [S12]

```kotlin
// 検証サイズを1つの注釈にまとめる。画面ごとの指定漏れを防ぐため
@Preview(name = "phone", widthDp = 411, heightDp = 891)
@Preview(name = "fold_1x1", widthDp = 802, heightDp = 802)
@Preview(name = "fold_4x3", widthDp = 1024, heightDp = 768)
@Preview(name = "desktop", widthDp = 1600, heightDp = 900)
@Preview(name = "large_font", widthDp = 802, heightDp = 802, fontScale = 2f)
annotation class AdaptivePreviews

// このアノテーションが付いた Preview が比較の対象になる
@PreviewTest
@AdaptivePreviews
@Composable
fun MailScreenShot() {
    // 通信や現在時刻を使わず固定データにする。差分の原因を UI の変更に限定するため
    MailRoute(windowSizeClass = currentWindowAdaptiveInfoV2().windowSizeClass)
}
```

上の例の `MailRoute` は、内部で固定データを使う構成を想定しています。テストは `src/screenshotTest` に置きます。

| 構成 | 対象 | 備考 |
|---|---|---|
| 単独プラグイン `com.android.compose.screenshot` | AGP 9.5 より前のプロジェクト | `./gradlew updateDebugScreenshotTest` で基準画像を作成し、`validateDebugScreenshotTest` で比較 [S11] |
| AGP の test suites 統合 | AGP 9.5.0-alpha03 以上、エンジン 0.0.1-alpha16 以上 | 単独プラグインを置き換える方式 [S12] |

どちらもアルファ版の要素を含むため、バージョンを固定して導入してください。

📖 このセクションで登場した用語

- AGP: Android Gradle Plugin。Android アプリのビルドを担う Gradle の拡張
- 基準画像（ゴールデン画像）: 正しい見た目として保存しておく比較元の画像
- アルファ版: 仕様が変わる可能性が高い初期の公開版

---

## 第11章 手動テストと端末上の検証

💡 この章では、自動化しにくい確認を手順にします。

### 11.1 用意する仮想端末 [S2]

Android Studio で、1:1 の折りたたみ、4:3 の折りたたみ、Pixel Fold、中型タブレット、Desktop（Canary 版が必要）を用意します。サイズ可変エミュレータも使えます。実機がない場合は、Android Device Streaming も選べます [S1]。

### 11.2 adb コマンド

実機を用意する前に問題を見つけるため、条件をコマンドで切り替えます。設定変更と復元のコマンドを続けて実行すると設定がすぐ戻ってしまうため、変更後にアプリを手動で確認してから復元コマンドを実行してください。

#### 互換性上書き（Android 16 での制限無視の確認）

```bash
# 変更前の上書きの状態を控える。確認後に元へ戻すため
COMPAT=$(adb shell dumpsys platform_compat | tr -d '\r' | grep -w UNIVERSAL_RESIZABLE_BY_DEFAULT)
echo "$COMPAT"
# Android 16 端末で、制限を無視する挙動を先行して確認する
adb shell am compat enable UNIVERSAL_RESIZABLE_BY_DEFAULT com.example.app
```

ここでアプリを操作し、回転やウィンドウサイズ変更の挙動を確認します。確認が終わったら、次のコマンドで元の状態に戻します。

```bash
# 確認後は控えた状態に戻す。packageOverrides にアプリがなければ、上書きは未設定だったので消す
case "$COMPAT" in
  *[{\ ]com.example.app=true*) ;;  # もともと有効だったので、そのまま残す
  *[{\ ]com.example.app=false*) adb shell am compat disable UNIVERSAL_RESIZABLE_BY_DEFAULT com.example.app ;;
  *) adb shell am compat reset UNIVERSAL_RESIZABLE_BY_DEFAULT com.example.app ;;
esac
```

#### 表示サイズの上書き

```bash
# 変更前の表示サイズ上書きを控える。確認後に元の状態へ戻すため
WM_OVERRIDE=$(adb shell wm size | tr -d '\r' | sed -n 's/^Override size: //p')
echo "wm_override=${WM_OVERRIDE:-none}"
# 表示サイズを一時的に変え、区分の切り替わりを確認する
adb shell wm size 802dpx802dp
```

ここでアプリを操作し、画面区分の切り替わりやレイアウト崩れを確認します。確認が終わったら、次のコマンドで元の状態に戻します。

```bash
# 確認後は控えた状態に戻す。もともと上書きがなかった場合だけ reset する
if [ -n "$WM_OVERRIDE" ]; then
  adb shell wm size "$WM_OVERRIDE"
else
  adb shell wm size reset
fi
```

#### フォント倍率の変更

```bash
# 変更前のフォント倍率を控える。確認後に、その端末の元の値へ戻すため
FONT_SCALE=$(adb shell settings get system font_scale | tr -d '\r')
echo "font_scale=$FONT_SCALE"
# フォント倍率を上げて、文字の欠けを確認する
adb shell settings put system font_scale 2.0
```

ここでアプリを操作し、文字の欠けやボタンの重なりを確認します。確認が終わったら、次のコマンドで元の状態に戻します。

```bash
# 確認後は控えた値に戻す。null は未設定だったことを表すため、1.0 を書き込まず設定ごと消す
if [ "$FONT_SCALE" = "null" ]; then
  adb shell settings delete system font_scale
else
  adb shell settings put system font_scale "$FONT_SCALE"
fi
```

#### 折りたたみ開閉とプロセス終了後の復元

```bash
# 折りたたみエミュレータを閉じる
adb emu fold
```

ここで、閉じた状態のレイアウトと、入力内容やスクロール位置が保たれていることを確認します。続けて開くと、閉じた状態の崩れを見逃すためです。確認が終わったら、次のコマンドで開きます。

```bash
# 折りたたみエミュレータを開く
adb emu unfold
```

開いた状態でも、レイアウトと、入力内容やスクロール位置を確認します。確認が終わったら、プロセス終了後の復元に進みます。

```bash
# プロセス終了後の復元を確認する。先にホームへ移動してから停止する
adb shell input keyevent KEYCODE_HOME
adb shell am kill com.example.app
# 何も表示されなければ終了できている。番号（PID）が表示されたら、プロセスが残っている
adb shell pidof com.example.app
```

控えた値は、同じターミナルを開いている間だけ残ります。途中で閉じても戻せるように、`echo` で表示した値も記録してください。

最後の `pidof` で何も表示されないことを確かめてから、最近使ったアプリの一覧から戻り、入力内容や選択状態が復元されることを確認してください。PID が表示された場合は、復元の確認へ進まず、`am kill` からやり直します。それでも残る場合は、合格にせず「未完了」と記録してください。プロセスが残っていると、復元処理が壊れていても入力内容が表示されるためです。

### 11.3 探索的テストの観点

例えば「動画を再生中に、開く → 分割する → 別のアプリにフォーカスする → 閉じる」のように、操作を連続させます。

| 確認項目 | 期待する結果 |
|---|---|
| 再生位置 | 中断した位置から続く |
| 入力中の文字とキーボード | 消えず、入力欄が隠れない |
| 開いていたダイアログ | 表示が保たれ、画面内に収まる |
| システムバーとカメラ穴 | 操作部品が隠れない |

📖 このセクションで登場した用語

- adb: PC から Android 端末を操作するコマンドラインの道具
- 探索的テスト: 結果を見ながら、次に試す内容を決めて進めるテスト

---

## 第12章 CI とリリース判定

💡 この章では、テストを継続的に実行する仕組みを説明します。

**CI**（変更のたびにビルドとテストを自動実行する仕組み）では、速い検査を先に置くと、失敗を早く知ることができます。

```mermaid
flowchart TD
    A[プルリクエスト] --> B[単体テストとスクリーンショット比較]
    B --> C{成功した}
    C -->|いいえ| D[差分を確認して修正]
    D --> A
    C -->|はい| E[代表端末の UI テスト]
    E --> F[夜間に複数端末で実行]
    F --> G[リリース前の実機確認]
```

各ノードの意味:

- 「単体テストとスクリーンショット比較」: 端末不要で、毎回実行します。
- 「代表端末の UI テスト」: 主要な操作に絞ります。
- 「夜間に複数端末で実行」: 時間のかかる組み合わせを回します。
- 「リリース前の実機確認」: 第11章の観点を確認します。

**Gradle Managed Devices**（テスト用の仮想端末をビルド設定で管理する仕組み）を使うと、誰が実行しても同じ条件になります [S10]。

```kotlin
android {
    testOptions {
        managedDevices {
            localDevices {
                // 名前から条件が分かるようにする。失敗時に原因を絞り込みやすい
                create("foldApi36") {
                    device = "Pixel Fold"
                    apiLevel = 36
                    // 利用できるイメージは API レベルで異なるため、環境で確認する
                    systemImageSource = "google"
                }
                create("tabletApi36") {
                    device = "Pixel Tablet"
                    apiLevel = 36
                    systemImageSource = "google"
                }
            }
        }
    }
}
```

```bash
# 端末名がそのまま Gradle タスク名になる
./gradlew foldApi36DebugAndroidTest
```

実機の幅を広げる場合は、Firebase Test Lab などの端末ファームを併用します [S10]。ターゲット API 37 の検証には、API 37 の端末も追加してください。

### 12.1 リリース判定の例

| 判定項目 | 基準の例 |
|---|---|
| Tier 3 の全テスト ID | 対象画面すべてで合格 |
| スクリーンショット差分 | 意図しない差分がゼロ |
| 主要な操作の流れ | 1:1 と 4:3 の両方で完了できる |
| 既知の不具合 | データが失われる不具合がゼロ |

📖 このセクションで登場した用語

- 端末ファーム: クラウド上の多数の端末でテストできるサービス
- プルリクエスト: 変更の取り込みを依頼し、レビューする仕組み

---

## 第13章 不具合の切り分けとチェックリスト

💡 この章では、症状から原因を探す手がかりをまとめます。

| 症状 | 主な原因の候補 | 確認と対策 |
|---|---|---|
| 左右に黒帯が出る | 向きや縦横比の制限 | マニフェストを確認し、レスポンシブ化する |
| 開くと入力が消える | `remember` のみで保持 | `rememberSaveable` や ViewModel を使う |
| 分割画面で大画面用の UI が出る | 端末の画面サイズで判定 | ウィンドウサイズクラスで判定する |
| 横向きスマートフォンで下が切れる | 幅だけで判定、スクロールなし | 高さも判定し、スクロール可能にする |
| カメラ映像が回転する | 端末の向きから角度を計算 | 変換を扱うカメラ部品を使う |
| 切り替え時に再生が止まる | プレーヤーを画面と一緒に破棄 | 寿命の長い層で保持する |
| Tab で到達できない | 独自部品がフォーカス不可 | `focusable` や `clickable` とフォーカス表示を追加 |

### 最終チェックリスト

- [ ] 向きと縦横比の固定に依存していない
- [ ] 画面の機種名や「タブレット判定」で分岐していない
- [ ] 幅と高さの両方でレイアウトを判定している
- [ ] 1:1（Medium 幅）で意図どおりの表示になる
- [ ] 再生成とプロセス終了の両方で状態が戻る
- [ ] 折り目をまたぐ重要な要素がない
- [ ] 外部キーボードだけで主要な操作を完了できる
- [ ] フォント倍率 2.0 で文字が欠けない
- [ ] 折りたたみ端末用スクリーンショットを3枚用意した

公式は、AI エージェント向けの [Jetpack Compose アダプティブ スキル](https://github.com/android/skills/blob/main/jetpack-compose/adaptive/SKILL.md)も案内しています [S1]。生成された変更は、本ガイドのテストで確認してください。

---

## 第14章 参考ソース

2026年12月27日時点で確認した情報です。日本語版の公式ページには機械翻訳が含まれるため、迷う場合は英語版も確認してください。

| 番号 | 内容 | 発信者 | URL |
|---|---|---|---|
| S1 | Google Play の新しいアダプティブ品質基準（2026年11月） | Mekka Okereke（Google Play） | <https://developer.android.com/blog/posts/google-play-adaptive-quality-standards?hl=ja> |
| S2 | アダプティブ アプリの品質に関するガイドライン | Android Developers | <https://developer.android.com/docs/quality-guidelines/adaptive-app-quality?hl=ja> |
| S3 | Tier 3 の要件とテスト | Android Developers | <https://developer.android.com/docs/quality-guidelines/adaptive-app-quality/tier-3?hl=ja> |
| S4 | Tier 2 の要件とテスト | Android Developers | <https://developer.android.com/docs/quality-guidelines/adaptive-app-quality/tier-2?hl=ja> |
| S5 | Android 17 Beta 1（制限の撤廃と構成変更） | Matthew McCullough（Android） | <https://developer.android.com/blog/posts/the-first-beta-of-android-17> |
| S6 | Android 18 Beta 1 | Matthew McCullough（Android） | <https://developer.android.com/blog/posts/the-first-beta-of-android-18> |
| S7 | ウィンドウサイズクラス | Android Developers | <https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes?hl=en> |
| S8 | Material 3 Adaptive リリースノート | Android Developers | <https://developer.android.com/jetpack/androidx/releases/compose-material3-adaptive> |
| S9 | 拡大するエコシステムとアダプティブ開発（2026年5月） | Fahd Imtiaz（Android） | <https://developer.android.com/blog/posts/adaptive-development-for-the-expanding-android-ecosystem?hl=ja> |
| S10 | 画面サイズのテスト用ライブラリとツール | Android Developers | <https://developer.android.com/training/testing/different-screens/tools> |
| S11 | Compose Preview Screenshot Testing | Android Developers | <https://developer.android.com/studio/preview/compose-screenshot-testing> |
| S12 | test suites を使うスクリーンショットテスト | Android Developers | <https://developer.android.com/studio/preview/compose-screenshot-testing-with-testsuites> |

### 補足資料

| 内容 | 発信者 | URL |
|---|---|---|
| アダプティブ特集週間（2024年。考え方の背景向けで、API は古い部分あり） | Alex Vanyo（Google DevRel） | <https://android-developers.googleblog.com/2024/10/adaptive-spotlight-week.html> |
| Android 17 向けアダプティブ開発の解説（個人の投稿） | Halil Özel | <https://halilozel1903.medium.com/portrait-and-landscape-are-no-longer-your-architecture-building-adaptive-android-apps-for-android-c95c3c62245e> |

> 根拠は、Google の公式ドキュメントと Google の担当者の投稿を中心にしています。第9章のテスト技法の適用、第12章の判定基準、ペイン数の目安などは、本ガイドの設計上の提案です。
