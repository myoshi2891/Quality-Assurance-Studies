# iOSアダプティブ対応とテスト 初学者向け完全ガイド（iPhone Duo対応）

(最終更新日: 2027-01-02)

> 情報基準日：2026年12月26日
> 対象読者：SwiftUIやUIKitを学び始めたエンジニア、QAエンジニア
> 本文の `[S1]` などは、末尾の「参考資料」の番号です。

## 目次

1. アダプティブ対応とは
2. iPhone Duoを理解する
3. 開発環境を整える
4. STEP 1：固定値と決めつけをなくす
5. STEP 2：サイズクラスでレイアウトを切り替える
6. STEP 3：標準コンテナを使う
7. STEP 4：セーフエリアと折り目に対応する
8. STEP 5：デザイン面の確認
9. テスト戦略
10. 手動テスト
11. 自動テスト
12. CI、チェックリスト、よくある失敗
13. 参考資料

---

## 1. アダプティブ対応とは

💡 この章では「何を目指すのか」を説明します。

**アダプティブ対応**（＝使える画面の広さや状況に合わせて、アプリが自分で見た目を調整すること）は、水にたとえると分かりやすいです。水はコップにも皿にも、器の形に合わせて収まります。アプリの画面も同じように、器（ウィンドウ）に合わせて形を変えます。

重要になった理由は、iPhoneアプリの画面サイズが固定ではなくなったからです。

| 場面 | 起きること |
|---|---|
| iPhoneミラーリング（Mac）、iPad上 | iOS 27からiPhoneアプリの大きさを自由に変えられる `[S3]` |
| iPhone Duo | 開閉で外側と内側の画面が切り替わる `[S2]` |
| Split View（＝2つのアプリを並べる表示） | アプリの使える幅が狭くなる `[S2]` |

覚える原則は1つです。**「どの端末か」ではなく「今どれだけ広いか」で判断します。**

📖 用語

- ウィンドウ：アプリが描画できる領域
- iPhoneミラーリング：MacからiPhoneを操作する機能

---

## 2. iPhone Duoを理解する

💡 この章では、折りたたみiPhoneの状態を整理します。

iPhone Duoは外側と内側の2つのディスプレイを持ちます。2026年10月23日に発売され、iOS 27.1で登場したと報じられています `[S10]`。

### 2.1 サイズクラス

**サイズクラス**（＝横と縦の広さを `compact`（狭い）と `regular`（広い）の2段階で表す指標）は次のとおりです `[S2]`。

| 状態 | 横 | 縦 |
|---|---|---|
| 外側ディスプレイ・縦向き | compact | regular |
| 外側ディスプレイ・横向き | compact | compact |
| 内側ディスプレイ | regular | regular |

内側をSplit Viewにした場合などは、決めつけずに実際の値で確認してください。

### 2.2 状態の変化

次の図は、利用者の操作による状態の移り変わりを表します。上から読んでください。

```mermaid
flowchart TD
    CLOSED["閉じた状態 外側画面を使う"] --> PARTIAL["半開き 折り目が有効になる"]
    PARTIAL --> OPEN["全開 内側画面を広く使う"]
    OPEN --> SPLIT["Split View 2アプリを並べる"]
    OPEN --> PARTIAL
    PARTIAL --> CLOSED
    SPLIT --> OPEN
```

- 「閉じた状態」：通常のiPhoneに近い使い方です
- 「半開き」：中央の折り目を避ける配慮が必要です
- 「全開」：サイドバーなどで多くの情報を見せられます
- 「Split View」：使える幅が減り、余白が左右非対称になることがあります

### 2.3 ビルドするSDKで見え方が変わる

| ビルドに使うSDK | 内側ディスプレイでの見え方 |
|---|---|
| iOS 26以前 | なじみのある大きさと縦横比で表示 `[S2]` |
| iOS 27 | 表示領域が広がる（ステータスバー領域の左まで） `[S2]` |
| iOS 27.1以降 | 画面の端まで使い、標準のバーは縦に並ぶ `[S2]` |

📖 用語

- SDK：アプリを作るための部品と道具のセット
- ステータスバー：時刻や電池残量の表示領域

---

## 3. 開発環境を整える

