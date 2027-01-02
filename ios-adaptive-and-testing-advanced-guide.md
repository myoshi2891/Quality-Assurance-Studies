# iOSアダプティブ対応とテスト 実践ガイド（中級〜上級者向け）

(最終更新日: 2027-01-02)

> 情報の基準日: **2026年12月27日**
> 対象: SwiftUIまたはUIKitでの開発経験があるエンジニアとQAエンジニア
> 主な環境: iOS 27.1以降のSDK、Xcode 27.3（UIテストで折りたたみを操作する場合）

## 目次

| Step | 章 | 主な読者 |
|---|---|---|
| 0 | [全体像](#step-0-全体像) | 全員 |
| 1 | [前提条件と期限](#step-1-前提条件と期限を確認する) | リード、QA |
| 2 | [負債の棚卸し](#step-2-固定前提のコードを棚卸しする) | 開発 |
| 3 | [レイアウト判断の設計](#step-3-レイアウト判断の設計) | 開発 |
| 4 | [ナビゲーションとバー](#step-4-ナビゲーションとバーを適応させる) | 開発、デザイン |
| 5 | [折り目とカメラ](#step-5-折り目とカメラを避ける) | 開発 |
| 6 | [状態の保持](#step-6-状態を保持する) | 開発 |
| 7 | [テスト戦略](#step-7-テスト戦略を設計する) | QA、開発 |
| 8 | [自動テスト実装](#step-8-自動テストを実装する) | QA、開発 |
| 9 | [手動テストと実機](#step-9-手動テストと実機確認) | QA |
| 10 | [CI](#step-10-ciに組み込む) | DevOps、QA |
| 付録 | [完了条件と参考資料](#付録a-完了の定義) | 全員 |

---

## Step 0. 全体像

💡 この章では、作業の順番と考え方の軸を示します。

アダプティブ対応（＝画面の大きさや形の変化に合わせて、同じアプリが自然に形を変えること）は、「iPhone Duo専用画面を作る作業」ではありません。**利用できる空間に従うUIへ直す作業**です。AppleのHIG（＝Appleのデザイン指針）も、ポーズ（＝端末の開き方や置き方）ごとに専用レイアウトを作らず、サイズクラスを基本にするよう示しています。[S1]

例えるなら、家具の寸法を部屋ごとに作り直すのではなく、部屋の広さに合わせて並べ替えられる家具を選ぶ考え方です。

次の図は作業全体の流れです。上から下へ読んでください。

```mermaid
flowchart TD
    A[ビルド要件を満たす] --> B[固定前提を除去する]
    B --> C[標準コンテナで適応する]
    C --> D[バーを整理する]
    D --> E[折り目とカメラに対応する]
    E --> F[状態保持を保証する]
    F --> G[自動テストと手動テスト]
    G --> H{完了条件を満たすか}
    H -->|いいえ| B
    H -->|はい| I[リリース]
```

図の要点は次のとおりです。

- 「ビルド要件を満たす」から「状態保持を保証する」までが実装です。
- ひし形は品質ゲート（＝次へ進んでよいかの判定点）です。
- 不合格の場合は、まず固定前提の残りを疑います。

### iPhone Duoの要点

| 項目 | 内容 | 根拠 |
|---|---|---|
| 画面 | 外側と内側の2画面 | [S1] |
| 基本の考え方 | 外側はコンパクト幅、内側はレギュラー幅 | [S1] |
| 内側のサイズクラス | 水平、垂直ともregular | [S3] |
| 縦並びバー | 外側と、内側の横向きが中心。内側の縦向きは横並び | [S1] |
| 分割表示 | 内側でSplit Viewによる2アプリ併用が可能 | [S1] |
| 予約領域 | 外側カメラ、内側カメラ、折り目 | [S1] |

📖 このセクションで登場した用語

- サイズクラス: 表示領域を compact（狭い）と regular（広い）に大別する値
- 予約領域: ハードウェアなどが使っていて、UIが避けるべき場所

---

## Step 1. 前提条件と期限を確認する

💡 この章では、レイアウトを直す前に満たすべきビルド条件を確認します。

理由は、条件を満たさないとアプリが起動しない場合があり、テスト自体を始められないからです。

### 1-1. SDKごとの見え方

SDK（＝アプリを作るための部品一式）の版によって、Duoでの表示が変わります。[S2] [S9]

| ビルドに使うSDK | Duoでの挙動 |
|---|---|
| iOS 26以前 | 動作はするが、全レイアウトには適応しない |
| iOS 27.0 | 内側画面の大部分まで広がる |
| iOS 27.1以降 | Duo向けに最適化。ステータスバーとカメラの下まで全面を使える |

### 1-2. 必須確認項目

| 項目 | 内容 | 根拠 |
|---|---|---|
| UIScene | iOS 27以降のSDKでビルドしたUIKitアプリを、iOS 27以降で動かすときに必須。未対応だと起動に失敗する。iOS 26以前では起動できるため、iOS 26での起動テストでは確認にならない | [S4] |
| `UIRequiresFullScreen` | iOS 27 SDKではリサイズを拒否できない。非推奨 | [S5] |
| 起動画面 | iOS 27以降、App Store提出に必須 | [S5] [S6] |
| Duo用スクリーンショット | iOS 27.1 SDK以降のアプリは2027年4月から必須 | [S9] |

`UIRequiresFullScreen`が残っていると、リサイズは操作の途中ではなく区切りのタイミングで行われます。[S5] 「キーがあるから固定サイズのまま」という前提は置けません。

📖 このセクションで登場した用語

- UIScene: 画面（ウィンドウ）単位でアプリの状態を管理する仕組み
- 非推奨: 今は使えても、将来の廃止が予定されている状態

---

## Step 2. 固定前提のコードを棚卸しする

💡 この章では、リサイズで壊れやすい書き方を機械的に洗い出します。

先に一覧化する理由は、不具合を画面ごとに追うより、原因を一括で除去するほうが漏れが少ないためです。

```bash
# 画面全体の寸法に依存する箇所を探す。Duoには画面が2つあり「メイン画面」が曖昧になるため
grep -rnE "UIScreen\.main" --include='*.swift' --include='*.m' .

# 端末種別で分岐する箇所を探す。iPhoneのまま広い画面になるため判定が外れる
grep -rnE "userInterfaceIdiom" --include='*.swift' --include='*.m' .

# 向きで分岐する箇所を探す。内側画面はアプリの対応向き指定に従わないため
grep -rnE "interfaceOrientation|UIDevice\.current\.orientation|statusBarOrientation" \
  --include='*.swift' --include='*.m' .

# 固定サイズとの比較を探す。新しい寸法では一致しなくなるため
grep -rnE "(width|height) *(==|>=|<=|<|>) *[0-9]{3,4}" --include='*.swift' .
```

| 見つかった書き方 | 置き換え先 | 理由 |
|---|---|---|
| `UIScreen.main.bounds` | `view.bounds`、SwiftUIの`onGeometryChange` | 実際に使える領域を基準にするため [S2] |
| `userInterfaceIdiom` | サイズクラス | 「regular幅ならiPad」は成立しないため [S2] |
| 向きによる分岐 | サイズクラスとコンテナの寸法 | 内側画面は対応向き指定に従わないため [S3] |
| `UIScreen.main.scale` | `traitCollection.displayScale` | 表示中の画面の値を使うため |
| 左右対称の余白という仮定 | 辺ごとのセーフエリア | 縦並びバーで左右が非対称になるため [S1] |

📖 このセクションで登場した用語

- セーフエリア: システムのUIや画面の角に隠れない安全な領域
- トレイト: 表示環境の特徴（サイズクラス、表示倍率など）をまとめた値

---

## Step 3. レイアウト判断の設計

💡 この章では、「何を根拠に分岐するか」の優先順位を決めます。

順位を決める理由は、根拠が混在すると、あるポーズで直すと別のポーズが壊れる状態になりやすいためです。

次の図は判断の順番です。上の質問から順に答えてください。

```mermaid
flowchart TD
    Q1{標準コンテナで実現できるか} -->|はい| R1[NavigationSplitViewやTabViewを使う]
    Q1 -->|いいえ| Q2{収まるかどうかだけが問題か}
    Q2 -->|はい| R2[ViewThatFitsを使う]
    Q2 -->|いいえ| Q3{主と副の2領域構成か}
    Q3 -->|はい| R3[ArrangementViewを使う]
    Q3 -->|いいえ| Q4{独自描画や手動配置か}
    Q4 -->|はい| R4[予約領域を参照して配置する]
    Q4 -->|いいえ| R5[サイズクラスとコンテナ寸法で分岐する]
```

各ノードの意味は次のとおりです。

- 「標準コンテナ」はシステムが予約領域まで面倒を見るため、最優先です。
- 「ViewThatFits」は、候補を順に試して収まるものを選ぶビューです。
- 「ArrangementView」はiOS 27.1で追加された2画面構成用のコンテナです。[S2]
- 「予約領域を参照」は自由度が高い反面、テスト対象が増える手段です。

**ヒンジ角度はレイアウトの分岐に使いません。** ヒンジ（＝開閉する軸）のAPIは演出や操作向けです。レイアウトはサイズクラス、ArrangementView、予約領域で決めます。[S10]

### 3-1. SwiftUIの基本形

一覧と詳細の構成は`NavigationSplitView`に任せます。外側では1列、内側では2列へ自動で移ります。[S1]

```swift
struct LibraryView: View {
    // 選択状態を親が保持する理由:
    // 列数が変わるとビューの構造が組み替わり、子の状態は失われる可能性があるため
    @State private var selection: Book.ID?
    let books: [Book]

    var body: some View {
        NavigationSplitView {
            List(books, selection: $selection) { book in
                Text(book.title)
                    // UIテスト（8-3）が題名に頼らずに行を探せるよう、IDから作った識別子を付ける
                    .accessibilityIdentifier("book.\(book.id)")
            }
        } detail: {
            // 端末種別ではなく「何が選択されているか」だけで描画する。
            // こうすると折りたたみ前後で同じ内容を再現できる
            BookDetailView(bookID: selection)
        }
    }
}
```

📖 このセクションで登場した用語

- コンテナ: 子ビューの並べ方を担当するビュー
- ヒンジ: 端末を開閉させる中央の軸

---

## Step 4. ナビゲーションとバーを適応させる

💡 この章では、側面に縦並びになるバーへの対応を扱います。

重要な理由は、表示できる項目が減ると、主要な操作がオーバーフロー（＝「その他」メニュー）に隠れるためです。

| 原則 | 内容 | 根拠 |
|---|---|---|
| 標準のバーを使う | `NavigationStack`などの`toolbar`に置けば縦並びに自動対応 | [S2] |
| タイトルと記号の両方 | 縦では記号、オーバーフローでは両方が使われる | [S2] |
| 文字だけ、独自ビュー | 縦並びには表示されない | [S2] |
| 上部の順序 | 戻る、閉じるの次に完了などの主要操作 | [S1] |
| 溢れる順番 | `visibilityPriority`で指定 | [S1] [S2] |
| Arrangementの中にナビを入れない | ナビゲーションは外側で包む | [S1] |

```swift
struct EditorView: View {
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        CanvasView()
            .toolbar {
                // 「左上」などの物理位置でなく意味で指定する。
                // バーが側面へ移っても、システムが正しい順序に並べ直せるため
                ToolbarItem(placement: .cancellationAction) {
                    // 記号だけに見えてもタイトルを渡す。
                    // VoiceOverの読み上げとオーバーフロー表示で使われるため
                    Button("閉じる", systemImage: "xmark") { dismiss() }
                }
                ToolbarItem(placement: exportPlacement) {
                    Button("書き出す", systemImage: "square.and.arrow.up") {
                        export()
                    }
                }
            }
    }

    // topBarPinnedTrailing は iOS 27.0以降のAPI。それより前のOSでは、主要操作の位置で代用する
    private var exportPlacement: ToolbarItemPlacement {
        if #available(iOS 27.0, *) {
            return .topBarPinnedTrailing
        }
        return .primaryAction
    }

    private func export() { /* 書き出し処理 */ }
}
```

独自ビューがバーの向きを知る必要がある場合は、SwiftUIの`toolbarVerticalEdge`、UIKitの`verticalBarEdge`を参照します。[S2]

📖 このセクションで登場した用語

- オーバーフロー: 入りきらない項目をまとめるメニュー
- セマンティック配置: 座標ではなく役割で置き場所を指定する方法

---

## Step 5. 折り目とカメラを避ける

💡 この章では、独自レイアウトで予約領域を扱う方法を説明します。

標準部品（アラート、シート、分割ビューなど）は自動で避けます。[S1] ここで扱うのは、自分で座標を決めているUIだけです。

### 5-1. 予約領域の性質

| 種類 | 対象 | 有効になる条件 |
|---|---|---|
| `.occlusion`（覆う） | 外側カメラ | 常に |
| `.occlusion`（覆う） | 内側カメラ | カメラ使用中 |
| `.division`（分ける） | 折り目 | 半開き。全開では無効 |

根拠は[S1] [S2]です。実装時の注意点が2つあります。

1. `frame`は**余白（margins）を含んだ矩形**です。余白をさらに足すと避けすぎになります。[S7]
2. 既定で無効な領域が返るかは、公式ページ間で記述に揺れがあります。[S7] [S8] そのため**必ず`isActive`を確認**してください。

### 5-2. 判定ロジックを純粋関数に切り出す

切り出す理由は、シミュレータを起動せずに単体テストできるからです。

```swift
import CoreGraphics

enum Displacement {
    /// 小数の計算誤差として許す量。「収まるか」「重なるか」の判定と、候補作りで同じ値を使う
    private static let tolerance: CGFloat = 0.01
    /// 許容量ちょうどの位置を、2進数の丸めで落とさないために足すごく小さな値。許容量そのものは広げない
    private static let rounding: CGFloat = 1e-9

    /// frame が bounds に収まるかを返す。端に揃えた位置を、小数の計算誤差で「画面外」と判定しないよう、わずかに縮めて比べる
    static func fits(_ frame: CGRect, in bounds: CGRect) -> Bool {
        bounds.contains(frame.insetBy(dx: tolerance + rounding, dy: tolerance + rounding))
    }

    /// 1つの向きの移動量の候補を作る。0 は「その向きには動かさない」を表す。
    /// 隙間がボタンよりわずかに狭いと、どちらの端に揃えても反対側で許容量を超え、両端の中間だけが判定を通ることがある。
    /// この位置を見落とさないよう、差が許容量の2倍（両側の分）以内の2つの端については、中間も加える
    private static func candidates(aligningTo edges: [CGFloat]) -> [CGFloat] {
        let midpoints = edges.flatMap { a in
            edges.filter { $0 > a && $0 - a <= (tolerance + rounding) * 2 }.map { (a + $0) / 2 }
        }
        return [0] + edges + midpoints
    }

    /// frame が regions のどれかに重なるか bounds に収まらないとき、bounds 内に収まり、どの領域にも重ならない最小の移動量を返す。
    /// どこへずらしても収められない場合は nil を返し、別の置き方が必要だと呼び出し側へ伝える
    static func offset(for frame: CGRect,
                       avoiding regions: [CGRect],
                       in bounds: CGRect) -> CGSize? {
        // 画面内に収まり、どの領域にも重ならなければ動かさない。不要な移動は利用者を迷わせるため
        guard regions.contains(where: { frame.intersects($0) }) || !fits(frame, in: bounds) else {
            return .zero
        }

        // 領域ごとに、左右と上下へ避ける移動量を集める。
        // 本のように開くと折り目は縦、ノートPCのように置くと横になるため。
        // 画面の端に揃える移動量も加える。本来の位置がはみ出していると、領域を避けるだけでは画面内に戻せないため
        let horizontal = candidates(aligningTo: regions.flatMap { [$0.minX - frame.maxX, $0.maxX - frame.minX] }
            + [bounds.minX - frame.minX, bounds.maxX - frame.maxX])
        let vertical = candidates(aligningTo: regions.flatMap { [$0.minY - frame.maxY, $0.maxY - frame.minY] }
            + [bounds.minY - frame.minY, bounds.maxY - frame.maxY])
        // 左右だけ、上下だけでは避けられない配置もあるため、両方を組み合わせた斜めの移動も候補にする
        let shifts = vertical.flatMap { dy in
            horizontal.map { dx in CGSize(width: dx, height: dy) }
        }

        return shifts
            // 画面外へ出る候補と、別の領域に重なる候補を捨てる。押せないボタンを作らないため
            .filter { shift in
                let moved = frame.offsetBy(dx: shift.width, dy: shift.height)
                // 領域の端に接するだけの位置を、小数の計算誤差で重なりと判定しないよう、わずかに縮める
                let inner = moved.insetBy(dx: tolerance + rounding, dy: tolerance + rounding)
                return fits(moved, in: bounds) && !regions.contains { inner.intersects($0) }
            }
            // 移動距離が最小の候補を選ぶ。大きく動く操作部品は見失われやすいため
            .min { abs($0.width) + abs($0.height) < abs($1.width) + abs($1.height) }
    }
}
```

### 5-3. 動作トレース

画面が900×600、折り目が`x=430, 幅40, 高さ600`、ボタンが`x=430, y=500, 60×44`の場合です。

| 候補 | 移動量 | 画面内に収まるか | 採否 |
|---|---|---|---|
| 左へ | x = -60 | はい | 距離60で不採用 |
| 右へ | x = +40 | はい | **採用** |
| 上へ | y = -544 | いいえ | 除外 |
| 下へ | y = +100 | いいえ | 除外 |
| 左端、右端へ | x = -430、+410 | はい | 距離430と410で不採用 |
| 上端、下端へ | y = -500、+56 | はい | 折り目に重なるため除外 |
| 斜めへ | 左右4通りと上下4通りの組み合わせ（16通り） | 8通りだけ、はい | 収まる候補も距離96以上で不採用 |

カメラなどの領域がほかにもある場合は、その領域を避ける左右と上下の移動量も加えて組み合わせ、どれか1つの領域にでも重なる候補を除外します。左右だけ、上下だけでは避けられない場合も、斜めに動かせば収まる位置を見つけられます。画面の端に揃える候補は、本来の位置が画面からはみ出しているときに必要です。たとえば、右のカメラを避けるために左へ10、上へのはみ出しを戻すために下へ10動かす、という組み合わせを見つけられます。すべての候補が除外された場合は、`nil` を返します。`.zero` を返すと、領域に重なったままなのに「動かす必要がない」と区別できないためです。

### 5-4. SwiftUIへの接続

```swift
@available(iOS 27.1, *)
struct FloatingActionLayer: View {
    var body: some View {
        GeometryReader { proxy in
            let size = CGSize(width: 60, height: 44)
            let bounds = CGRect(origin: .zero, size: proxy.size)
            // 本来の置き場所。下端中央は折り目と重なりやすい代表例
            let base = CGRect(
                x: (proxy.size.width - size.width) / 2,
                y: proxy.size.height - size.height - 16,
                width: size.width, height: size.height)

            // 折り目（.division）とカメラ（.occlusion）の両方を避ける。
            // 無効な領域で動かないように isActive で絞る
            let regions = (proxy.reservedRegions(kind: .division)
                + proxy.reservedRegions(kind: .occlusion))
                .filter { $0.isActive }
                .map { $0.frame }

            // 画面内に収まり重なりもなければ動かさない。nil なら、収まる場所がない
            let shift = Displacement.offset(for: base, avoiding: regions, in: bounds)

            // 重ならなくても、狭い画面では本来の位置が収まらないことがある。
            // 動かさない場合（.zero）も含めて、最終的な位置が画面内かを確かめる
            if let shift, Displacement.fits(base.offsetBy(dx: shift.width, dy: shift.height), in: bounds) {
                addButton
                    .labelStyle(.iconOnly)
                    .frame(width: size.width, height: size.height)
                    .position(x: base.midX + shift.width,
                              y: base.midY + shift.height)
            } else {
                // 予約領域に重ねたり画面外に置いたりせず、システムが予約領域を避けるツールバーへ移す
                Color.clear.toolbar {
                    ToolbarItem(placement: .primaryAction) { addButton }
                }
            }
        }
    }

    private var addButton: some View {
        Button("追加", systemImage: "plus") { }
    }
}
```

ツールバーへ移せるように、この画面は `NavigationStack` の内側に置きます。

### 5-5. UIKitの場合

UIKitは、`updateConstraints()`内で読んだ予約領域を追跡し、変化すると再実行します。[S8] そのため、折り目やカメラを監視する独自の処理は不要です。

```swift
@available(iOS 27.1, *)
final class ActionContainerView: UIView {
    // 幅や高さを指定する場合は、button 自身の制約（定数）にする。下の寸法の計算に含まれるようにするため
    let button = UIButton(type: .system)
    // 生成側で centerXAnchor と centerYAnchor に結び付けて渡す制約
    var centerX: NSLayoutConstraint?
    var centerY: NSLayoutConstraint?
    // 避ける領域がないときの centerY の定数。ずらした後に本来の位置へ戻せるよう別に持つ
    var baseCenterY: CGFloat = 0
    // 避けられる場所がなくなると true、戻ると false を渡す。生成側は同じ操作をツールバーに出す
    var onNeedsToolbar: ((Bool) -> Void)?
    private var checkedSize = CGSize.zero
    private var checkedButtonSize = CGSize.zero

    override func layoutSubviews() {
        super.layoutSubviews()
        let buttonSize = button.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
        // 予約領域が変わらなくても、自身の寸法やボタンの計測寸法が変われば収まるかも変わる。
        // 毎回要求するとレイアウトが終わらなくなるため、どちらかの寸法が変わったときだけ再判定する
        if bounds.size != checkedSize || buttonSize != checkedButtonSize {
            checkedSize = bounds.size
            checkedButtonSize = buttonSize
            setNeedsUpdateConstraints()
        }
    }

    override func updateConstraints() {
        // ここで読むことで、領域の変化がこのメソッドの再実行につながる。
        // 折り目（.division）とカメラ（.occlusion）の両方を避ける
        let folds = reservedRegions(kind: .division).filter { $0.isActive }.map { $0.frame }
        let cameras = reservedRegions(kind: .occlusion).filter { $0.isActive }.map { $0.frame }
        // button.frame は前回ずらした後の値なので使わず、本来の位置から計算する。
        // 寸法は制約から求める。intrinsicContentSize は、幅や高さの制約を反映しないため
        let size = button.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
        var base = CGRect(x: bounds.midX - size.width / 2,
                          y: bounds.midY + baseCenterY - size.height / 2,
                          width: size.width, height: size.height)
        var constant = CGPoint(x: 0, y: baseCenterY)

        if let fold = folds.first, fold.height > fold.width {
            // 縦向きの折り目では、右側の領域の中央へ寄せる
            constant.x = (fold.maxX + bounds.maxX) / 2 - bounds.midX
            base = base.offsetBy(dx: constant.x, dy: 0)
        }

        // 寄せた先がカメラに重なることも、右側の領域がボタンより狭いこともある。
        // どの場合も、折り目やカメラに重なるか画面に収まらないときにずらす。nil なら収まる場所がない
        let shift = Displacement.offset(for: base, avoiding: folds + cameras, in: bounds)
        constant.x += shift?.width ?? 0
        constant.y += shift?.height ?? 0
        let placed = base.offsetBy(dx: shift?.width ?? 0, dy: shift?.height ?? 0)

        // 重ならなくても、狭い画面では本来の位置が収まらないことがある。
        // 最終的な位置も確かめる。寸法が決まる前（空）は判定しない
        let needsToolbar = !bounds.isEmpty && (shift == nil || !Displacement.fits(placed, in: bounds))

        centerX?.constant = constant.x
        centerY?.constant = constant.y
        // 変わったときだけ伝える。毎回ツールバーを作り直さないため
        if button.isHidden != needsToolbar {
            button.isHidden = needsToolbar
            onNeedsToolbar?(needsToolbar)
        }
        // 親クラスの呼び出しは最後に行う。UIKitが定める順序のため
        super.updateConstraints()
    }
}
```

📖 このセクションで登場した用語

- 純粋関数: 同じ入力に同じ結果を返し、外部を変更しない関数
- ディスプレースメント: 全体を作り替えず、重なる要素だけをずらす方法

---

## Step 6. 状態を保持する

💡 この章では、開閉の前後で利用者の作業が失われない設計を扱います。

HIGは、両画面で機能と要素の状態を同じに保つよう求めています。[S1]

次の図は、端末の状態と画面の移り変わりです。

```mermaid
stateDiagram-v2
    state "閉じた状態 外側画面" as Closed
    state "半開き 内側画面" as Half
    state "全開 内側画面" as Open
    [*] --> Closed
    Closed --> Half: 開き始める
    Half --> Open: 開ききる
    Open --> Half: 曲げる
    Half --> Closed: 閉じる
```

各状態の確認観点は次のとおりです。

- 「閉じた状態」では、詳細画面を開いたまま維持できるかを見ます。
- 「半開き」では、折り目に操作部品が重ならないかを見ます。
- 「全開」では、選択中の項目が一覧側でも分かるかを見ます。

| 保持すべき状態 | 置き場所の例 | 失われやすい原因 |
|---|---|---|
| 選択中の項目 | 親ビューの`@State`、`@Observable`モデル | `if`分岐でビューを作り直す |
| 入力途中の文字 | 画面より長寿命のモデル | 子ビューの`@State`に保持 |
| 画面遷移の履歴 | `NavigationPath` | compact用とregular用で別のスタック |
| スクロール位置 | `scrollPosition(id:)` | ピクセル位置で保存 |
| 再生位置、通信中の処理 | ビューに依存しないサービス | `onAppear`で再開始 |

```swift
// 悪い例: 分岐のたびに別のビューになり、内部の @State が失われやすい
// if sizeClass == .regular { WideForm() } else { NarrowForm() }

struct ProfileForm: View {
    // 状態を引数で受ける理由: ビューが作り直されても値が残るため
    @Bindable var draft: ProfileDraft

    var body: some View {
        // AnyLayout は子ビューの同一性を保ったまま並べ方だけを切り替える
        AdaptiveStack {
            TextField("氏名", text: $draft.name)
            TextField("自己紹介", text: $draft.bio)
        }
    }
}

private struct AdaptiveStack<Content: View>: View {
    @Environment(\.horizontalSizeClass) private var sizeClass
    @ViewBuilder var content: Content

    var body: some View {
        let layout = sizeClass == .regular
            ? AnyLayout(HStackLayout(alignment: .top))
            : AnyLayout(VStackLayout())
        layout { content }
    }
}

@Observable final class ProfileDraft {
    var name = ""
    var bio = ""
}
```

`ViewThatFits`は候補を切り替えるため、入力欄を含む画面では、上のように`AnyLayout`で並べ方だけを変える方法を検討してください。

📖 このセクションで登場した用語

- ビューの同一性: SwiftUIが「同じビュー」とみなす条件。変わると状態が初期化される
- AnyLayout: レイアウトの種類を後から差し替えられる入れ物

---

## Step 7. テスト戦略を設計する

💡 この章では、何をどの層で確かめるかを決めます。

すべてをUIテストにすると遅く不安定になります。層を分けると、失敗の原因も絞れます。

| 層 | 対象 | 道具 | 実行頻度 |
|---|---|---|---|
| L1 単体 | 配置計算、状態モデル | Swift Testing | 毎コミット |
| L2 スナップショット | 代表サイズでの見た目 | swift-snapshot-testing | 毎PR |
| L3 UI | 開閉をまたぐ操作と状態 | XCUITestと`XCUIHinge` | 毎PR（対象を限定） |
| L4 監査 | アクセシビリティ | `performAccessibilityAudit` | 毎PRまたは夜間 |
| L5 手動 | ポーズ、Split View、違和感 | Device Hub | リリース前 |
| L6 実機 | カメラ、到達性、性能、熱 | 実機 | リリース前 |

### 7-1. テスト条件の組み合わせ

全組み合わせは数が膨らみます。まず次の軸を定義し、ペアワイズ法（＝2軸の組を一通り網羅する削減手法）で絞ります。

| 軸 | 値 |
|---|---|
| ポーズ | 閉、半開き、全開 |
| 向き | 縦、横 |
| マルチタスク | 全画面、Split View左、Split View右、PiP併用 |
| 文字サイズ | 標準、アクセシビリティ最大 |
| 言語方向 | 左から右、右から左 |
| 入力 | キーボードなし、あり |

### 7-2. 優先して固定する高リスクケース

| ID | 前提 | 操作 | 期待結果 |
|---|---|---|---|
| T01 | 閉じて詳細画面を表示 | 開く | 同じ項目の詳細が表示される |
| T02 | 全開でフォームに入力中 | 閉じる | 入力内容が残る |
| T03 | シートを表示中 | 半開きにする | シートの操作部品が押せる |
| T04 | 全開で下部に独自ボタン | 半開きにする | ボタンが折り目に重ならない |
| T05 | Split Viewの左側 | バーを操作する | 左端のバーに本文が隠れない |
| T06 | 通信の読み込み中 | 開閉を繰り返す | リクエストが重複しない |
| T07 | 右から左の言語 | 閉じた状態で表示 | 本文がバーやカメラに重ならない |

📖 このセクションで登場した用語

- スナップショットテスト: 画面を画像として保存し、次回の結果と比較するテスト
- PiP: 動画などを小窓で重ねて表示する機能

---

## Step 8. 自動テストを実装する

💡 この章では、L1からL4の実装例を示します。

### 8-1. L1 単体テスト

シミュレータの状態に左右されず、境界値を高速に確認できます。

```swift
import Testing
import CoreGraphics
@testable import MyApp

struct DisplacementTests {
    let bounds = CGRect(x: 0, y: 0, width: 900, height: 600)

    @Test("縦の折り目では近い側へ横移動する")
    func verticalFold() {
        let fold = CGRect(x: 430, y: 0, width: 40, height: 600)
        // 左右の距離が異なる位置にする。同距離だと採用理由を検証できないため
        let button = CGRect(x: 430, y: 500, width: 60, height: 44)
        let shift = Displacement.offset(for: button, avoiding: [fold], in: bounds)
        #expect(shift == CGSize(width: 40, height: 0))
    }

    @Test("折り目を避けた先がカメラなら、反対側へ移動する")
    func foldAndCamera() {
        let fold = CGRect(x: 430, y: 0, width: 40, height: 600)
        // 折り目だけなら選ばれる右隣に、カメラを置く
        let camera = CGRect(x: 470, y: 480, width: 80, height: 80)
        let button = CGRect(x: 430, y: 500, width: 60, height: 44)
        let shift = Displacement.offset(for: button, avoiding: [fold, camera], in: bounds)
        #expect(shift == CGSize(width: -60, height: 0))
    }

    @Test("左右だけ、上下だけでは避けられなければ、斜めに移動する")
    func diagonal() {
        // 空いているのは左上のボタン1個分だけ。左へ動かすと下の領域に、上へ動かすと右の領域に重なる
        let narrow = CGRect(x: 0, y: 0, width: 100, height: 108)
        let right = CGRect(x: 60, y: 0, width: 40, height: 108)
        let bottom = CGRect(x: 0, y: 44, width: 100, height: 64)
        let button = CGRect(x: 40, y: 64, width: 60, height: 44)
        let shift = Displacement.offset(for: button, avoiding: [right, bottom], in: narrow)
        #expect(shift == CGSize(width: -40, height: -64))
    }

    @Test("画面からはみ出した位置でも、画面内に戻しながら領域を避ける")
    func overflowingBase() {
        // 高さが足りず、ボタンの本来の位置が上に10はみ出している
        let short = CGRect(x: 0, y: 0, width: 100, height: 50)
        let camera = CGRect(x: 70, y: 0, width: 30, height: 50)
        let button = CGRect(x: 20, y: -10, width: 60, height: 44)
        let shift = Displacement.offset(for: button, avoiding: [camera], in: short)
        #expect(shift == CGSize(width: -10, height: 10))
    }

    @Test("横の折り目では縦移動する")
    func horizontalFold() {
        let fold = CGRect(x: 0, y: 280, width: 900, height: 40)
        let button = CGRect(x: 100, y: 300, width: 60, height: 44)
        let shift = Displacement.offset(for: button, avoiding: [fold], in: bounds)
        #expect(shift == CGSize(width: 0, height: 20))
    }

    @Test("重ならなければ動かさない")
    func noOverlap() {
        let fold = CGRect(x: 430, y: 0, width: 40, height: 600)
        let button = CGRect(x: 10, y: 10, width: 60, height: 44)
        #expect(Displacement.offset(for: button, avoiding: [fold], in: bounds) == .zero)
    }

    @Test("隙間がわずかに狭くても、許容量に収まる中間の位置を見つける")
    func toleratedGap() {
        // 隙間は59.985。どちらの端に揃えても反対側へ0.015重なるが、中間なら両側とも0.0075で、許容量の0.01に収まる
        let left = CGRect(x: 0, y: 0, width: 400, height: 600)
        let right = CGRect(x: 459.985, y: 0, width: 440.015, height: 600)
        let button = CGRect(x: 380, y: 500, width: 60, height: 44)
        let shift = Displacement.offset(for: button, avoiding: [left, right], in: bounds)
        #expect(shift != nil)
    }

    @Test("隙間の不足が許容量の上限ちょうどでも、丸め誤差で見落とさない", arguments: [100.0, 107.3, 400.0, 633.3])
    func toleratedGapAtLimit(gapStart: Double) {
        // 隙間はボタンの幅より0.02だけ狭い。中間に置くと、両側とも許容量の0.01ちょうどになる
        let gapEnd = gapStart + 59.98
        let left = CGRect(x: 0, y: 0, width: gapStart, height: 600)
        let right = CGRect(x: gapEnd, y: 0, width: 900 - gapEnd, height: 600)
        let button = CGRect(x: gapStart - 20, y: 500, width: 60, height: 44)
        #expect(Displacement.offset(for: button, avoiding: [left, right], in: bounds) != nil)
    }

    @Test("避けられる場所がなければ nil を返す")
    func noRoom() {
        // 上下左右のどこにもボタンが入らない大きさにする
        let region = CGRect(x: 20, y: 20, width: 860, height: 560)
        let button = CGRect(x: 420, y: 278, width: 60, height: 44)
        #expect(Displacement.offset(for: button, avoiding: [region], in: bounds) == nil)
    }
}
```

### 8-2. L2 スナップショットテスト

Point-Freeのswift-snapshot-testingは、サイズとトレイトを指定して画像を比較できます。[S14]

```swift
import XCTest
import SwiftUI
import SnapshotTesting
@testable import MyApp

@MainActor
final class LibrarySnapshotTests: XCTestCase {
    func test_代表サイズ() {
        // ポイント寸法はコミュニティ報告値 [S13]。
        // テストの入力にだけ使い、製品コードの分岐には使わない
        let cases: [(name: String, size: CGSize, h: UIUserInterfaceSizeClass)] = [
            ("outer", CGSize(width: 466, height: 678), .compact),
            ("inner", CGSize(width: 951, height: 669), .regular)
        ]

        for c in cases {
            // 寸法だけでは compact と regular が切り替わらないためトレイトも指定する
            let traits = UITraitCollection { t in
                t.horizontalSizeClass = c.h
                t.verticalSizeClass = .regular
            }
            assertSnapshot(
                of: LibraryView(books: Book.fixtures),
                as: .image(layout: .fixed(width: c.size.width, height: c.size.height),
                           traits: traits),
                named: c.name)
        }
    }
}
```

**限界:** この方法は、実際の予約領域、縦並びバー、非対称のセーフエリアを再現しません。これらはL3とL5で確認します。

### 8-3. L3 UIテストで開閉を操作する

Xcode 27.3で、ヒンジ角度を設定できる`XCUIHinge`が追加されました。[S11] [S12] ポイントは次のとおりです。

| 仕様 | 内容 |
|---|---|
| `XCUIDevice.shared.hinge` | ヒンジがない端末では`nil` |
| `angle` | 単位はラジアン。取得と設定が可能 |
| 画面切り替え | 角度の設定で表示画面が切り替わることがある |
| 実機の制約 | 閉じた状態からプログラムで開く操作は未対応で、テストが失敗する。そのため、8-3と8-4のテストはシミュレータだけで実行し、実機ではスキップする |

次のコードの「0が閉、πが全開、π/2が半開き」という対応は、**公式に値の定義を確認できていない仮定**です。手元の環境で確かめてください。

角度を設定しても、画面の切り替えはすぐには終わりません。また、全開から半開きにしても画面の幅は変わりません。そこで、現在のポーズを示す目印を、テストのときだけアプリ側に置きます。

```swift
import SwiftUI

// 画面全体を包むビューに付ける。デプロイ対象が iOS 27.1 未満なら #available で分岐する：
// if #available(iOS 27.1, *) { RootView().background { FoldStateMarker() } } else { RootView() }
// 分割ビューの列の中に置くと、内側画面でもcompactになり、閉じた状態と区別できない
@available(iOS 27.1, *)
struct FoldStateMarker: View {
    @Environment(\.horizontalSizeClass) private var sizeClass

    var body: some View {
        // 通常の利用では置かない。VoiceOverに不要な要素を読ませないため
        if ProcessInfo.processInfo.arguments.contains("-uiTestFoldState") {
            GeometryReader { proxy in
                // 折り目は半開きのときだけ有効になる。閉と全開は、画面の幅の区分で見分ける
                let activeFold = proxy.reservedRegions(kind: .division).first { $0.isActive }
                ZStack(alignment: .topLeading) {
                    Color.clear
                        .accessibilityElement()
                        .accessibilityIdentifier("fold-state")
                        .accessibilityLabel(activeFold != nil ? "half" : sizeClass == .regular ? "open" : "closed")
                    if let fold = activeFold {
                        // T04 でボタンの矩形と直接比べられるよう、有効な折り目の位置と寸法も目印として出す
                        Color.clear
                            .frame(width: fold.frame.width, height: fold.frame.height)
                            .offset(x: fold.frame.minX, y: fold.frame.minY)
                            .accessibilityElement()
                            .accessibilityIdentifier("active-fold")
                    }
                }
                .allowsHitTesting(false)
            }
        }
    }
}
```

テストでは、角度を変えるたびに、目印が目的のポーズに変わるのを待ってから確認します。

```swift
import XCTest

final class DuoPoseUITests: XCTestCase {
    @MainActor
    func test_T01_T02_開閉しても詳細と入力が残る() throws {
        // 実機では、閉じた状態からプログラムで開けず失敗するため、角度を変える前にスキップする
        #if !targetEnvironment(simulator)
        try XCTSkipIf(true, "ヒンジの操作はシミュレータだけで確認する")
        #endif
        // Duo以外の実行先では失敗ではなくスキップにする。
        // 同じテストターゲットを全端末で使えるようにするため
        guard let hinge = XCUIDevice.shared.hinge else {
            throw XCTSkip("ヒンジのない端末")
        }
        continueAfterFailure = false

        let app = XCUIApplication()
        // 通信結果に左右されないよう固定データで起動する
        app.launchArguments = ["-uiTestFixtures", "-uiTestFoldState"]
        app.launch()
        let foldState = app.descendants(matching: .any)["fold-state"]
        XCTAssertTrue(foldState.waitForExistence(timeout: 10))

        hinge.angle = 0
        // 外側画面へ切り替わるのを待つ。待たないと、内側画面のまま操作を始め、
        // その幅を閉じた状態の幅（closedWidth）として記録してしまう
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "closed", timeout: 15), "閉じた状態にならない")
        // 一覧の行（3-1）に付けた識別子で探す。固定データには、idが1の本を必ず入れておく
        let row = app.staticTexts["book.1"]
        XCTAssertTrue(row.waitForExistence(timeout: 10))
        // 開閉後に同じ本かを照合できるよう、一覧で選んだ題名を控える
        let openedTitle = row.label
        row.tap()
        // 詳細側の題名には、一覧の行とは別の識別子を付けておく
        let detailTitle = app.staticTexts["detailTitle"]
        XCTAssertTrue(detailTitle.waitForExistence(timeout: 10))
        XCTAssertEqual(detailTitle.label, openedTitle)
        let field = app.textFields["memoField"]
        XCTAssertTrue(field.waitForExistence(timeout: 10))
        field.tap()
        field.typeText("draft")
        let closedWidth = app.windows.firstMatch.frame.width

        hinge.angle = .pi
        // 実際に広い画面へ移ったことを先に確認する。
        // 切り替わらないまま合格する偽陽性を防ぐため
        let widened = NSPredicate { _, _ in
            app.windows.firstMatch.frame.width > closedWidth
        }
        wait(for: [XCTNSPredicateExpectation(predicate: widened, object: nil)],
             timeout: 15)
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "open", timeout: 15), "全開にならない")

        // 入力の確認だけでは、別の本の詳細に替わっても気付けない
        XCTAssertTrue(detailTitle.waitForExistence(timeout: 5))
        XCTAssertEqual(detailTitle.label, openedTitle)
        XCTAssertEqual(field.value as? String, "draft")

        hinge.angle = .pi / 2
        // 幅は変わらないため、折り目が有効になったことを目印で待つ。
        // 待たないと、全開のままの画面を確かめて合格にしてしまう
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "half", timeout: 15), "半開きにならない")
        // T04: isHittable だけでは折り目との重なりを検出できないため、有効な折り目の矩形と直接比べる
        let saveButton = app.buttons["saveButton"]
        XCTAssertTrue(saveButton.waitForExistence(timeout: 5))
        XCTAssertTrue(saveButton.isHittable)
        let activeFold = app.descendants(matching: .any)["active-fold"]
        XCTAssertTrue(activeFold.waitForExistence(timeout: 5), "有効な折り目領域が取得できない")
        XCTAssertFalse(activeFold.frame.isEmpty, "折り目領域の寸法が空")
        // 端に接するだけの位置を小数の計算誤差で重なりと誤判定しないよう、わずかに縮めて比べる
        XCTAssertFalse(
            saveButton.frame.insetBy(dx: 0.01, dy: 0.01).intersects(activeFold.frame),
            "saveButton が折り目に重なっている: button=\(saveButton.frame), fold=\(activeFold.frame)"
        )
        XCTAssertEqual(field.value as? String, "draft")

        // 失敗調査とレビューのため、画像を結果バンドルに残す
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "half-open"
        shot.lifetime = .keepAlways
        add(shot)

        // T02: 全開で入力してから閉じる。閉じた状態で入れた文字だけでは、
        // 全開での入力が閉じたときに消えても気付けない
        hinge.angle = .pi
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "open", timeout: 15), "全開に戻らない")
        // 入力する前に、開き直しても元の文字が残っていることを確かめる。入力後の値だけでは、ここで消えても気付けない
        XCTAssertEqual(field.value as? String, "draft", "開き直すと入力が失われた")
        field.tap()
        field.typeText("2")
        // カーソルの位置によって文字の入る場所が変わるため、決めた文字列ではなく、入力後の値を控えて比べる
        let openDraft = try XCTUnwrap(field.value as? String)
        XCTAssertNotEqual(openDraft, "draft", "全開での入力が反映されていない")
        hinge.angle = 0
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "closed", timeout: 15), "閉じた状態に戻らない")
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        XCTAssertEqual(field.value as? String, openDraft)
    }
}
```

Xcode 27.3では、Swift TestingでもUIテストを書けるようになりました。[S12] 既存資産との整合を優先して選んでください。

Appiumを使う場合は、XCUITestドライバ12.17.0以降とXcode 27.1以降で、シミュレータのヒンジ角度を操作できます。実機の角度変更は未対応です。[S15]

### 8-4. L4 アクセシビリティ監査

リサイズで起きやすい、文字の切れや小さすぎる操作領域を自動検出します。[S16]

```swift
import XCTest

// CIから -only-testing で指定できるよう、独立したクラスにする
final class DuoAuditUITests: XCTestCase {
    @MainActor
    func test_各ポーズの監査() throws {
        // 実機では、閉じた状態からプログラムで開けず失敗するため、角度を変える前にスキップする
        #if !targetEnvironment(simulator)
        try XCTSkipIf(true, "ヒンジの操作はシミュレータだけで確認する")
        #endif
        guard let hinge = XCUIDevice.shared.hinge else {
            throw XCTSkip("ヒンジのない端末")
        }
        let app = XCUIApplication()
        // 8-3の目印を有効にする。ポーズの切り替わりを待つため
        app.launchArguments = ["-uiTestFoldState"]
        app.launch()
        let foldState = app.descendants(matching: .any)["fold-state"]
        XCTAssertTrue(foldState.waitForExistence(timeout: 10))

        for (name, angle) in [("closed", 0.0), ("half", .pi / 2), ("open", .pi)] {
            hinge.angle = angle
            // どのポーズで失敗したかをレポートで判別できるようにする
            try XCTContext.runActivity(named: name) { _ in
                // 切り替わる前に監査すると、前のポーズの結果を記録してしまう
                guard foldState.wait(for: \.label, toEqual: name, timeout: 15) else {
                    XCTFail("\(name) に切り替わらないため、監査していない")
                    return
                }
                // テスト用の目印への指摘だけを除く
                try app.performAccessibilityAudit {
                    ["fold-state", "active-fold"].contains($0.element?.identifier ?? "")
                }
            }
        }
    }
}
```

Xcode 27.2には、Device HubのDuoでVoiceOverなどが画面内容を伝えられない既知の問題が報告されています。[S13] 読み上げ順の確認は、使用する版の制限事項を確認し、実機も併用してください。

📖 このセクションで登場した用語

- 偽陽性: 本当は確認できていないのに合格になること
- 結果バンドル: ログや画像をまとめた`.xcresult`ファイル

---

## Step 9. 手動テストと実機確認

💡 この章では、自動化で拾いにくい体験の確認方法を扱います。

Device Hub（＝Xcodeのシミュレータ、実機管理画面）でポーズを切り替えます。Optionキーを押しながらスライダーを操作すると、任意の角度にできます。[S10] [S13]

### 9-1. 探索的テストの手順

1. 外側画面で起動し、数階層先まで進みます。
2. シート、キーボード、メニューを順に表示します。
3. **起動したまま**開き、選択、入力、スクロール位置を確認します。
4. 途中の角度で止め、折り目との重なりを見ます。
5. 閉じた状態と開いた状態で回転します。
6. Split Viewで左右それぞれに配置します。
7. 素早く開閉を繰り返し、ちらつきや二重通信を確認します。

静止画の確認だけでは、状態の消失や切り替え中の位置の飛びを見逃します。[S10]

### 9-2. シミュレータと実機の分担

| 確認項目 | シミュレータ | 実機 |
|---|---|---|
| レイアウト、画面切り替え | 可 | 推奨 |
| セーフエリア、縦並びバー | 可 | 推奨 |
| カメラの切り替えと向き | 不可 | 必須 |
| 片手や半開きでの指の届きやすさ | 不可 | 必須 |
| 触覚フィードバック | 不可 | 必須 |
| 性能、メモリ、発熱 | 参考程度 | 必須 |

根拠は[S10]です。

### 9-3. Duoシミュレータがない場合

Device HubのiOSリサイズ可能シミュレータと、macOS 27のiPhoneミラーリングで、compactとregularの切り替えは確認できます。ただしヒンジと折り目は確認できません。[S13]

📖 このセクションで登場した用語

- 探索的テスト: 手順を固定せず、学びながら不具合を探すテスト

---

## Step 10. CIに組み込む

💡 この章では、PRごとの回帰確認の流れを作ります。

CI（＝変更のたびに自動で検証する仕組み）では、速いテストを先に実行し、失敗を早く返します。

```mermaid
flowchart TD
    A[PRを作成] --> B[L1 単体テスト]
    B --> C[L2 スナップショット]
    C --> D[Duoシミュレータを起動]
    D --> E[L3 開閉テストとL4 監査]
    E --> F[結果バンドルを保存]
    F --> G{すべて成功か}
    G -->|はい| H[マージ可能]
    G -->|いいえ| I[画像とログを調査]
    I --> A
```

各段階の意味は次のとおりです。

- L1とL2は短時間で終わるため、先に置きます。
- Duoの起動は時間がかかるため、専用ジョブに分けます。
- 結果の保存は、失敗した場合にも必ず実行します。
- **公開リポジトリでは、まず GitHub ホストランナーを使ってください。self-hosted ランナーを使うなら、非公開リポジトリに限るのが基本です。** GitHub 公式も、self-hosted ランナーを公開リポジトリで使うことはほぼ避けるべきだとしています（[公式の説明](https://docs.github.com/en/actions/reference/security/secure-use)）。誰でもフォークからプルリクエストを送り、ランナーの上で任意のコードを実行できるおそれがあるためです。下の例は、非公開リポジトリで使う前提です。
- **ワークフロー内の `if` 条件だけでは、self-hosted ランナーをフォーク PR のコードから保護できません。** `on: pull_request` は PR 側のブランチにあるワークフロー定義を実行するため、フォーク PR は YAML 自体を編集して `if` 条件を削除できます。下の `unit-snapshot` の `if` 条件は、補助的な絞り込みです（`duo-ui` は `needs: unit-snapshot` によりこの条件を引き継ぐため、依存関係を変更する場合に限り `duo-ui` にも同じ `if` 条件を付けてください）。
- **公開リポジトリで self-hosted ランナーがどうしても必要な場合は、ランナーグループで利用元を制限してください。** 専用のランナーグループを作り、対象のリポジトリだけに許可します。さらに「Workflow access」を「Selected workflows」にして、信頼できる ref に固定したワークフロー（例: `your-org/ci/.github/workflows/duo-tests.yml@<コミットの完全な SHA>`）だけを許可します（[公式の手順](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/manage-runners/self-hosted-runners/manage-access)）。このグループを使えるのは、選んだワークフローに直接定義されたジョブだけです。そのため、self-hosted ランナーを使うジョブは、固定した再利用可能ワークフローへ移し、PR 側の YAML からは呼び出すだけにします。フォーク PR を除く `if` 条件も、PR から改変できない、呼び出される側に置きます。ランナーグループは組織の機能で、GitHub Free の組織でも、self-hosted ランナー用のグループを追加で作れます（[GitHub の発表](https://github.blog/changelog/2024-10-17-actions-runner-groups-now-available-for-organizations-on-free-plan)）。公開リポジトリからの利用は既定で無効なので、対象のリポジトリに限って許可します。ワークフロー単位の制限は Enterprise Cloud 版の文書で確認したもので、必要なプランは明記されていません。自分の組織の設定画面で使えるかを先に確かめ、使えなければ、公開リポジトリでは self-hosted ランナーを使わないでください。
- **次の2つは、ランナーへのアクセス制御の代わりになりません。** エフェメラル（使い捨て）ランナーによる隔離は、悪意のあるコードが実行された後の被害を小さくする手段で、実行そのものは防ぎません。GitHub Rulesets の必須ワークフローは、条件を満たさない PR のマージを止めるゲートで、どのワークフローがランナーを使えるかは制限しません。
- また、スキップされたジョブは GitHub の必須チェック上で合格扱いになるため、`unit-snapshot` と `duo-ui` の両方を `needs` に持ち `if: always()` で必ず実行されるゲートジョブ（`adaptive-tests-gate`）を設け、**両方とも `success` のときだけ成功**させます。ブランチ保護やルールセットでは、このゲートジョブだけを必須チェックに設定し、このゲート自体もフォーク PR から改変できない場所（GitHub Rulesets の必須ワークフローやデフォルトブランチ側の信頼されたワークフローなど）に定義してください。
- **フォーク PR では、`adaptive-tests-gate` は設計どおり失敗します。** `if` 条件で `unit-snapshot` がスキップされ、それを `needs` に持つ `duo-ui` もスキップされるため、両方の `success` を求めるゲートは失敗します。設定の誤りではなく、検証していない変更をマージさせないための動作です。フォーク PR の変更は、チームで承認した次のどちらかの経路で検証してください。1つは、メンテナーが差分をレビューしてから本体リポジトリのブランチに取り込み、そのブランチの PR でテストを実行する方法です。もう1つは、GitHub ホストランナーで動く信頼されたワークフローで実行し、その結果をゲートの判定に使う方法です。フォーク PR を通すために、常設の self-hosted ランナーを使うジョブの `if` 条件を緩めないでください。

```yaml
name: adaptive-tests
on: pull_request
jobs:
  unit-snapshot:
    # 補助的な絞り込み。pull_request の YAML はフォーク PR から改変できるため、
    # この if 単独では self-hosted ランナーを保護できない。この例は非公開リポジトリ用で、
    # 公開リポジトリでは GitHub ホストランナーを使う。self-hosted が必要なら、信頼できる ref に
    # 固定したワークフローだけが使えるランナーグループで制限する
    if: github.event.pull_request.head.repo.full_name == github.repository
    runs-on: [self-hosted, macOS, xcode-27-3]
    timeout-minutes: 20
    env:
      # 画像は端末とOSで変わるため、基準画像を作ったシミュレータに合わせる
      DESTINATION: platform=iOS Simulator,name=iPhone 17
    steps:
      - uses: actions/checkout@v4
      - name: Run L1 unit tests
        run: |
          xcodebuild test \
            -scheme MyApp \
            -destination "$DESTINATION" \
            -only-testing:MyAppTests/DisplacementTests \
            -resultBundlePath DisplacementTests.xcresult
      - name: Run L2 snapshot tests
        run: |
          xcodebuild test \
            -scheme MyApp \
            -destination "$DESTINATION" \
            -only-testing:MyAppTests/LibrarySnapshotTests \
            -resultBundlePath LibrarySnapshotTests.xcresult
      - name: Require L1 and L2 results
        # クラス名の誤りで1件も実行されなくても合格にならないよう、結果を確認する
        run: |
          for suite in DisplacementTests LibrarySnapshotTests; do
            xcrun xcresulttool get test-results tests --path "$suite.xcresult" > tests.json
            jq -e --arg suite "$suite/" '
              [.. | objects
                | select(.nodeType? == "Test Case")
                | select((.nodeIdentifier // "") | contains($suite))]
              | length > 0 and all(.[]; .result == "Passed")
            ' tests.json || { echo "$suite did not pass"; exit 1; }
          done
      - uses: actions/upload-artifact@v4
        # 失敗した画像の差分を確認できるよう、常に保存する
        if: always()
        with:
          name: unit-snapshot-results
          path: |
            DisplacementTests.xcresult
            LibrarySnapshotTests.xcresult
  duo-ui:
    # 速いL1とL2が成功した場合だけ、時間のかかるDuoのテストを始める
    needs: unit-snapshot
    # XCUIHinge には Xcode 27.3 が必要。ラベルは自社ランナーに合わせる
    runs-on: [self-hosted, macOS, xcode-27-3]
    timeout-minutes: 45
    steps:
      - uses: actions/checkout@v4
      - name: Run pose tests
        # Duo固有のテストだけを指定する。遅いランタイムの利用を最小にするため
        run: |
          xcodebuild test \
            -scheme MyApp \
            -destination 'platform=iOS Simulator,name=iPhone Duo' \
            -only-testing:MyAppUITests/DuoPoseUITests \
            -only-testing:MyAppUITests/DuoAuditUITests \
            -resultBundlePath Duo.xcresult
      - name: Require L3 and L4 results
        # スキップやクラス名の誤りで実行されなくても合格にならないよう、結果を確認する
        run: |
          xcrun xcresulttool get test-results tests --path Duo.xcresult > tests.json
          for suite in DuoPoseUITests DuoAuditUITests; do
            jq -e --arg suite "$suite/" '
              [.. | objects
                | select(.nodeType? == "Test Case")
                | select((.nodeIdentifier // "") | contains($suite))]
              | length > 0 and all(.[]; .result == "Passed")
            ' tests.json || { echo "$suite did not pass"; exit 1; }
          done
      - uses: actions/upload-artifact@v4
        # 失敗時こそ画像が必要なため常に保存する
        if: always()
        with:
          name: duo-results
          path: Duo.xcresult
  adaptive-tests-gate:
    # unit-snapshot と duo-ui のどちらかが失敗またはスキップされた場合も必ず実行し、
    # 両方が success でなければ失敗させる。必須チェックはこのジョブだけに設定する。
    # マージを止めるゲートであり、ランナーの利用は制限しない。
    # フォークPRから改変されないよう、Rulesets の必須ワークフロー等で定義する
    if: always()
    needs: [unit-snapshot, duo-ui]
    runs-on: ubuntu-latest
    steps:
      - name: Require both jobs to succeed
        env:
          UNIT_RESULT: ${{ needs.unit-snapshot.result }}
          DUO_RESULT: ${{ needs.duo-ui.result }}
        run: |
          if [ "$UNIT_RESULT" != "success" ] || [ "$DUO_RESULT" != "success" ]; then
            echo "Required jobs did not succeed: unit-snapshot=$UNIT_RESULT, duo-ui=$DUO_RESULT"
            exit 1
          fi
```

| 不安定さの原因 | 対策 | 根拠 |
|---|---|---|
| 初回起動に数分かかる | 事前に起動するステップを分ける | [S13] |
| 起動直後の画像が黒い | 表示の準備を待ってから検証する | [S13] |
| Duo用ランタイムがない | ランナーに事前導入する | [S13] |
| `sleep`に依存した待機 | 条件を指定した待機に置き換える | 一般的な実践 |
| コマンドで開閉できない | `simctl`ではなくUIテストから操作する | [S13] |

📖 このセクションで登場した用語

- ランナー: CIの処理を実行するマシン
- フレーキー: コードが同じでも成功と失敗が揺れるテストの状態

---

## 付録A. 完了の定義

| 分類 | 完了条件 |
|---|---|
| ビルド | iOS 27.1以降のSDKでビルドし、UISceneに対応している |
| 依存の除去 | レイアウト目的の端末、向き、画面寸法の判定がない |
| 表示 | 全ポーズとSplit Viewの左右で、主要操作に到達できる |
| 状態 | 開閉の前後で選択、入力、履歴が保たれる |
| 折り目 | 独自の操作部品が有効な予約領域に重ならない |
| 後方互換 | 27.1未満でも`#available`の代替表示で全機能を使える |
| 自動化 | L1からL4がCIで成功する |
| 実機 | カメラ、到達性、性能を確認済み |
| ストア | Duo用スクリーンショットを用意している |

## 付録B. よくある失敗

| 症状 | 主な原因 | 対処 |
|---|---|---|
| 開くと中央に余白付きで表示 | 古いSDKでビルド | SDKを更新 |
| 開閉後にレイアウトが古い | 寸法を一度だけ取得 | レイアウト処理内で再取得 |
| 内側でiPad専用機能が出る | regular幅をiPadと判定 | 必要な能力を直接確認 |
| ツールバー項目が消える | 記号がない、独自ビュー | タイトルと記号を指定 |
| 全開でもボタンがずれる | `isActive`未確認 | 有効な領域だけ参照 |
| 避ける距離が大きすぎる | 余白の二重加算 | `frame`に余白が含まれる |
| 入力が消える | 分岐でビューを再生成 | 状態を上位へ移動 |

---

## 付録C. 参考資料

2026年12月27日までに参照した情報です。APIと制限事項は更新されるため、実装時は最新版を確認してください。

### Apple公式

| ID | 資料 | URL |
|---|---|---|
| S1 | HIG: Designing for iPhone Duo | <https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo> |
| S1 日本語 | iPhone Duo向けのデザイン | <https://developer.apple.com/jp/design/human-interface-guidelines/designing-for-iphone-duo> |
| S2 | Preparing your app for iPhone Duo | <https://developer.apple.com/documentation/technologyoverviews/preparing-your-app-for-iphone-duo> |
| S3 | Developer Forums: iPhone Duo Group Labまとめ | <https://developer.apple.com/forums/thread/847644> |
| S4 | WWDC26: Modernize your UIKit app | <https://developer.apple.com/videos/play/wwdc2026/278/> |
| S5 | TN3192: UIRequiresFullScreenからの移行 | <https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key> |
| S6 | TN3208: 起動画面の要件 | <https://developer.apple.com/documentation/technotes/tn3208-preparing-your-apps-launch-screen-to-meet-app-store-requirements> |
| S7 | UIViewReservedRegion | <https://developer.apple.com/documentation/uikit/uiviewreservedregion> |
| S8 | reservedRegionsOfKind:options: | <https://developer.apple.com/documentation/uikit/uiview/reservedregionsofkind:options:> |
| S9 | スクリーンショット仕様 | <https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications> |
| S11 | XCUIHinge | <https://developer.apple.com/documentation/xcuiautomation/xcuihinge> |
| S16 | WWDC23: アクセシビリティ監査 | <https://developer.apple.com/videos/play/wwdc2023/10035/> |

補足: S6はS5とコミュニティ記事内の参照から、S9はS13などの記事の引用から確認しており、本文ページは直接開いていません。S16は基準日の調査で再取得しておらず、既知の情報に基づきます。

### 国際的な開発者、コミュニティ

| ID | 著者、提供元 | 資料 | URL |
|---|---|---|---|
| S10 | Antoine van der Lee（SwiftLee） | iPhone Duo Simulator: Testing and optimizing your SwiftUI app | <https://www.avanderlee.com/swiftui/iphone-duo-simulator/> |
| S12 | Sanniv Khare | Xcode 27.3のXCUIHingeとUIテスト | <https://www.ideaxecution.com/xcode-27-3-beta-aea-xcuihinge-ui-tests/> |
| S13 | Autosana | iPhone Duo Simulator: Testing both Postures on Every PR（テスト製品の提供元） | <https://autosana.ai/blogs/iphone-duo-simulator> |
| S14 | Point-Free | swift-snapshot-testing | <https://github.com/pointfreeco/swift-snapshot-testing> |
| S15 | Appiumプロジェクト | iPhone Duo Automation | <https://appium.github.io/appium-xcuitest-driver/12.22/guides/duo/> |
| 参考 | Khoa Pham（onmyway133） | How to adapt layout for iPhone Duo | <https://onmyway133.com/posts/how-to-adapt-layout-for-iphone-duo/> |
| 参考 | d-date | iphone-duo-skill | <https://github.com/d-date/iphone-duo-skill> |

掲載コードは説明用の例で、この文書の作成時にXcodeでのビルドと実行はしていません。