💡 この章では、テストできる環境を用意します。

| 道具 | できること |
|---|---|
| Xcode 27.1 | iPhone Duoシミュレータが使える `[S2]` |
| Device Hub | 開く、閉じる、回転、折り曲げの操作 `[S2]` |
| リサイズモード | 端をドラッグして任意のサイズを試す `[S3]` |
| Xcode 27.3 | UIテストでヒンジ角度を設定、Duoのプレビュー対応 `[S5]` |

手順は次のとおりです。

1. Xcode 27.3をインストールします（macOS Tahoe 26.6以降が必要です `[S5]`）。
2. 必要に応じて Settings の Components から、iPhone Duo用のランタイム（＝シミュレータで動くOS本体）を追加します。
3. 実行先に iPhone Duo を選んで実行します。
4. Device Hub下部のボタンで開閉します。Optionキーを押すと、角度を調整するスライダーが出ます `[S7]`。

Xcodeには **App Resizability** というAI向けスキル（＝対応作業を支援する手順集）もあります `[S2]`。提案は必ず自分で確認してください。

📖 用語

- Device Hub：Xcode 27で導入された、シミュレータと実機をまとめて扱う画面
- ヒンジ：折り曲げる軸の部分

---

## 4. STEP 1：固定値と決めつけをなくす

💡 この章では、崩れの原因になる書き方を直します。

### 4.1 避ける書き方

| 避ける | 理由 | 代わりに使う |
|---|---|---|
| `UIScreen.main.bounds` | 画面が2つあると、どれを指すか曖昧になる `[S2]` | 親ビューのサイズ、sceneのbounds |
| `userInterfaceIdiom` で分岐 | 端末の種類は広さを表さない `[S2]` | サイズクラス |
| 画面の向きで分岐 | 内側画面は対応向きの指定どおりにならない `[S2]` | サイズクラス |
| 幅を `393` などで固定 | 別の画面で切れたり余ったりする | `maxWidth`、柔軟なレイアウト |
| 左右の余白が同じと仮定 | Duoは左右非対称になりやすい `[S2]` | 左右を別々に扱う |

次のコマンドで、怪しい箇所を探せます。

```bash
# 直す候補を洗い出す。ヒットしても全部が誤りではないため、1件ずつ目で確認する
grep -rnE "UIScreen\.main|userInterfaceIdiom|interfaceOrientation" --include="*.swift" .
```

### 4.2 修正例

```swift
import SwiftUI

struct BannerView: View {
    var body: some View {
        Image("banner")
            .resizable()                    // 付けないと元の画像サイズで固定される
            .scaledToFit()                  // 縦横比を保ち、ゆがみを防ぐ
            .frame(maxWidth: 600)           // 広い画面で大きくなりすぎるのを防ぐ
            .frame(maxWidth: .infinity)     // 上限を保ったまま中央に配置する
            .padding(.horizontal)           // 端に張り付かないようにする
    }
}
```

📖 用語

- scene：アプリの画面1枚分を管理する単位
- idiom：iPhoneかiPadかといった端末の分類

---

## 5. STEP 2：サイズクラスでレイアウトを切り替える

💡 この章では、狭いときは縦、広いときは横に並べます。

次の図は、並べ方を決める流れです。

```mermaid
flowchart TD
    START["画面を描く"] --> CHECK{"横のサイズクラスは regular か"}
    CHECK -->|はい| WIDE["横並びで表示"]
    CHECK -->|いいえ| NARROW["縦並びで表示"]
```

- 「画面を描く」：サイズが変わるたびにここから再評価されます
- ひし形：`horizontalSizeClass` を調べます
- 「横並び」「縦並び」：同じ部品の置き方だけを変えます

### 5.1 SwiftUI

```swift
struct ProfileView: View {
    // システムが渡す値を読む。値が変わると画面が自動で描き直される
    @Environment(\.horizontalSizeClass) private var sizeClass
    @State private var memo = ""

    var body: some View {
        // AnyLayoutを使う理由：if文でHStackとVStackを作り分けると
        // 中の部品が別物とみなされ、入力中の状態が失われることがある
        let layout = sizeClass == .regular
            ? AnyLayout(HStackLayout(alignment: .top, spacing: 24))
            : AnyLayout(VStackLayout(spacing: 16))

        layout {
            Image(systemName: "person.circle")
                .font(.system(size: 80))
            TextField("メモ", text: $memo)
                .textFieldStyle(.roundedBorder)
        }
        .padding()
    }
}
```

### 5.2 列数は幅から計算する

計算を画面から切り離すと、第11章で単体テストできます。

```swift
/// 使える幅から列数を決める
func columnCount(for width: CGFloat, minItemWidth: CGFloat = 160) -> Int {
    // 最初のレイアウトで幅が0になることがあるため、最低1列を保証する
    // 最小幅も確かめる。0以下や非数では、列数を計算できないため
    guard width.isFinite, width > 0,
          minItemWidth.isFinite, minItemWidth > 0 else { return 1 }
    // 最小幅が極端に小さいと、割った結果が無限大になったりIntの範囲を超えたりし、Int(...)では異常終了する
    // Int(exactly:)は、変換できない値ならnilを返す。小数もnilになるため、先に切り捨てる
    return max(1, Int(exactly: (width / minItemWidth).rounded(.down)) ?? 1)
}
```

単純なグリッドなら、自分で計算せず次の書き方で足ります。

```swift
// .adaptiveは「最小幅を守りながら、入るだけ並べる」指定
LazyVGrid(columns: [GridItem(.adaptive(minimum: 160))]) {
    ForEach(1...20, id: \.self) { Text("商品 \($0)") }
}
```

### 5.3 UIKit

```swift
final class ProfileViewController: UIViewController {
    private let stack = UIStackView()

    override func viewDidLoad() {
        super.viewDidLoad()
        view.addSubview(stack)
        stack.translatesAutoresizingMaskIntoConstraints = false
        // safeAreaLayoutGuideに合わせる理由：カメラやバーに隠れないようにするため
        let guide = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: guide.topAnchor),
            stack.leadingAnchor.constraint(equalTo: guide.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: guide.trailingAnchor)
        ])
        updateAxis()

        // サイズクラスが変わったときだけ呼ばれるよう登録する（iOS 17以降）
        registerForTraitChanges([UITraitHorizontalSizeClass.self]) { (vc: ProfileViewController, _) in
            vc.updateAxis()
        }
    }

    private func updateAxis() {
        stack.axis = traitCollection.horizontalSizeClass == .regular ? .horizontal : .vertical
    }
}
```

📖 用語

- `@Environment`：システムや親ビューが配る値を受け取る仕組み
- AnyLayout：中身を保ったまま並べ方だけを差し替える型
- Trait（トレイト）：サイズクラスや文字サイズなど、表示環境の情報

---

## 6. STEP 3：標準コンテナを使う

💡 この章では、システムに任せて対応範囲を広げます。

標準の部品は、開閉や向きの変化にまとめて対応します `[S2]`。

| 部品 | 自動で行うこと |
|---|---|
| `NavigationSplitView` / `UISplitViewController` | 狭いと1列、広いと複数列 `[S2]` |
| `TabView` / `UITabBarController` | 状況に応じて縦配置 `[S2]` |
| シート、ポップオーバー、アラート | 状態に合わせて表示位置を調整 `[S2]` |

```swift
struct NotesView: View {
    // 選択状態を画面の外側で持つ理由：開閉で列の構成が変わっても選択を残すため
    @State private var selected: Int?

    var body: some View {
        NavigationSplitView {
            List(1...10, id: \.self, selection: $selected) { number in
                Text("ノート \(number)")
                    .accessibilityIdentifier("note-\(number)") // UIテストの目印
            }
            .navigationTitle("一覧")
        } detail: {
            if let selected {
                Text("ノート \(selected) の本文")
                    .accessibilityIdentifier("detail-title")
            } else {
                Text("ノートを選んでください")
            }
        }
    }
}
```

内側画面でタブをサイドバーにしたい場合は、次の指定を使います `[S2]`。

```swift
// defaultTabBarPlacement は iOS 27.0以降のAPI。デプロイ対象がそれより古い場合は #available で分岐する
TabView { /* タブの中身 */ }
    .tabViewStyle(.sidebarAdaptable) // 下の指定は、この形式のタブに対して働く
    .defaultTabBarPlacement(.sidebar)
```

ツールバーのボタンには、**タイトルとアイコンの両方**を付けます。タイトルは読み上げやオーバーフローメニュー（＝入りきらない項目をまとめたメニュー）で使われます `[S7]`。

```swift
Button("書き出す", systemImage: "square.and.arrow.up") { export() }
```

📖 用語

- コンテナ：他の部品を入れて配置を管理する部品

---

## 7. STEP 4：セーフエリアと折り目に対応する

💡 この章では、大事な操作が隠れないようにします。

### 7.1 セーフエリア

**セーフエリア**（＝カメラやバーに隠されない安全な領域）には、次の使い分けがあります `[S2]`。

| 要素 | 置き方 |
|---|---|
| ボタンや文章 | セーフエリアの内側 |
| 背景画像や色 | 端まで広げてよい |

```swift
ZStack {
    Color.indigo.ignoresSafeArea()   // 背景だけを端まで広げる
    Button("開始") { }               // 操作部品は安全な領域に残る
        .buttonStyle(.borderedProminent)
}
```

UIKitで手計算する場合は、左右を別々に扱います。

```swift
// 誤り：左右の余白が同じという前提
let wrong = view.bounds.width - view.safeAreaInsets.left * 2
// 正しい：四辺の余白をそれぞれ反映する
let correct = view.bounds.inset(by: view.safeAreaInsets).width
```

### 7.2 ArrangementView（iOS 27.1以降）

2つの領域を持つ独自画面で使います。動画とプレイリストのような組み合わせが例です `[S7]`。

```swift
struct PlayerScreen: View {
    var body: some View {
        if #available(iOS 27.1, *) {
            ArrangementView {
                Color.black                      // 主役：動画
            } secondary: {
                List(1...10, id: \.self) { Text("動画 \($0)") }  // 補助：一覧
            }
            .arrangementViewStyle(.split)        // 互いに重ねずに分ける
        } else {
            VStack {                             // 古いOSでも両方使えるようにする
                Color.black.aspectRatio(16 / 9, contentMode: .fit)
                List(1...10, id: \.self) { Text("動画 \($0)") }
            }
        }
    }
}
```

### 7.3 予約領域（reserved region）

**予約領域**（＝折り目やカメラがあり、避けたい場所）は、独自描画のときに調べます `[S7]`。

| 種類 | 例 | 対処 |
|---|---|---|
| division（分割） | 半開き時の折り目 | 内容を左右や上下の領域に分ける |
| occlusion（遮蔽） | 内側カメラ | 重要な操作を重ねない |

```swift
GeometryReader { proxy in
    // iOS 27.1以降のAPI。実際に使う場合は #available で囲む
    // 折り目もカメラも、無効なときは避ける必要がないため、有効な領域だけを使う
    let folds = proxy.reservedRegions(kind: .division).filter { $0.isActive }
    let cameras = proxy.reservedRegions(kind: .occlusion).filter { $0.isActive }
    // CustomCanvasは自作の描画ビュー。折り目では内容を分け、カメラには重要な操作を重ねない
    CustomCanvas(foldFrames: folds.map(\.frame), cameraFrames: cameras.map(\.frame))
}
```

次の図は、どのAPIを選ぶかの判断順です。

```mermaid
flowchart TD
    A["画面を対応させたい"] --> B{"標準コンテナで実現できるか"}
    B -->|はい| C["標準コンテナを使う"]
    B -->|いいえ| D{"主役と補助の2領域か"}
    D -->|はい| E["ArrangementViewを使う"]
    D -->|いいえ| F["予約領域を調べて配置する"]
```

- 最初のひし形：多くの画面は「はい」で完了します
- 2番目のひし形：動画と一覧、編集画面と設定欄などが該当します
- 「予約領域」：ゲームや描画キャンバス向けの方法です

### 7.4 ヒンジ角度の扱い

`onHingeChange` で角度を取得できますが、**演出にだけ使い、レイアウトの決定には使いません** `[S7]`。

📖 用語

- `#available`：OSのバージョンで処理を分ける書き方
- ジオメトリ：ビューの位置や大きさの情報

---

## 8. STEP 5：デザイン面の確認

💡 この章では、UI/UXの観点を整理します。

AppleのHIG（＝Human Interface Guidelines、設計の指針）`[S1]` と合わせて確認してください。下表は、Appleの開発者向け資料と著名開発者の解説に基づく要点です。

| 観点 | 確認すること |
|---|---|
| 連続性 | 開閉しても画面の位置、選択、入力内容が保たれる `[S7]` |
| 一貫性 | 外側と内側で情報の階層がそろっている `[S11]` |
| 操作しやすさ | 半開き状態でも指が届く（実機で確認） `[S7]` |
| 折り目 | ボタンや文章が折り目にかからない `[S4]` |
| バー | 縦に並んでも主要な操作が見える `[S4]` |
| 作り分け | 状態ごとに別アプリのような画面を作らない `[S7]` |

---

## 9. テスト戦略

💡 この章では、何をどの層で確認するかを決めます。

次の図は、速いテストから順に進める流れです。

```mermaid
flowchart TD
    U["単体テスト 列数などの判定"] --> S["スナップショットテスト 見た目の比較"]
    S --> UI["UIテスト 開閉中の状態保持"]
    UI --> M["手動テスト Device Hub"]
    M --> R["実機テスト 触感と性能"]
```

- 「単体テスト」：画面を出さないため高速です
- 「スナップショット」：基準画像との差を検出します
- 「UIテスト」：実際に操作して確認します
- 「手動」「実機」：自動化しにくい感覚的な品質を確認します

| 層 | 見つかる不具合 | 頻度の目安 |
|---|---|---|
| 単体 | 判定や計算の誤り | コミットごと |
| スナップショット | はみ出し、重なり | プルリクエストごと |
| UI | 状態の消失、押せないボタン | プルリクエストごと |
| 手動 | 不自然な動き | 画面の追加・変更時 |
| 実機 | 折り目の見え方、発熱 | リリース前 |

---

## 10. 手動テスト

💡 この章では、Device Hubで順番に確認します。

SwiftLeeは、アプリを起動したまま状態を変えて試すことを勧めています。静止画では状態の消失が分からないためです `[S7]`。

### 10.1 基本シナリオ

| ID | 操作 | 期待結果 |
|---|---|---|
| M01 | 閉じた状態で起動し、数階層進んで開く | 同じ画面が表示される |
| M02 | 文章を入力中に開閉する | 入力内容が残る |
| M03 | 一覧を途中までスクロールして開く | 見ていた付近が保たれる |
| M04 | 途中の角度で止める | 操作部品が折り目にかからない |
| M05 | 開閉の各状態で回転する | 切れや重なりがない |
| M06 | Split Viewで左右を入れ替える | 左右どちらでも崩れない `[S2]` |
| M07 | シート、アラート、キーボードを表示して開閉 | 閉じるボタンに届く |
| M08 | リサイズモードで連続的に広げ縮める | 突然の崩れがない |

### 10.2 アクセシビリティ

| 項目 | 確認すること |
|---|---|
| Dynamic Type（＝利用者が文字サイズを変える機能） | 最大サイズで文字が切れない |
| 右から左へ読む言語 | 配置が破綻しない |
| ダークモード | 文字が読める |
| VoiceOver（＝読み上げ機能） | 開閉後も読み上げ順が自然 |

**注意**：Xcode 27.2のリリースノートには、Device Hub内のiPhone DuoではVoiceOverやAccessibility Inspectorが画面内容を伝えられないという既知の問題があります `[S6]`。読み上げは他の端末や実機でも確認してください。

### 10.3 実機が必要な項目

カメラの切り替え、外側画面への撮影表示、指の届きやすさ、触覚、性能と発熱、折り目部分の見え方です `[S7]`。

---

## 11. 自動テスト

💡 この章では、繰り返し確認する作業をコードにします。

### 11.1 単体テスト（Swift Testing）

第5章の `columnCount` を、境界値（＝結果が切り替わる境目の値）で確認します。

```swift
import Testing
@testable import MyApp   // MyAppは自分のモジュール名に置き換える

@Test("幅に応じた列数", arguments: [
    (0.0, 1),     // 初回レイアウトの幅0でも落ちないこと
    (159.0, 1),   // 境目の直前
    (320.0, 2),   // ちょうど2列になる幅
    (951.0, 5)    // 広い画面
])
func columns(width: Double, expected: Int) {
    #expect(columnCount(for: width) == expected)
}

@Test("列数をIntで表せなければ1列にする")
func unrepresentableColumns() {
    #expect(columnCount(for: .greatestFiniteMagnitude) == 1)                    // Intの範囲を超える
    #expect(columnCount(for: 320, minItemWidth: .leastNonzeroMagnitude) == 1)   // 割った結果が無限大になる
}
```

### 11.2 スナップショットテスト

Point-Freeの `swift-snapshot-testing` を使います。サイズクラスを指定して、1台のシミュレータで複数の条件を撮れます `[S9]`。

```swift
import XCTest
import SwiftUI
import SnapshotTesting
@testable import MyApp

@MainActor
final class ProfileSnapshotTests: XCTestCase {
    func testOuterDisplay() {
        // 幅と高さはテストの入力値。アプリ本体には固定値として書かない
        assertSnapshot(
            of: ProfileView(),
            as: .image(
                layout: .fixed(width: 466, height: 678),
                traits: UITraitCollection { $0.horizontalSizeClass = .compact }
            )
        )
    }

    func testInnerDisplay() {
        assertSnapshot(
            of: ProfileView(),
            as: .image(
                layout: .fixed(width: 951, height: 669),
                traits: UITraitCollection { $0.horizontalSizeClass = .regular }
            )
        )
    }
}
```

- 上の寸法は目安です。スクリーンショット仕様のピクセル値（外側1398×2034、内側2007×2853）`[S10]` を3倍表示と仮定して換算しています。
- 初回実行は基準画像を記録して失敗します。画像を目で確認してから再実行します。
- 基準画像は、同じOSと画面倍率のシミュレータで比較します `[S9]`。
- この方法は折り目や縦向きバーを完全には再現しません。UIテストと手動テストで補います。

### 11.3 UIテスト（開閉の自動化）

Xcode 27.3で `XCUIHinge` が追加され、UIテストからヒンジ角度を設定できるようになりました `[S5]`。角度の単位は**ラジアン**（＝πが180度にあたる単位）です `[S8]`。

角度を変えても画面の切り替えはすぐには終わらず、半開きにしても画面の幅は変わりません。また、本文は開閉の前から表示されているため、本文の有無だけでは切り替えの完了を確認できません。閉じた状態・全開・半開きを区別する目印を、テストのときだけアプリ側に置きます。

```swift
import SwiftUI

// 画面全体を包むルートビューに付ける（分割ビューの列の中に置くと、開いていてもcompactになり閉じた状態と区別できない）
// 使い方（デプロイ対象が iOS 27.1 未満なら、#available で分岐しないとビルドできない）：
// if #available(iOS 27.1, *) { NotesView().background { FoldStateMarker() } } else { NotesView() }
@available(iOS 27.1, *)
struct FoldStateMarker: View {
    @Environment(\.horizontalSizeClass) private var sizeClass

    var body: some View {
        // 通常の利用では置かない。VoiceOverに不要な要素を読ませないため
        if ProcessInfo.processInfo.arguments.contains("-uiTestFoldState") {
            GeometryReader { proxy in
                // 折り目は半開きのときだけ有効になる。閉と全開は横のサイズクラスで区別する
                let isFolded = proxy.reservedRegions(kind: .division).contains { $0.isActive }
                Color.clear
                    .accessibilityElement()
                    .accessibilityIdentifier("fold-state")
                    .accessibilityLabel(isFolded ? "folded" : sizeClass == .regular ? "open" : "closed")
            }
        }
    }
}
```

テストでは、角度を変えるたびに画面の変化を待ってから本文を確認します。実機では、閉じた状態からプログラムで開く操作に対応していないため（[解説記事](https://www.ideaxecution.com/xcode-27-3-beta-aea-xcuihinge-ui-tests/)）、このテストはシミュレータだけで実行し、実機ではスキップします。

```swift
import XCTest

final class DuoUITests: XCTestCase {
    @MainActor
    func testSelectionSurvivesUnfolding() throws {
        // 実機では閉じた状態からプログラムで開けないため、角度を変える前にスキップする
        #if !targetEnvironment(simulator)
        try XCTSkipIf(true, "ヒンジの操作はシミュレータだけで確認する")
        #endif
        // ヒンジがない端末ではnilになるため、失敗ではなくスキップにする
        guard let hinge = XCUIDevice.shared.hinge else {
            throw XCTSkip("ヒンジのない端末のため対象外")
        }
        continueAfterFailure = false          // 切り替わらないまま後の確認へ進まない
        // 途中で失敗しても、後のテストに影響しないよう閉じた状態へ戻す
        addTeardownBlock { @MainActor in XCUIDevice.shared.hinge?.angle = 0 }
        hinge.angle = 0                       // 開始状態をそろえる（閉じる）

        let app = XCUIApplication()
        app.launchArguments = ["-uiTestFoldState"]
        app.launch()

        let foldState = app.descendants(matching: .any)["fold-state"]
        XCTAssertTrue(foldState.waitForExistence(timeout: 5))
        // 外側画面（閉じた状態）へ切り替わるのを待ってからノートを選び、closedWidth を記録する
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "closed", timeout: 15), "閉じた状態にならない")

        let note = app.staticTexts["note-3"]
        XCTAssertTrue(note.waitForExistence(timeout: 5))
        note.tap()

        let detail = app.staticTexts["detail-title"]
        XCTAssertTrue(detail.waitForExistence(timeout: 5))
        let window = app.windows.firstMatch
        let closedWidth = window.frame.width

        hinge.angle = .pi                     // 全開
        // 内側画面へ移ると幅が広がる。移る前の本文を見て合格するのを防ぐ
        let widened = NSPredicate { _, _ in window.frame.width > closedWidth }
        wait(for: [XCTNSPredicateExpectation(predicate: widened, object: nil)], timeout: 15)
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "open", timeout: 15), "全開にならない")
        XCTAssertTrue(detail.waitForExistence(timeout: 5), "開くと選択が失われた")
        XCTAssertTrue(detail.label.contains("3"))

        hinge.angle = .pi / 2                 // 半開き
        // 幅は変わらないので、折り目が有効になったことを目印で待つ
        XCTAssertTrue(foldState.wait(for: \.label, toEqual: "folded", timeout: 15), "半開きにならない")
        XCTAssertTrue(detail.label.contains("3"))
        XCTAssertTrue(detail.isHittable, "半開きで本文が隠れている")
    }
}
```

Xcode 27.1と27.2には、XCTestから開閉する公式APIがありませんでした。古いXcodeを使うCIでは、閉じた状態だけが自動テストされる点に注意してください。

`isHittable` は「押せる位置にあるか」の確認です。折り目との重なりをすべて検出するものではありません。

### 11.4 アクセシビリティ監査

```swift
@MainActor
func testAccessibility() throws {
    let app = XCUIApplication()
    app.launch()
    // 文字切れや小さすぎる操作領域などを自動で指摘する（iOS 17以降）
    try app.performAccessibilityAudit()
}
```

---

## 12. CI、チェックリスト、よくある失敗

### 12.1 CIでの実行

**CI**（＝コードを変更するたびに自動でビルドとテストを行う仕組み）では、実行先を分けます。

```bash
# 通常のiPhone。端末名は xcrun simctl list devices で確認して合わせる
xcodebuild test -scheme MyApp -destination 'platform=iOS Simulator,name=iPhone 18 Pro'

# 開閉テストを含むDuo
xcodebuild test -scheme MyApp -destination 'platform=iOS Simulator,name=iPhone Duo'
```

### 12.2 テストマトリクス

| 条件 | 標準iPhone | Duo閉 | Duo半開き | Duo全開 | iPad・リサイズ |
|---|---|---|---|---|---|
| 起動と主要操作 | 必須 | 必須 | 必須 | 必須 | 必須 |
| 回転 | 必須 | 必須 | 推奨 | 必須 | 推奨 |
| 最大文字サイズ | 必須 | 必須 | 推奨 | 推奨 | 推奨 |
| 状態保持 | 推奨 | 必須 | 必須 | 必須 | 必須 |

### 12.3 リリース前チェックリスト

- [ ] `UIScreen.main` によるレイアウト計算がない
- [ ] 端末の種類や向きで分岐していない
- [ ] サイズクラスと標準コンテナを使っている
- [ ] 左右のセーフエリアを別々に扱っている
- [ ] 開閉しても入力と選択が残る
- [ ] 折り目とカメラに重要な操作が重ならない
- [ ] iOS 27.1未満向けの代替表示がある
- [ ] 実機で確認した

App Store向けには、2027年4月から、iOS 27.1 SDK以降を使うアプリにiPhone Duoのスクリーンショットが必須になると整理されています `[S10]`。提出前にApp Store Connectの最新要件を確認してください。

### 12.4 よくある失敗

| 症状 | 主な原因 | 対処 |
|---|---|---|
| 開くと入力が消える | 条件分岐でビューが作り直される | AnyLayout、状態を上位で保持 |
| 端が欠ける | 固定幅、左右対称の仮定 | 柔軟な指定、四辺を反映 |
| 広い画面が間延びする | 1列のまま引き伸ばし | 最大幅、複数列 |
| ボタンが縦バーに入らない | 文字だけの項目 | アイコンとタイトルを指定 |
| CIは成功するのに崩れる | 閉じた状態しか試していない | XCUIHinge、手動テスト |

### 12.5 おすすめの進め方

1. 固定値を検索して直します。
2. 主要画面を標準コンテナに置き換えます。
3. リサイズモードで確認します。
4. iPhone Duoシミュレータで第10章を実施します。
5. 不具合が出た箇所から自動テストを追加します。
6. 必要な画面だけに折りたたみ専用APIを使います。

---

## 13. 参考資料

### 一次情報（Apple）

| 番号 | 資料 | URL |
|---|---|---|
| S1 | HIG: Designing for iPhone Duo | <https://developer.apple.com/jp/design/human-interface-guidelines/designing-for-iphone-duo> |
| S2 | Tech Talk: Prepare your app for iPhone Duo | <https://developer.apple.com/videos/play/tech-talks/111461/> |
| S3 | WWDC26: Modernize your UIKit app | <https://developer.apple.com/videos/play/wwdc2026/278/> |
| S4 | Preparing your app for iPhone Duo | <https://developer.apple.com/documentation/technologyoverviews/preparing-your-app-for-iphone-duo> |
| S5 | Xcode 27.3 Release Notes | <https://developer.apple.com/documentation/xcode-release-notes/xcode-27_3-release-notes> |
| S6 | Xcode 27.2 Release Notes | <https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes> |
| S8 | XCUIHinge | <https://developer.apple.com/documentation/xcuiautomation/xcuihinge.md> |

S8はクラスと角度の単位を示す資料です。`XCUIDevice.shared.hinge` の使い方は、次の解説S12も参考にしています。

### 著名な開発者・プロジェクト

| 番号 | 著者 | URL |
|---|---|---|
| S7 | Antoine van der Lee（SwiftLee） | <https://www.avanderlee.com/swiftui/iphone-duo-simulator/> |
| S9 | Point-Free: swift-snapshot-testing | <https://github.com/pointfreeco/swift-snapshot-testing> |
| 追加 | Majid Jabrayilov（Swift with Majid） | <https://swiftwithmajid.com/2026/10/14/adapting-your-app-for-iPhone-duo/> |

### 補足資料（第三者によるまとめ）

| 番号 | 資料 | URL |
|---|---|---|
| S10 | app-store-compliance（提出要件の整理） | <https://github.com/mjmirza/app-store-compliance/discussions/1413> と <https://github.com/mjmirza/app-store-compliance/discussions/1650> |
| S11 | Apple Developer Forums: Group Labのまとめ投稿 | <https://developer.apple.com/forums/thread/847644> |
| S12 | Autosana: iPhone Duo Simulator | <https://autosana.ai/blogs/iphone-duo-simulator> |

### このガイドの限界

- S1のHIG本文はJavaScriptが必要なため、作成時に取得できませんでした。第8章はHIG本文の引用ではありません。
- コード例は、この作成環境（Linux）ではコンパイルも実行もしていません。手元のXcodeで確認してください。
- APIや既知の問題はXcodeの更新で変わります。最新のリリースノートを確認してください。
