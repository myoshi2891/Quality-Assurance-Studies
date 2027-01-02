# Android Zero-Tap Sign-In 対応とテスト 完全ガイド（中級者〜上級者向け）

(最終更新日: 2027-01-02)

| 項目 | 内容 |
|------|------|
| 情報の基準日 | 2026年12月27日 |
| 対象読者 | Android / バックエンド / QA エンジニア（中級〜上級） |
| 主な技術 | Credential Manager の Restore Credentials API、WebAuthn、Backup / Restore |
| 適用開始 | 2027年4月（公式には日付まで公表されていません） |

本文中の `[S1]` などは、末尾の「参考ソース」の番号です。「筆者の推奨」と書いた項目は、公式要件ではなく QA 設計上の提案です。

## 目次

1. 要件と適用範囲
2. 仕組みの全体像
3. 設計判断
4. クライアント実装
5. サーバー実装
6. テスト戦略
7. テスト実行手順
8. テストケースと端末マトリクス
9. リリースと運用
10. 参考ソース

---

## Step 1. 要件と適用範囲

💡 この章では、Google Play が何を求めているのか、自分のアプリが対象なのかを説明します。

### 1.1 一言でいうと

**旧端末でログインしていたユーザーが、新端末でアプリを初めて開いたとき、何もタップせずにログイン済みになること**です。

日常の例えでは、引っ越し先の部屋の鍵が、荷物と一緒に自動で届くようなものです。ユーザーは鍵屋（ログイン画面）に行く必要がありません。

Google は2026年8月26日にこの要件を発表しました [S1] [S2]。ログインが任意でも必須でも、ログイン機能があるアプリは対象です。端末間の直接転送（D2D）と、クラウドバックアップからの復元の両方が範囲に含まれます [S3]。

### 1.2 対象・対象外

| 区分 | 扱い | 補足 |
|------|------|------|
| ログイン機能のあるモバイル / タブレットアプリ | 対象 | Flutter、React Native、外部認証 SDK を使うアプリも含む [S3] |
| ログイン機能のないアプリ | 対象外 | [S3] |
| ゲーム | 現時点は対象外 | 単一アカウント型は対応を強く推奨。専用ガイダンスは2027年予定 [S1] [S3] |
| 恒久的な非公開アプリ、企業向けデバイス管理アプリ | 対象外 | [S3] |
| 金融・医療など厳格な規制があるアプリ | 免除の可能性あり | 多くは Play が自動で適用すると説明されています。自己判断で免除と決めないでください [S3] |
| 2026年9月30日以前に本番導入した Block Store 連携 | 準拠とみなされる | ログイン状態を実際に復元できることが条件 [S3] |
| Wear OS、TV、Auto、XR、ChromeOS | 要件の範囲外 | API も未対応 [S3] [S4] |

**よくある誤解**: Sign in with Google、その他のフェデレーション（＝外部 ID 連携）ログイン、パスキーだけでは要件を満たしません。いずれもユーザーの操作が必要だからです [S3]。

### 1.3 対象判定フロー

対応工数を見積もる前に、対象かどうかを確定します。次の図は判定の流れです。上から下へ読んでください。

```mermaid
flowchart TD
    A["Google Play で配信するアプリ"] --> B{"モバイルまたはタブレット向けか"}
    B -->|いいえ| X["要件の範囲外"]
    B -->|はい| C{"ユーザーログイン機能があるか"}
    C -->|いいえ| X
    C -->|はい| D{"ゲームや企業管理などの対象外区分か"}
    D -->|はい| X
    D -->|いいえ| E{"期限内の Block Store 連携が本番稼働中か"}
    E -->|はい| F["準拠扱い。復元できることを継続テスト"]
    E -->|いいえ| G["Restore Credentials を実装する"]
```

各ノードの意味は次のとおりです。

- ひし形 `B` `C` `D`: フォームファクタ、ログイン有無、対象外区分を順に確認します。
- `E`: 期限は2026年9月30日です。これから Block Store で作っても準拠扱いになりません。
- `G`: 本ガイドの Step 2 以降に進みます。

規制業種の免除は Play 側の判定が関わるため、図に含めていません。Play Console の通知を確認してください。

📖 このセクションで登場した用語

- **Restore Credentials**: 新端末で無操作ログインを実現する Credential Manager の機能
- **D2D（Device-to-Device）**: 端末同士をケーブルや Wi-Fi でつないでデータを移す方式
- **Block Store**: 少量の認証関連データを端末間で引き継ぐ従来の API
- **フォームファクタ**: スマートフォン、タブレット、時計などの端末の形態

---

## Step 2. 仕組みの全体像

💡 この章では、鍵がいつ作られ、どう運ばれ、いつ使われるのかを説明します。

### 2.1 なぜトークンのコピーでは不十分なのか

アクセストークンをバックアップするだけの方法は、設計が単純に見えます。しかし、盗まれた文字列がそのまま使える（ベアラートークン）うえ、端末ごとの失効が難しくなります。

| 方式 | 操作 | 安全性の根拠 | 要件を満たすか |
|------|------|--------------|----------------|
| Sign in with Google / パスキー | 必要 | 強い | 単独では満たさない |
| トークンを Auto Backup でコピー | 不要の場合あり | 文字列を持つ者が使える | 公式の推奨経路ではない |
| Restore Credentials（WebAuthn 検証） | 不要 | 公開鍵と一回限りのチャレンジ | 満たす（推奨） |
| Restore Credentials（`largeBlob` にトークン保存） | 不要 | トークン失効の設計に依存 | 代替。WebAuthn 検証できる場合は非推奨 |

`largeBlob`（＝復元キーに最大16 KiB のデータを添付する WebAuthn 拡張）は、Google Play 開発者サービス 26.43 以上が必要です [S5]。

### 2.2 復元キーの正体

復元キー（restore key）は、WebAuthn（＝公開鍵でログインする Web 標準）の鍵ペアです。

- **秘密鍵**: 端末の Google Play 開発者サービスが管理します。アプリは中身を読めません [S4]。
- **公開鍵**: 自社サーバーに登録します。
- **束縛**: パッケージ名と署名証明書の SHA-256 に結び付きます [S4]。
- **パスキーとの違い**: パスワードマネージャーには表示されず、同期もされません [S4]。

### 2.3 エンドツーエンドの流れ

旧端末で「準備」し、新端末で「受け取って使う」という2段階です。

```mermaid
flowchart TD
    subgraph old["旧端末"]
        A["ユーザーがログイン"] --> B["サーバーから登録オプションを取得"]
        B --> C["復元キーを作成"]
        C --> D["公開鍵をサーバーへ登録"]
    end
    D --> E{"ユーザーの移行方法"}
    E -->|クラウド復元| F["暗号化バックアップから鍵が届く"]
    E -->|端末間転送| G["ケーブルや Wi-Fi で鍵が届く"]
    F --> H["新端末にアプリが復元される"]
    G --> H
    H --> I{"第1段: バックグラウンド復元は成功したか"}
    I -->|はい| J["起動した瞬間にログイン済み"]
    I -->|いいえ| K["第2段: 初回起動時に復元"]
    K --> L{"成功したか"}
    L -->|はい| J
    L -->|いいえ| M["通常のログイン画面"]
```

各ノードの意味は次のとおりです。

- `C` `D`: ログイン直後と、ログイン済みユーザーの次回起動時の両方で実行します [S3] [S5]。
- `I`: `BackupAgent.onRestoreFinished()` で行う、画面を表示しない復元です。
- `K`: 起動 Activity で行う代替経路です。
- `M`: 失敗してもユーザーが操作不能にならないことが必須です。

### 2.4 クラウド復元の前提条件

クラウド経由で鍵を運ぶには、次の3つが揃う必要があります [S4]。

| 条件 | 欠けた場合 |
|------|------------|
| バックアップ用 Google アカウントでログイン | `E2eeUnavailableException` |
| Android バックアップが有効（暗号化登録済み） | 同上 |
| PIN、パターン、パスワードの画面ロック | 同上 |

この例外が出たら、`isCloudBackupEnabled = false` で作り直します。D2D 転送だけは使える状態を保つためです。後から条件が揃ったら、クラウド対応の鍵へ作り直します（4.3）。

📖 このセクションで登場した用語

- **WebAuthn**: パスワードの代わりに公開鍵暗号で認証する Web 標準
- **チャレンジ**: サーバーが毎回発行する使い捨ての乱数。再送攻撃を防ぐ
- **E2EE（エンドツーエンド暗号化）**: 途中のサーバーが中身を読めない暗号化
- **RP（Relying Party）**: 認証を受け付ける側。ここでは自社サーバー

---

## Step 3. 設計判断

💡 この章では、実装前にチームで決める項目を説明します。ここが曖昧だと、テストの期待値も決まりません。

| 決める項目 | 推奨 | 理由 |
|------------|------|------|
| 認証経路 | WebAuthn サーバー検証 | 端末単位で失効できる [S5] |
| `android:allowBackup` | `true`（ポリシーが許す場合） | 第1段の復元と、Studio のクラウド復元テストに必要 [S5] [S6] |
| 複数アカウント | 最後に使った有効アカウント | 1端末1パッケージにつき鍵は1つ。再作成すると上書き [S4] |
| 法人アカウント | 鍵を作らない | IT 管理の再認証が必要なため [S4] |
| ゲストユーザー | 新端末でもゲストのまま | 要件はログイン済み状態の維持が目的 [S3] |
| MFA（多要素認証） | 認可の直前に要求 | API は MFA を扱わない。D2D 復元に追加 MFA は不要という見解 [S3] |
| ログアウト時のサーバー鍵 | TTL（有効期限）を設けるか即時失効 | 旧端末のログアウトと新端末の復元が前後するため [S5] [S7] |

ログアウトで端末の鍵を消しても、クラウドにある鍵のコピーが消えるのは、端末がオンラインで同期した後です [S5]。その前にクラウドから復元すると、古い鍵が新端末に届くことがあります。このとき復元を止められるのは、サーバーだけです。公式は、単一端末の通常ログアウトはアプリのログイン方式で選ぶ（即時失効を優先しないなら TTL）、紛失・盗難の報告、セッションの取り消し、パスワード再設定、全端末ログアウトは即時失効、と案内しています [S5]。

- **即時失効**: 失効がサーバーに届いた後は、古い `credId` が拒否されるので、未ログインのままです。オフラインでのログアウトや通信の失敗で届いていない間は、防げません。送れなかった失効の要求は端末に記録し、届くまで再試行します。
- **TTL**: 期限が切れるまでは、サーバーが古い `credId` を受け入れ、ログアウト後でも自動ログインすることがあります。「ログアウト後は復元されない」と約束する場合は、選べません。

4.3 の `signOut()` は TTL の方針の例なので、失効を依頼しません。即時失効にする場合は、ログアウトの要求を受けたサーバーが、その端末の鍵を失効させるようにします。

`allowBackup` が `false` でも、復元キー自体は転送されます [S3] [S5]。ただし、第1段の復元と、アプリデータの引き継ぎには影響します。

📖 このセクションで登場した用語

- **MFA**: パスワードに加えて別の要素でも本人確認する方式
- **TTL（Time To Live）**: データや鍵が有効な期間
- **認可（Authorization）**: 認証後に「何をしてよいか」を決めること

---

## Step 4. クライアント実装

💡 この章では、テストしやすい構造で実装する方法を説明します。

### 4.1 前提と依存関係

| 項目 | 最低条件 |
|------|----------|
| Android | 9（API 28）以上 [S5] |
| Google Play 開発者サービス | `242200000`（v24.22）以上 [S5] |
| `androidx.credentials` | 1.5.0 以上。安定版は 1.6.0 [S5] [S8] |

古い記事には GMS の最低値を `24220000` と書くものがあります。現行の公式ドキュメントは `242200000` です。

依存関係は安定版を固定し、ビルドの再現性を保ちます。

```kotlin
dependencies {
    // Restore Credentials 本体。alpha版ではなく安定版を使い、挙動の変化を避ける
    implementation("androidx.credentials:credentials:1.6.0")
    // Google Play 開発者サービス側の実装。これが無いと復元キーを扱えない
    implementation("androidx.credentials:credentials-play-services-auth:1.6.0")
}
```

### 4.2 層の分け方

Credential Manager を直接呼ぶコードと、判断ロジックを分けます。判断ロジックを JVM だけで高速にテストできるようにするためです。

```mermaid
flowchart TD
    UI["起動画面の ViewModel"] --> REPO["RestoreKeyRepository"]
    BA["BackupAgent"] --> REPO
    REPO --> GW["CredentialGateway"]
    REPO --> SV["RestoreServer"]
    REPO --> MK["SyncMarker"]
    GW --> CM["Credential Manager"]
```

各ノードの意味は次のとおりです。

- `REPO`: 作成、復元、削除の判断を持ちます。Android に依存しません。
- `GW`: Credential Manager の呼び出しと例外の変換を担当します。
- `SV`: 自社サーバーとの通信です。
- `MK`: 鍵を作成済みか、その鍵がクラウド復元に対応しているか、作成、復元キーの削除、通常の認証状態の削除、ログアウトが未完了かを記録します。

### 4.3 判断ロジック（純 Kotlin）

分岐をここに集めることで、例外やオフラインの条件をテストから自由に作れます。

```kotlin
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

// クラウド暗号化が使えないことを表す自前の例外。Android 型への依存を避けるため
class CloudKeyUnavailableException(cause: Throwable? = null) : Exception(cause)

// Credential Manager の抽象。テストでは偽物に差し替える
interface CredentialGateway {
    suspend fun create(requestJson: String, cloudBackup: Boolean): String
    suspend fun get(requestJson: String): String?   // 鍵が無いのは正常系なので null
    suspend fun clearProviderState()
    suspend fun clearRestoreKey()
}

// keyId は、登録の前に端末で作る推測できない乱数。サーバーは鍵と一緒に保存し、この値で失効する
data class KeyRecord(
    val accountId: String,
    val keyId: String,
    val restored: Boolean = false,  // 旧端末から届いた鍵なら true。旧端末もまだ使っている可能性がある
)

sealed interface VerifyResult {
    data class SignedIn(val session: String, val restoredKey: KeyRecord) : VerifyResult
    data object Rejected : VerifyResult
}

data class SignInResult(val accountId: String, val session: String)

sealed interface AuthResult {
    data class SignedIn(val result: SignInResult) : AuthResult
    // サーバーが認証を確定的に拒否し、deviceKeyIds の失効も行っていない場合だけ返す。
    // 通信断・タイムアウト・応答喪失・5xx など拒否を確認できない失敗は例外を投げ、Rejected にしない
    data object Rejected : AuthResult
}

sealed interface SignInOutcome {
    data class SignedIn(val result: SignInResult) : SignInOutcome
    data object Rejected : SignInOutcome
    data object Cancelled : SignInOutcome
}

// サーバー通信の抽象。通信失敗は例外、恒久的な拒否は Rejected で区別する
interface RestoreServer {
    suspend fun creationOptions(): String  // ログイン中のセッションが必要。無ければ例外
    suspend fun register(responseJson: String, keyId: String)
    // 別アカウント切替時に、置き換え対象の古い鍵だけを即時失効する。何度呼んでも成功する
    // 未登録の keyId も失効済みとして記録し、後から届いた登録を拒否する
    // 通信などに失敗したら例外を投げる。その間、古い鍵は有効なまま残る
    suspend fun revoke(keyIds: List<String>)
    suspend fun requestOptions(): String
    // 復元契約: 復元で受け取った鍵は旧端末と共有しているため、旧端末の鍵が使われなくなるまで
    // restored = true を維持する（verify() と restoreLocked() のどちらがフラグを立てるかに依存しない）
    suspend fun verify(responseJson: String): VerifyResult  // セッションは返すだけで、保存しない
}

// ログイン状態の保存先。currentAccountId()（4.6・4.7）が読む場所と同じにする
interface SessionStore {
    fun currentAccountId(): String?  // ログイン中のアカウント。未ログインなら null
    fun save(accountId: String, session: String)
    fun clear()  // 消せずに残った場合は例外を投げる
}

// 端末に残す目印。バックアップされない場所に置くことが必須
interface SyncMarker {
    fun exists(): Boolean
    fun set()
    fun delete()  // 消せずに残った場合は例外を投げる
}

// ログアウト要求を世代付きで端末に残す目印。バックアップされない場所に置くことが必須
interface SignOutMarker {
    fun isPending(): Boolean
    fun currentGeneration(): String?
    fun request(): String  // 新しい要求世代を発行して永続化し、その世代を返す
    fun clearIfCurrent(generation: String)  // 現在の世代と一致する場合だけ消す。消せずに残った場合は例外を投げる
}

// この端末で扱い、まだ失効させていない鍵の一覧。登録できたか分からない鍵も残す。バックアップされない場所に置く
interface KeyRecordStore {
    fun all(): List<KeyRecord>
    fun add(record: KeyRecord)            // 書き込みを確定してから戻る。保存できなければ例外を投げる
    fun remove(records: List<KeyRecord>)  // 消せずに残った場合は例外を投げる
}

enum class RestoreOutcome { SIGNED_IN, NO_KEY, REJECTED, TRANSIENT_FAILURE }

class RestoreKeyRepository(
    private val gateway: CredentialGateway,
    private val server: RestoreServer,
    private val synced: SyncMarker,        // 鍵の登録が完了した目印
    private val pendingClear: SyncMarker,  // 鍵の削除が終わっていない目印
    private val pendingProviderClear: SyncMarker, // 通常の認証状態の削除が終わっていない目印
    private val signingOut: SignOutMarker, // ログアウト要求を世代付きで記録する目印
    private val cloudBacked: SyncMarker,   // 登録済みの鍵がクラウド復元に対応している目印
    private val replacing: SyncMarker,     // 鍵の作成からサーバー登録までが終わっていない目印
    private val keyRecords: KeyRecordStore, // 後で失効できるように残す、鍵の持ち主と識別子
    private val sessions: SessionStore,
) {
    // 公開する処理は、1つずつ実行する。途中の状態を、別の処理が読んだり上書きしたりしないようにするため
    suspend fun ensureKey(accountId: String) = lock.withLock { ensureKeyLocked(accountId) }

    suspend fun restore(): RestoreOutcome = lock.withLock { restoreLocked() }

    // 鍵を作らないアカウントでログインしたときに使う。通常の認証状態は残し、復元キーだけを消す
    suspend fun dropKey(accountId: String) = lock.withLock { dropKeyLocked(accountId) }

    suspend fun signOut() {
        // ロックを待つ前に新しい要求世代を永続化する。verify() の応答待ちや実行中の signOutLocked() と重なっても、
        // 先の完了が後から始まったログアウト要求の目印を消さないようにするため
        signingOut.request()
        lock.withLock {
            if (signingOut.isPending()) signOutLocked()
        }
    }

    // 途中で終わったログアウトの続きを済ませる。起動時に、保存済みのセッションを使う前に呼ぶ
    suspend fun resumeSignOut() = lock.withLock { if (signingOut.isPending()) signOutLocked() }

    // 手動ログインに使う。端末で作った鍵の keyId 一覧（旧端末と共有する restored 鍵を除く）をログイン要求へ渡し、
    // サーバー側で新しいセッションの発行と同一トランザクション内に他アカウントの鍵を即時失効する。
    // SignedIn のときだけ続けて ensureKey() か dropKey() を呼ぶ
    suspend fun signIn(
        authenticate: suspend (deviceKeyIds: List<String>) -> AuthResult,
    ): SignInOutcome = lock.withLock {
        // 途中で終わったログアウトや、順番待ちの間に始まったログアウトがあれば、それだけを済ませて、ログインは中断する
        // 続けてログインすると、signingOut は消えているので、待っている signOut() が動く前に終了したときに新しいセッションが残る
        if (signingOut.isPending()) {
            signOutLocked()
            return@withLock SignInOutcome.Cancelled
        }
        retryProviderClear()  // 新しいログインの認証状態ができる前に済ませる。失敗してもログインは止めない
        val records = keyRecords.all()
        // 旧端末から届いた鍵（restored = true）は旧端末も使っているため、サーバー失効の対象に含めない
        val revocableKeys = records.filterNot { it.restored }
        val hadPendingClear = pendingClear.exists()
        // authenticate() を呼ぶ前に削除未完了の目印を永続化する。
        // 記録に失敗した場合は認証要求を送らずに中止し、セッションも保存しない。
        // 応答の喪失やプロセス終了が起きても、次の起動で古いセッションや鍵の目印を ensureKey() が信用しないようにするため
        pendingClear.set()
        // 別の失効通信をログイン前に挟まない（失効通信の失敗でログイン自体が失敗するのを避けるため）。
        // サーバーは認証したアカウント以外の deviceKeyIds をセッション発行と同時に即時失効するため、
        // セッション保存の直後にプロセスが終了して ensureKey() が走らなくても、移行先で前のアカウントは復元されない
        val result = when (val auth = authenticate(revocableKeys.map { it.keyId })) {
            is AuthResult.SignedIn -> auth.result
            AuthResult.Rejected -> {
                // サーバーが認証を確定的に拒否し、鍵の失効も行っていない場合だけ pendingClear を戻して既存の鍵を保つ。
                // 通信断や応答喪失など拒否を確認できない失敗は例外を投げ、pendingClear を残したままにする
                if (!hadPendingClear && !signingOut.isPending()) {
                    try {
                        pendingClear.delete()
                    } catch (e: CancellationException) {
                        throw e
                    } catch (e: Exception) {
                        // 消せなくても、次の ensureKey() で安全に作り直される
                    }
                }
                return@withLock if (signingOut.isPending()) SignInOutcome.Cancelled else SignInOutcome.Rejected
            }
        }
        val otherKeys = records.filter { it.accountId != result.accountId }
        val otherOwnedKeys = otherKeys.filterNot { it.restored }
        val otherRestoredKeys = otherKeys.filter { it.restored }
        // サーバー側で失効済みの他アカウント記録を片付ける（失敗してもサーバー失効済みで、次回も再整理できる）
        if (otherOwnedKeys.isNotEmpty()) {
            try {
                keyRecords.remove(otherOwnedKeys)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // 次のログイン済み起動の ensureKey() / dropKey() で再整理する
            }
        }
        // 旧端末と共有する他アカウントの復元鍵はサーバーで失効せず、この端末の鍵だけを削除する。
        // 削除に失敗しても pendingClear が残るため、この端末では前のアカウントを復元しない
        // pendingClear は移行先へ引き継がれないので、この端末から移行した新端末での復元は防げない
        if (otherRestoredKeys.isNotEmpty()) {
            retryClear()
            if (!pendingClear.exists()) {
                try {
                    keyRecords.remove(otherRestoredKeys)
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    // 次のログイン済み起動の ensureKey() / dropKey() で再整理する
                }
            }
        }
        // ログイン要求の応答待ち中にログアウトが始まっていたら、セッションを保存せず中断として返す
        if (signingOut.isPending()) return@withLock SignInOutcome.Cancelled
        sessions.save(result.accountId, result.session)
        // 同一アカウントへの再ログインで元々 pendingClear が無ければ、既存の鍵をそのまま使い続けられるよう目印を戻す
        if (!hadPendingClear && records.isNotEmpty() && otherKeys.isEmpty()) {
            try {
                pendingClear.delete()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // 消せなくても、次の ensureKey() で安全に作り直される
            }
        }
        SignInOutcome.SignedIn(result)
    }

    private suspend fun ensureKeyLocked(accountId: String) {
        if (signingOut.isPending()) return  // ログアウトが始まっていたら、鍵を作らない
        // 順番を待つ間に別のアカウントへ切り替わっていたら中止する。続けると、今のアカウントの鍵を上書きし、失効もしてしまう
        // セッションを変える処理も同じロックを使うので、確認はここで1回すれば足りる
        if (sessions.currentAccountId() != accountId) return
        val otherKeys = keyRecords.all().filter { it.accountId != accountId }
        val otherOwnedKeys = otherKeys.filterNot { it.restored }
        val otherRestoredKeys = otherKeys.filter { it.restored }
        if (otherKeys.isNotEmpty()) {
            // 削除に失敗しても、前のアカウントの鍵でローカル復元しないよう先に記録する
            pendingClear.set()
        }
        // 削除に失敗した古い鍵を先に片付け、ログアウト済みの鍵が残るのを防ぐ
        if (pendingClear.exists()) retryClear()
        // 旧端末と共有する鍵はサーバーで失効せず、端末から削除できた時点で記録だけ外す
        if (!pendingClear.exists() && otherRestoredKeys.isNotEmpty()) {
            keyRecords.remove(otherRestoredKeys)
        }
        // 削除と新しい鍵の作成が両方失敗しても、移行先で前のアカウントが復元されないよう
        // 新しい鍵の作成・登録には依存せず、先にサーバー側で失効する（ログアウト単独では呼ばず TTL 移行を保つ）
        // 旧端末と共有する restored 鍵は失効対象から外し、旧端末の鍵を壊さない
        // 失敗したら例外で中止し、次のログイン済みの起動かログイン直後に再試行する。成功するまで前の鍵は有効なまま残る
        revokeKeys(otherOwnedKeys)
        // 削除か作り直しが未完了、または別アカウントの記録なら、synced を信用せずに作り直す
        val hasKey = synced.exists() &&
            !pendingClear.exists() &&
            !replacing.exists() &&
            keyRecords.all().any { it.accountId == accountId }
        // 毎回の起動で作り直さない。無駄な通信と鍵の上書きを避けるため
        // D2D 専用の鍵なら先へ進み、画面ロックなどの条件が揃ったかを作成の成否で確かめる
        if (hasKey && cloudBacked.exists()) return

        val options = server.creationOptions()
        // 作成は今の鍵を上書きする。登録前に終了しても次の起動で作り直して登録できるよう、先に記録する
        replacing.set()
        var cloudBackup = true
        val response = try {
            gateway.create(options, cloudBackup = true)   // クラウド復元にも対応させる
        } catch (e: CloudKeyUnavailableException) {
            if (hasKey) {
                replacing.delete()  // 条件がまだ揃わず、今の D2D 専用の鍵は上書きされていない
                return
            }
            cloudBackup = false
            gateway.create(options, cloudBackup = false)  // D2D だけでも使えるようにする
        }
        // 古い鍵は上書き済みなので、その削除の記録は登録の前に消す。残したまま登録すると、直後に終了してセッションも切れたときに、
        // 次の起動の restore() が、登録済みの新しい鍵を古い鍵とみなして消してしまう。消せなければ例外で中止し、登録しない
        pendingClear.delete()
        // 旧端末から届いた鍵も上書き済みなので、その記録も登録の前に消す。別アカウントの記録を残したまま登録の応答を失うと、
        // 次の ensureKey() が、登録済みの新しい鍵を古い鍵とみなして消してしまう。続く作成にも失敗すると、端末に鍵が残らない
        keyRecords.remove(keyRecords.all().filter { it.restored })
        val keyId = UUID.randomUUID().toString()
        // 登録の前に保存する。応答が失われたり途中で終了したりしても、登録されたかもしれない鍵を後で失効するため
        // 保存できなければ例外で中止し、失効できない鍵をサーバーに登録しない
        keyRecords.add(KeyRecord(accountId, keyId))
        server.register(response, keyId)
        if (cloudBackup) cloudBacked.set() else cloudBacked.delete()
        synced.set()  // サーバー登録の成功後にのみ立てる。失敗時は次回やり直すため
        replacing.delete()  // ほかの目印より後に消す。先に消すと、途中で終了したときに古い記録を信用してしまう
    }

    private suspend fun restoreLocked(): RestoreOutcome {
        // ログアウト直後の鍵で勝手に再ログインしないようにする
        if (signingOut.isPending()) return RestoreOutcome.NO_KEY
        retryProviderClear()  // 失敗しても復元は止めない。復元キーの削除が終わったかどうかは、次の pendingClear で判断する
        if (pendingClear.exists()) {
            retryClear()  // ログアウト状態の起動でも削除を再試行する
            return RestoreOutcome.NO_KEY
        }
        return try {
            val assertion = gateway.get(server.requestOptions())
                ?: return RestoreOutcome.NO_KEY
            when (val verified = server.verify(assertion)) {
                is VerifyResult.SignedIn -> {
                    // 復元契約: verify() の返却値にかかわらず、復元で得た鍵は restored = true を維持する
                    keyRecords.add(verified.restoredKey.copy(restored = true))
                    // 応答を待つ間にログアウトが始まっていたら、受け取ったセッションを保存せずに捨てる
                    if (signingOut.isPending()) return RestoreOutcome.NO_KEY
                    sessions.save(verified.restoredKey.accountId, verified.session)
                    RestoreOutcome.SIGNED_IN
                }
                VerifyResult.Rejected -> {
                    // 削除に失敗しても、拒否された鍵の目印を信用せずにやり直せるよう先に記録する
                    // 鍵の記録は残す。登録できたか分からない鍵を、後で失効できるようにするため
                    pendingClear.set()
                    clearKey()  // 失効済みの鍵で再試行し続けない。失敗は下の catch で扱う
                    RestoreOutcome.REJECTED
                }
            }
        } catch (e: CancellationException) {
            throw e  // コルーチンの中断は握りつぶさない
        } catch (e: Exception) {
            RestoreOutcome.TRANSIENT_FAILURE  // 鍵か削除未完了の目印が残るので、次の経路で再試行する
        }
    }

    private suspend fun signOutLocked() {
        val generation = signingOut.currentGeneration() ?: return
        // 鍵の削除に失敗しても、次の起動で再試行できるよう先に記録する
        pendingClear.set()
        pendingProviderClear.set()  // 復元キーとは別に記録する。片方の削除だけが失敗しても、残りを再試行できるようにするため
        sessions.clear()  // 先に終わった restore() が保存したセッションも消す
        retryProviderClear()  // プロバイダが無くて失敗しても、復元キーの削除は続ける
        // ログアウト単独ではサーバー即時失効を呼ばない（移行中の新端末をログアウト TTL で救うため）
        // keyRecords も残し、後から別アカウントが有効になったときに古い鍵を失効できるようにする
        retryClear()
        // 処理開始時の世代と一致する場合だけ消す。途中で別の signOut() が始まった場合は目印を残す
        signingOut.clearIfCurrent(generation)
    }

    private suspend fun dropKeyLocked(accountId: String) {
        if (sessions.currentAccountId() != accountId) return  // 理由は ensureKeyLocked() と同じ
        val otherKeys = keyRecords.all().filter { it.accountId != accountId }
        val otherOwnedKeys = otherKeys.filterNot { it.restored }
        val otherRestoredKeys = otherKeys.filter { it.restored }
        pendingClear.set()  // 削除に失敗しても、前のアカウントの鍵で復元しないよう先に記録する
        retryClear()
        // 旧端末と共有する鍵はサーバーで失効せず、端末から削除できた時点で記録だけ外す
        if (!pendingClear.exists() && otherRestoredKeys.isNotEmpty()) {
            keyRecords.remove(otherRestoredKeys)
        }
        // 端末の削除に失敗しても、移行先で前のアカウントが復元されないようサーバー側で失効する
        // 失効に失敗したときの扱いは、ensureKeyLocked() と同じ（旧端末と共有する restored 鍵は除く）
        revokeKeys(otherOwnedKeys)
    }

    private suspend fun revokeKeys(records: List<KeyRecord>) {
        if (records.isEmpty()) return
        server.revoke(records.map { it.keyId })
        keyRecords.remove(records)  // 失効に成功した後で消す。失敗したら例外で中止し、次の起動でやり直す
    }

    // 通常の認証状態の削除が終わっていなければ試す。復元キーには触れない
    private suspend fun retryProviderClear() {
        // ログイン中は消さない。今のログインの認証状態まで消えるため、次のログアウトか、未ログインでの復元・ログインまで待つ
        if (!pendingProviderClear.exists() || sessions.currentAccountId() != null) return
        try {
            gateway.clearProviderState()
            pendingProviderClear.delete()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            // 目印を残し、次のログインか復元の前に再試行する
        }
    }

    private suspend fun retryClear() {
        try {
            clearKey()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            // 目印を残し、次の起動で再試行する
        }
    }

    // 呼ぶ前に pendingClear を立てておく。途中で失敗したら例外を投げ、目印は残る
    private suspend fun clearKey() {
        gateway.clearRestoreKey()
        synced.delete()        // 残すと、次のログインで新しい鍵が作られない
        pendingClear.delete()  // すべて削除できた場合だけ、未完了の目印を消す
    }

    private companion object {
        // BackupAgent と起動画面が別々にインスタンスを作っても、同じプロセスなら同じロックを使う
        val lock = Mutex()
    }
}
```

`signOut()` は、画面遷移でキャンセルされないアプリ全体のスコープから呼びます [S5]。セッションの削除も `signOut()` に任せ、別の場所で先に消さないでください。手動ログインは、`signOut()` が終わってから始めます。途中でプロセスが終了すると `signingOut` が残るので、次の起動で `resumeSignOut()` を呼び、続きを済ませます（4.7 を参照）。

手動ログインは、`signIn()` を通して実行し、セッションもここで保存します。`signIn()` は、認証要求を送る前に `pendingClear` を永続化してから、`KeyRecordStore` に残るこの端末固有の `keyId` 一覧（旧端末と共有する `restored = true` の鍵を除く）をログイン要求へ渡し、サーバー側で新しいセッションの発行と同一トランザクション内に他アカウントの鍵を即時失効します。`pendingClear` の記録に失敗した場合は認証要求を送らずに中止するため、応答の喪失・プロセス終了・記録失敗のいずれが起きても、古いセッションや鍵の目印を `ensureKey()` が信用することはありません。別の失効 API をログイン前に呼ぶ方式では失効通信の失敗でログイン自体が失敗しますが、ログイン要求へ統合すれば、B のセッションが確定した時点で A の端末固有のサーバー鍵はすでに拒否されます。そのため、セッション保存の直後・`ensureKey()` の実行前にアプリが終了し、そのまま端末移行しても、A の端末固有の鍵では復元されません。一方、旧端末から届いた共有鍵（`restored = true`）は、旧端末も使っているためサーバーで失効せず、この端末の鍵だけを削除します。削除に失敗しても `pendingClear` が残るため、この端末では A を復元しません。ただし、`pendingClear` は移行先へ引き継がれないので、この端末から移行した新端末で A が復元されることは防げません（残るリスクは後述します）。別の場所で直接セッションを保存すると、`pendingClear` もサーバー失効も漏れます。`signIn()` が `SignInOutcome.Cancelled`（終わっていないログアウトを先に済ませた場合と、応答待ち中にログアウトが始まった場合）または `SignInOutcome.Rejected`（サーバーが認証を確定的に拒否した場合）を返したときや、例外を投げたときは、セッションは保存されていません。ログイン済みとして進まず、中断または失敗として扱い、やり直せるようにしてください。`authenticate()` は、サーバーが認証を確定的に拒否し `deviceKeyIds` の失効も行っていないと確認できた場合だけ `AuthResult.Rejected` を返します（この場合、`signIn()` は既存の鍵を保つため `pendingClear` を元に戻します）。通信断・タイムアウト・応答喪失・5xx のように拒否を確認できない失敗では例外を投げ、`pendingClear` を残したままにしてください。

また、復元で受け取った鍵は旧端末と共有しているため、`RestoreServer.verify()` と `restoreLocked()` の契約として、旧端末の鍵が使われなくなるまで `restored = true` を維持します。`restoreLocked()` 側でも `restored = true` を必ず設定して記録するため、`verify()` の実装が既定値の `KeyRecord` を返しても、後続の `signIn()` で旧端末の鍵を誤って失効することはありません。

さらに、`signOut()` が重なって呼ばれた場合に、先の完了が後から始まったログアウト要求の目印を消さないよう、`signingOut` には永続的な要求世代（`SignOutMarker`）を持たせます。実行中の `signOutLocked()` は開始時の世代と一致する場合だけ目印を消すため、途中に別の `signOut()` が重なってプロセスが停止しても、後から順番待ちしていた `signIn()` が目印なしでセッションを残すことを防ぎます。

復元キーの削除（`pendingClear`）と、通常の認証状態の削除（`pendingProviderClear`）は、別々に記録します。片方だけが失敗したときに、もう片方の成功で記録が消えないようにするためです。通常の認証状態の削除は、ログインと復元の前に、未ログインのときだけ再試行します。失敗しても、ログインも復元も止めません。復元を止めるのは、古い復元キーが残っているおそれがある `pendingClear` だけです。

`ensureKey()` と `dropKey()` は、ロックを得た後に、引数のアカウントがログイン中のアカウントと同じかを確かめます。`Mutex` は処理を1つずつ実行させますが、呼び出し元が先に読んだアカウント ID が古くなることは防げません。起動画面が A を読んだ後、順番を待つ間に B へ切り替わった場合、確かめずに進めると、B の鍵を別アカウントの鍵として失効してしまいます。

起動画面の `restore()` は未ログインのときだけ動くため、その画面のボタンからログアウトが始まることはありません。重なり得るのは、次の経路です。

- 直前の画面で始めたログアウトがアプリ全体のスコープで続いている間に、起動画面が開き直された場合
- 401 の受信や「全端末ログアウト」の通知など、画面操作なしで始まるログアウト

どちらの経路も、必ず `signOut()` を通します。ほかの経路を追加するときも同じです。`restore()` が `verify()` の応答を待つ間にログアウトが始まると、`signingOut` が先に立つので、応答が成功でもセッションを保存しません。確認の直後に保存した場合も、続けてロックを得た `signOut()` が消します。`ensureKey()` の途中で始まった場合も、`ensureKey()` は `signingOut` を消さないので、`signOut()` がロックを得る前にアプリが終了しても、次の起動で再開できます。どの順番でも、ログアウトが優先されます。

公式ページには、クラウドの条件が揃ったかを事前に調べる API の記載がありません。そのため、D2D 専用の鍵を持つ端末では、`ensureKey()` のたびにクラウド対応での作成を試します。作成に失敗しても、既存の鍵は残ります [S5]。通信が気になる場合は、1日1回などに間引いてください（筆者の推奨）。

一方、作成に成功すると、端末の古い鍵は上書きされます。サーバーに登録する前にアプリが終了すると、端末にはサーバーが知らない鍵だけが残ります。作成の応答も失われるため、次の起動で鍵を作り直して登録します。`replacing` は、この作り直しが必要かを見分ける目印です。`replacing` が残っている間は、間引かずに `ensureKey()` を実行してください。

`pendingClear` は、作成に成功した後、サーバーに登録する前に消します。そのため、登録済みの新しい鍵と `pendingClear` が同時に残ることはありません。旧端末から届いた鍵の記録（`restored = true`）も、同じく登録の前に消します。別アカウントの記録が残ったまま登録の応答を失うと、次の `ensureKey()` が登録済みの新しい鍵を先に消し、続く作成にも失敗したときに、端末に鍵が残らないためです。登録の直後にアプリが終了し、その後セッションが切れても、次の起動の `restore()` は新しい鍵を消さずに、復元に使います。作成に失敗した場合は、古い鍵も `pendingClear` も残るので、これまでどおり削除を再試行し、終わるまで復元しません。

また、端末の `pendingClear` はバックアップされないため、別アカウントへ切り替えた後に「古い鍵の削除」と「新しい鍵の作成」の両方が失敗すると、移行先で前のアカウントが復元される恐れがあります。手動ログイン時は上記のとおり `signIn()` から渡した端末固有の `keyId` をサーバー側でセッション発行と同時に失効します。さらに `ensureKey()` と `dropKey()` でも、新しい鍵の作成や登録の前に、`KeyRecordStore` に残っている他アカウントの端末固有の `keyId`（旧端末と共有する `restored = true` の鍵を除く）の失効をサーバーに依頼します（`signIn()` 後の記録削除失敗や、手動ログイン以外の切替経路への備え）。一方、ログアウト単独の `signOut()` では失効を依頼しないため、ログアウト TTL による移行中の新端末の復元は妨げません。

この失効は、通信断などで失敗することがあります。再試行が成功するまで、前のアカウントの鍵は有効なまま残ります。端末の鍵の削除にも失敗していると、その間に移行した端末では、前のアカウントが復元される恐れがあります。再試行するのは、次にログイン済みで起動したとき（またはログインした直後）の `ensureKey()` か `dropKey()` だけです。未ログインの起動では再試行しません。

旧端末と共有する鍵（`restored = true`）には、別のリスクが残ります。失効の対象から外しているため、サーバーでは有効なままで、再試行しても失効しません。端末の鍵の削除にも、新しい鍵での上書きにも失敗したまま移行すると、前のアカウント A の鍵が新端末へ届き、A が復元される恐れがあります。

この場合を確かめるのが、[テストガイド](android_zero_tap_signin_test_guide.md)の 7.3 節の B-08 です。合格にできるのは、旧端末が A の鍵を使い続けられる状態を保ちながら、新端末での A の復元をサーバー側の仕組みで防げる場合だけです。端末の鍵の削除や `pendingClear` だけでも、B のセッションを新端末へ渡さないだけでも、合格の根拠にはなりません。新旧の端末は同じ `credId` を使うため、`credId` だけでは両者を区別できません。どの仕組みで防ぐかは、このガイドでは未決定です。チームで決めて実装するまで、B-08 は未達として扱ってください。

`keyId` をサーバーではなく端末で作り、登録の前に保存するのは、登録の結果が分からない場合にも失効できるようにするためです。サーバーが登録を終えた後に、応答が届かないこともアプリが終了することもあります。`KeyRecordStore` は `noBackupFilesDir` に置き、`add()` は書き込みが確定してから戻るようにします。

### 4.4 Android 側のアダプター

例外の型変換をここに閉じ込めます。

```kotlin
import android.content.Context
import androidx.credentials.*
import androidx.credentials.exceptions.NoCredentialException
import androidx.credentials.exceptions.restorecredential.E2eeUnavailableException

class AndroidCredentialGateway(private val context: Context) : CredentialGateway {
    // UIを出さないので applicationContext でよく、BackupAgent からも使える
    private val manager = CredentialManager.create(context)

    override suspend fun create(requestJson: String, cloudBackup: Boolean): String = try {
        val request = CreateRestoreCredentialRequest(requestJson, isCloudBackupEnabled = cloudBackup)
        // 戻り値は汎用型なので、登録用 JSON を持つ型へ変換する
        (manager.createCredential(context, request) as CreateRestoreCredentialResponse).responseJson
    } catch (e: E2eeUnavailableException) {
        throw CloudKeyUnavailableException(e)  // 判断ロジックが扱える型にする
    }

    override suspend fun get(requestJson: String): String? = try {
        // 復元用オプションは単独で渡す。他の種類と混ぜると IllegalArgumentException
        val request = GetCredentialRequest(listOf(GetRestoreCredentialOption(requestJson)))
        // RestoreCredential は PublicKeyCredential のサブクラスではないので個別に判定する
        (manager.getCredential(context, request).credential as? RestoreCredential)
            ?.authenticationResponseJson
    } catch (e: NoCredentialException) {
        null  // 初めての端末では普通に起きる
    }

    override suspend fun clearProviderState() {
        manager.clearCredentialState(ClearCredentialStateRequest())
    }

    override suspend fun clearRestoreKey() {
        // 引数なしの呼び出しでは復元キーが消えないため、型を明示する
        manager.clearCredentialState(
            ClearCredentialStateRequest(ClearCredentialStateRequest.TYPE_CLEAR_RESTORE_CREDENTIAL)
        )
    }
}
```

端末に GMS が無い、または古い場合は、プロバイダ設定の例外が出ます。`ensureKey()` の呼び出し元で捕捉し、通常ログインを継続させてください [S5]。

### 4.5 目印の保存先

目印が新端末へコピーされると、新端末用の鍵が作られなくなります。そのため `noBackupFilesDir` を使います [S5]。

```kotlin
import android.content.Context
import java.io.File
import java.io.IOException
import java.util.UUID

class NoBackupMarker(context: Context, name: String) : SyncMarker {
    // このディレクトリは Auto Backup の対象外
    private val file = File(context.noBackupFilesDir, name)
    override fun exists() = file.exists()
    override fun set() { file.createNewFile() }  // 中身は不要。存在だけが意味を持つ
    override fun delete() {
        // File.delete() は失敗しても false を返すだけ。最初から無い場合は成功とみなす
        if (!file.delete() && file.exists()) throw IOException("Failed to delete marker: ${file.name}")
    }
}

class NoBackupSignOutMarker(context: Context, name: String) : SignOutMarker {
    private val dir = context.noBackupFilesDir
    private val file = File(dir, name)
    override fun isPending(): Boolean = synchronized(fileLock) { file.exists() }
    override fun currentGeneration(): String? = synchronized(fileLock) {
        if (file.exists()) file.readText() else null
    }
    override fun request(): String = synchronized(fileLock) {
        val generation = UUID.randomUUID().toString()
        val tmp = File(dir, "${file.name}.tmp")
        tmp.writeText(generation)
        if (!tmp.renameTo(file)) {
            tmp.delete()
            throw IOException("Failed to persist sign-out marker: ${file.name}")
        }
        generation
    }
    override fun clearIfCurrent(generation: String): Unit = synchronized(fileLock) {
        if (!file.exists() || file.readText() != generation) return
        if (!file.delete() && file.exists()) throw IOException("Failed to delete marker: ${file.name}")
    }
    private companion object {
        // 同一プロセス内で別インスタンスが作られても、世代の更新と削除を直列化する
        val fileLock = Any()
    }
}
```

### 4.6 第1段: BackupAgent

ユーザーがアプリを開く前にログインを終え、通知を再開できるようにするためです。

```kotlin
import android.app.backup.BackupAgent
import android.app.backup.BackupDataInput
import android.app.backup.BackupDataOutput
import android.os.ParcelFileDescriptor
import kotlinx.coroutines.*

class RestoreBackupAgent : BackupAgent() {
    // ファイル単位の Auto Backup を使うため、key-value 用の2つは空にする
    override fun onBackup(o: ParcelFileDescriptor?, d: BackupDataOutput?, n: ParcelFileDescriptor?) = Unit
    override fun onRestore(d: BackupDataInput?, v: Int, n: ParcelFileDescriptor?) = Unit

    override fun onRestoreFinished() {
        super.onRestoreFinished()
        val context = this
        var pushRegistered = false
        // 戻るとプロセスが終了し得るため、非同期に投げっぱなしにしない
        runBlocking(Dispatchers.IO) {
            // システムの30秒制限より十分短くし、復元データが破棄される事態を避ける
            withTimeoutOrNull(15_000L) {
                // 制限モードでは独自 Application が使えないため、依存を手で組み立てる
                val repository = buildRestoreRepository(context)
                if (repository.restore() == RestoreOutcome.SIGNED_IN) {
                    val accountId = currentAccountId(context)
                    // 通知の登録先は自動では復元されない。失敗しても復元処理は落とさない
                    if (accountId != null) {
                        pushRegistered = runCatching { registerPushToken(context, accountId) }.isSuccess
                    }
                }
            }
            // 15秒の上限の外で判断し、ログイン後に時間切れになった場合も再試行に回す
            val accountId = currentAccountId(context)
            if (accountId != null && !pushRegistered) {
                // 予約が時間切れになっても後から予約し直せるよう、上限の外で先に記録する
                runCatching { pushPendingMarker(context, accountId).set() }
                // 予約の保存待ちにも別の上限を設け、合計を30秒より短い20秒に抑える
                runCatching { withTimeoutOrNull(5_000L) { schedulePushRetry(context, accountId) } }
            }
        }
    }
}
```

`buildRestoreRepository`、`registerPushToken`、`currentAccountId` は、アプリ側で実装する関数です。HTTP クライアントのタイムアウトも15秒以下にします [S5]。再試行の予約の上限5秒は、筆者の推奨です。どちらの上限も、中断に対応した処理にしか効きません（4.7 を参照）。

Android 15 以下の Auto Backup は、常に制限モードで動きます。独自の `Application` サブクラスへのキャストや、`ContentProvider` の自動初期化（Firebase、App Startup など）に依存しないでください [S5]。Hilt を使うアプリは特に確認が必要です。

登録に失敗したままだと、ユーザーがアプリを開くまで通知が届きません。そこで、失敗を記録し、WorkManager（`androidx.work:work-runtime-ktx` 2.8.0 以上）で再試行を予約します。

```kotlin
import android.content.Context
import androidx.work.*
import java.security.MessageDigest
import kotlinx.coroutines.CancellationException

// ファイル名や Work 名に生のアカウント ID を使わないよう、SHA-256 で固定長の識別子にする
private fun pushAccountKey(accountId: String): String =
    MessageDigest.getInstance("SHA-256")
        .digest(accountId.toByteArray(Charsets.UTF_8))
        .joinToString("") { "%02x".format(it) }

// 通知の登録が終わっていない目印。アカウントごとに分け、4.5 と同じくバックアップされない場所に置く
fun pushPendingMarker(context: Context, accountId: String) =
    NoBackupMarker(context, "push_registration_pending_${pushAccountKey(accountId)}")

suspend fun schedulePushRetry(context: Context, accountId: String) {
    pushPendingMarker(context, accountId).set()  // 予約できなくても、後から予約し直せるよう先に記録する
    // 制限モードでは WorkManager を使えず、getInstance() が例外を投げる
    if (!WorkManager.isInitialized() && context.applicationContext !is Configuration.Provider) return
    val request = OneTimeWorkRequestBuilder<PushRegistrationWorker>()
        // 通信できるようになった時点で、アプリが開かれなくても実行する
        .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
        .build()
    WorkManager.getInstance(context)
        // アカウント単位のユニーク名にし、別アカウントの実行中でも切替先の予約が KEEP で落ちないようにする
        .enqueueUniqueWork("push_registration_${pushAccountKey(accountId)}", ExistingWorkPolicy.KEEP, request)
        .await()  // 保存を待つ。待たずに戻ると、予約が残る前にプロセスが終了し得る
}

class PushRegistrationWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result = try {
        val accountId = currentAccountId(applicationContext)
        if (accountId == null) {
            // 実行までにログアウトしていたら登録せず、どのアカウントの目印も消さない
            Result.success()
        } else {
            registerPushToken(applicationContext, accountId)
            // 登録を完了したアカウントの目印だけを消す。実行中に別アカウントへ切り替わっていても、
            // 切替先アカウントの目印は残る
            pushPendingMarker(applicationContext, accountId).delete()
            val current = currentAccountId(applicationContext)
            // 実行中に別アカウントへ切り替わっていれば再試行し、切替先アカウントの登録を完了させる
            if (current != null && current != accountId) Result.retry() else Result.success()
        }
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        Result.retry()  // 目印を残し、間隔を空けて再試行する
    }
}
```

制限モードでは予約できず、目印だけが残ります [S5]。そこで `Application.onCreate()` でも現在のアカウント（`currentAccountId()`）の目印を確認し、残っていれば、アプリ全体のスコープから `schedulePushRetry(this, accountId)` を呼んでください（筆者の推奨）。アプリのプロセスが次に通常モードで起動したときに、予約し直せます。Android 15 以下で第1段の登録に失敗した場合は、それまで通知が届きません。ZT-14 は、OS の版を分けて確認してください。

### 4.7 第2段: 起動画面

第1段が失敗しても救済し、ログイン画面が一瞬だけ見える現象を防ぎます。

```kotlin
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

enum class LaunchState { LOADING, HOME, SIGN_IN }

// 復元全体の上限。HTTP のタイムアウトは、端末から鍵を取得する処理には効かないため別に設ける
private const val RESTORE_DEADLINE_MS = 10_000L

class LauncherViewModel(
    private val repository: RestoreKeyRepository,
    private val currentAccountId: () -> String?,  // 有効なセッションがあればアカウント ID、未ログインなら null
    private val registerPush: suspend (accountId: String) -> Unit,  // 4.6 の registerPushToken を呼ぶ処理を渡す
    private val canUseRestoreKey: () -> Boolean,  // Step 3 の方針で鍵を作るアカウントか。法人アカウントなら false
) : ViewModel() {
    // 判定前は LOADING にして、ログイン画面のちらつきを防ぐ
    val state = MutableStateFlow(LaunchState.LOADING)

    fun start() = viewModelScope.launch {
        // 前回のログアウトが途中で終わっていたら、セッションを使う前に続きを済ませる
        val signOutFinished = runCatching {
            withTimeoutOrNull(RESTORE_DEADLINE_MS) { repository.resumeSignOut(); true }
        }.getOrNull() == true
        if (!signOutFinished) {
            // 終えられない間は、残ったセッションも鍵も使わない。目印が残るので、次の起動で再試行する
            state.value = LaunchState.SIGN_IN
            return@launch
        }
        // 有効なセッションがあれば復元しない。新しいログインを上書きしないため
        if (currentAccountId() == null) {
            // 時間切れなら復元を中断し、鍵を残したまま手動ログインへ進む
            withTimeoutOrNull(RESTORE_DEADLINE_MS) { repository.restore() }
        }
        // 復元の戻り値では判断しない。セッションの保存直後に時間切れになった場合も拾うため
        val accountId = currentAccountId()
        state.value = if (accountId != null) LaunchState.HOME else LaunchState.SIGN_IN
        if (accountId != null) {
            // 第2段で復元した場合も、通知の登録先は自動では復元されない。
            // ログイン済みの起動ごとに登録し、前回の失敗（第1段を含む）もここで再試行する。
            // 別のコルーチンで行い、応答が返らなくても下の鍵の作成を止めない
            launch { runCatching { registerPush(accountId) } }
            if (canUseRestoreKey()) {
                // 復元後も新端末用の鍵を作り直す。失敗しても画面操作は妨げない
                runCatching { repository.ensureKey(accountId) }
            } else {
                // 鍵を作らないと、前の個人アカウントの鍵が上書きされずに残るため、消しておく
                runCatching { repository.dropKey(accountId) }
            }
        }
    }
}
```

手動ログインでは、`signIn()` を通してログインとセッション保存を行ってから、同じ `canUseRestoreKey()` で `ensureKey()` と `dropKey()` を呼び分けてください。法人アカウントだけに切り替えたときに鍵を消すのは、公式の案内です [S4]。

上限の10秒は筆者の推奨です。実測した復元時間に合わせて調整してください。`withTimeoutOrNull` は、中断に対応した処理しか止められません。HTTP 通信も、スレッドを塞ぐ呼び出しではなく、中断できる `suspend` 関数で実装します。

実運用では、`runCatching` が中断例外も捕捉する点に注意し、共通のエラー記録処理に置き換えてください。

通知の登録は起動ごとに呼ばれるため、同じ登録先を何度送っても結果が変わらないようにサーバーを作ります。第2段の登録の失敗も、次の起動を待たずに再試行したい場合は、4.6 の `schedulePushRetry(context, accountId)` を呼んでください（筆者の推奨）。

### 4.8 マニフェストと除外ルール

生のトークンや、端末固有の鍵で暗号化したデータがコピーされないようにします。

```xml
<application
    android:allowBackup="true"
    android:backupAgent=".RestoreBackupAgent"
    android:fullBackupOnly="true"
    android:dataExtractionRules="@xml/data_extraction_rules"
    android:fullBackupContent="@xml/backup_rules">
    <!-- Android 16 以上で制限モードから外す。meta-data ではなく property で書く -->
    <property
        android:name="android.app.backup.PROPERTY_USE_RESTRICTED_BACKUP_MODE"
        android:value="false" />
</application>
```

`data_extraction_rules.xml` は Android 12 以上向けです。

```xml
<data-extraction-rules>
    <!-- クラウドと端末間の両方に書く。片方だけだと経路によって漏れる -->
    <cloud-backup>
        <exclude domain="sharedpref" path="auth_session.xml" />
    </cloud-backup>
    <device-transfer>
        <exclude domain="sharedpref" path="auth_session.xml" />
    </device-transfer>
</data-extraction-rules>
```

`backup_rules.xml` は Android 11 以下向けです。

```xml
<full-backup-content>
    <!-- 古いOSでも認証情報をコピーさせない -->
    <exclude domain="sharedpref" path="auth_session.xml" />
</full-backup-content>
```

**注意**: 既存の key-value 型 `BackupAgent` があるアプリは、`fullBackupOnly="true"` を追加しないでください。既存の `onBackup()` と `onRestore()` が呼ばれなくなります [S5]。

### 4.9 WebView と Custom Tabs

復元キーは、ブラウザの Cookie を運びません。WebView を使う場合は、サーバー検証後に新しい Cookie を発行し、`loadUrl()` の前に `CookieManager` へ設定します。`onRestoreFinished()` の中で WebView を初期化しないでください [S5]。

📖 このセクションで登場した用語

- **BackupAgent**: バックアップと復元のタイミングで OS から呼ばれるコンポーネント
- **Auto Backup**: アプリのファイルを自動でバックアップする Android の機能
- **制限モード**: 復元時に、アプリの通常の初期化を省いてプロセスを起動する状態
- **アダプター**: 外部の API を、自分のコードが扱いやすい形に変換する層

---

## Step 5. サーバー実装

💡 この章では、パスキー用サーバーを流用するときの差分を説明します。

パスキーと同じ WebAuthn の基盤を使えますが、扱いを分ける必要があります。Uber も、ユーザー検証が常に必須という前提と、全認証情報を設定画面に表示するという前提の両方を見直しました [S7]。

| 項目 | 復元キーでの扱い [S5] |
|------|----------------------|
| 認証情報の種別 | DB に専用の種別を持たせ、パスキー管理画面に出さない |
| `userVerification` | `discouraged`。サーバーは `uv = false` を受け入れる |
| `signCount` | 0 が返る。増加を前提にした検証をしない |
| バックアップ状態フラグ | クラウド保存の有無の判定に使わない |
| 取得リクエスト | 未認証のエンドポイント。`allowCredentials` は空 |
| ユーザー特定 | `userHandle` と `credId` から行う |
| 1ユーザーの鍵の数 | 端末ごとに1つ。複数登録を許可する |
| origin | `android:apk-key-hash:` 形式。本番は Play App Signing の証明書だけを許可 |
| 孤立した鍵 | アンインストールは通知されないため、期限やローテーションで掃除する |
| 紛失・盗難、パスワード変更 | サーバー側で `credId` を即時失効し、401 を返す |
| 同一端末での別アカウント切替 | 登録時に端末が送る `keyId` を鍵と一緒に保存する。手動ログイン要求でも端末固有の `keyId` 一覧（旧端末と共有する復元鍵を除く）を受け取り、新しいセッションの発行と同一トランザクションで他アカウントの鍵だけを即時失効する（ログアウト TTL とは分離）。未登録の `keyId` も失効済みとして記録し、後から届いた登録は拒否する。手動ログイン以外の経路や再整理向けには `revoke` も用意し、失敗時は次のログイン済み起動で再試行する |

**重要**: `uv = false` を受け入れるのは、復元キー専用のエンドポイントだけです。パスキーや追加認証（ステップアップ）の経路では拒否します。種別はクライアントの申告ではなく、DB の値で判断します [S5]。

鍵の状態がどう変わるかを整理します。テストで確認する遷移そのものです。

```mermaid
flowchart TD
    N["鍵なし"] -->|ログインして作成| L["端末に鍵あり・サーバー未登録"]
    L -->|登録成功| R["有効"]
    L -->|登録失敗| N2["目印を立てず次回やり直す"]
    N2 --> L
    R -->|端末移行| T["新旧の端末が同じ credId を保持"]
    T -->|新端末で鍵を作り直す| R
    R -->|ログアウト| D["端末の鍵を削除"]
    D --> P{"即時失効の方針か"}
    P -->|はい| V["サーバーで失効"]
    P -->|いいえ| W["TTL の間だけ有効"]
    W --> V
    R -->|盗難報告やパスワード変更| V
```

各ノードの意味は次のとおりです。

- `L`: 端末には鍵があるのに、サーバーが知らない状態です。
- `T`: 転送された鍵は、新旧で同じ `credId` です。
- `W`: 旧端末でログアウトしても、移行中の新端末が復元できる猶予です。

📖 このセクションで登場した用語

- **credId**: 認証情報を識別する ID
- **userHandle**: 登録時にサーバーが指定したユーザー識別子
- **ステップアップ認証**: 重要な操作の前に追加で本人確認すること
- **ローテーション**: 古い鍵やトークンを新しいものに入れ替えること

---

## Step 6. テスト戦略

💡 この章では、何をどの層で確認するかを説明します。全部を実機で確認すると、時間が足りず、失敗の原因も切り分けにくくなります。

### 6.1 テストの層

| 層 | 環境 | 見つけられる不具合 | 実行タイミング |
|----|------|--------------------|----------------|
| L1 単体 | JVM | 分岐、フォールバック、目印の管理 | PR ごと |
| L2 サーバー | API テスト | `uv`、origin、失効、複数端末 | PR ごと |
| L3 手動復元 | Android Studio / `bmgr` | マニフェスト、BackupAgent | 機能開発中 |
| L4 自動復元 | JUnit 5（実験的） | 鍵と設定データが復元後も残るか | 夜間 |
| L5 実機移行 | 2台の実端末とセットアップ画面 | OEM、実クラウド、実 D2D の差 | リリース前（筆者の推奨） |
| L6 本番監視 | ログと指標 | 想定外の端末や条件 | 常時 |

公式には、実機2台や初期化がなくてもテストできると説明されています [S3] [S6]。それでも L5 を推奨するのは、シミュレーションのクラウドモードが、同じ Google アカウントや画面ロックを要求せず、`isCloudBackupEnabled = false` の鍵まで復元するためです [S9]。**CI が成功しても、実際のクラウド復元が成功する保証にはなりません。**

次の図は、変更がリリースに至るまでの関門です。上から下へ読んでください。

```mermaid
flowchart TD
    A["プルリクエスト"] --> B{"L1 と L2 は成功か"}
    B -->|いいえ| Z["修正する"]
    B -->|はい| C["L4 を夜間実行"]
    C --> D{"復元テストは成功か"}
    D -->|いいえ| Z
    D -->|はい| E["L5 でリリース候補を実機移行"]
    E --> F{"優先度 P0 は全件合格か"}
    F -->|いいえ| Z
    F -->|はい| G["段階的公開と L6 監視"]
```

各ノードの意味は次のとおりです。

- `B`: エミュレータ不要の高速な関門です。
- `C`: 専用の端末またはエミュレータが必要です。テストはアプリデータを消し、バックアップ設定を変更します [S9]。
- `F`: P0 は Step 8 のテストケース表で定義します。

### 6.2 デシジョンテーブル（移行経路と期待値）

期待値を先に固定します。条件の組み合わせを漏らさないためです [S3] [S4] [S5]。

| 規則 | 旧端末の状態 | 鍵のクラウド設定 | 移行方法 | 期待結果 |
|------|--------------|------------------|----------|----------|
| R1 | ログイン中 | `true` | クラウド復元 | 自動ログイン |
| R2 | ログイン中 | `true` | D2D | 自動ログイン |
| R3 | ログイン中 | `false` | D2D | 自動ログイン |
| R4 | ログイン中 | `false` | クラウド復元 | 通常ログイン |
| R5 | ログアウト済み | 端末の鍵を削除済み。クラウドにも反映済みか、サーバーで失効済み | 任意 | 未ログインのまま |
| R6 | ゲスト | 鍵なし | 任意 | ゲストのまま |
| R7 | ログイン中 | 任意 | データ移行をスキップ | 通常ログイン |
| R8 | ログアウト済み | 端末の鍵は削除済み。クラウドには未反映で、サーバーでも未失効（TTL 内、または失効の要求がサーバーに未着） | クラウド復元 | 自動ログインすることがある。TTL が切れるか、失効がサーバーに届いた後は、未ログインのまま |

R5 の「サーバーで失効済み」では、古い鍵が新端末に届いても、サーバーが `credId` を必ず拒否します。第1段（バックグラウンド復元）も第2段も同じ検証 API を通るため、どちらでもログイン済みになりません。R8 になるのは、TTL の期限内と、即時失効の要求がまだサーバーに届いていない間です（Step 3）。端末の鍵の削除に失敗したまま移行した場合は、D2D でも古い鍵が届くため、R8 と同じように扱います。

📖 このセクションで登場した用語

- **デシジョンテーブル**: 条件の組み合わせと期待結果を表にするテスト設計技法
- **回帰テスト**: 変更で既存機能が壊れていないかを確認するテスト
- **P0**: 失敗したらリリースを止める最優先度
- **CI（継続的インテグレーション）**: 変更のたびに自動でビルドとテストを行う仕組み

---

## Step 7. テスト実行手順

💡 この章では、層ごとの具体的な実行方法を説明します。

### 7.1 L1: 単体テスト

オフラインや暗号化不可などの条件は、実機で毎回作ると手間がかかります。偽物（Fake）で再現します。依存には `kotlin("test")` と `kotlinx-coroutines-test` を追加します。

```kotlin
import java.io.IOException
import java.util.UUID
import kotlin.test.*
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest

class FakeGateway(
    private val cloudOk: Boolean = true,      // false で画面ロックなし等を再現する
    var createFails: Boolean = false,         // 鍵作成自体の失敗を再現する。途中で切り替えられる
    var clearFails: Boolean = false,          // 削除失敗を再現する。途中で切り替えられる
    private val diesAfterCreate: Boolean = false,  // 鍵を上書きした直後の終了を再現する
    private val clearGate: CompletableDeferred<Unit>? = null,  // 鍵削除を好きな時点まで待たせる
    private val providerClearFails: Boolean = false,  // 通常の認証状態だけ消せない状況を再現する
) : CredentialGateway {
    val createCalls = mutableListOf<Boolean>()  // 呼び出し順も検証できるようにする
    var clearCalls = 0
    var providerClearCalls = 0
    private var localKey: String? = "key-from-old-device"  // 端末にある鍵。最初は、旧端末から届いた鍵を持つ
    override suspend fun create(requestJson: String, cloudBackup: Boolean): String {
        createCalls += cloudBackup
        if (createFails) throw IllegalStateException("create failed")
        if (cloudBackup && !cloudOk) throw CloudKeyUnavailableException()
        // 作るたびに別の鍵にする。登録と復元で、同じ鍵が使われたかを見分けるため
        val created = UUID.randomUUID().toString()
        localKey = created
        if (diesAfterCreate) throw CancellationException("process died")
        return created
    }
    override suspend fun get(requestJson: String): String? = localKey
    override suspend fun clearProviderState() {
        providerClearCalls++
        if (providerClearFails) throw IllegalStateException("provider clear failed")
    }
    override suspend fun clearRestoreKey() {
        clearGate?.await()
        clearCalls++
        if (clearFails) throw IllegalStateException("clear failed")
        localKey = null
    }
}

class FakeServer(
    private val offline: Boolean = false,       // 通信断を再現する
    private val registerFails: Boolean = false, // 登録だけ失敗する状況を再現する
    private val verifyGate: CompletableDeferred<Unit>? = null,  // verify() の応答を好きな時点まで待たせる
    private val registerGate: CompletableDeferred<Unit>? = null,  // 登録の応答を好きな時点まで待たせる
    var result: VerifyResult =  // 旧端末から届いた鍵の検証結果。失効済みの鍵なら、この値にかかわらず拒否する
        VerifyResult.SignedIn("session-a", KeyRecord("user-a", "key-old", restored = true)),
) : RestoreServer {
    var responseLost = false  // 登録は済んだのに、応答が届かない状況を再現する
    var sessionAccountId = "user-a"  // ログイン中のセッションの持ち主。本物のサーバーと同じく、鍵の持ち主はここから決める
    val registeredKeys = mutableListOf<String>()
    val registeredOwners = mutableMapOf<String, String>()
    private val keyIdByCredential = mutableMapOf<String, String>()  // 端末の鍵と、登録時の keyId の対応
    val revokedKeys = mutableListOf<String>()
    override suspend fun creationOptions() = "{}"
    override suspend fun register(responseJson: String, keyId: String) {
        registerGate?.await()
        if (registerFails) throw IOException("register failed")
        registeredKeys += keyId
        registeredOwners[keyId] = sessionAccountId
        keyIdByCredential[responseJson] = keyId
        if (responseLost) throw IOException("response lost")
    }
    fun signIn(accountId: String, session: String, deviceKeyIds: List<String>): AuthResult {
        // 新しいセッションの発行と同一トランザクションで、他アカウントの鍵（未登録を含む）を即時失効する
        revokedKeys += deviceKeyIds.filter { registeredOwners[it] != accountId }
        sessionAccountId = accountId
        return AuthResult.SignedIn(SignInResult(accountId, session))
    }
    override suspend fun revoke(keyIds: List<String>) {
        if (offline) throw IOException("offline")
        revokedKeys += keyIds
    }
    override suspend fun requestOptions(): String {
        if (offline) throw IOException("offline")
        return "{}"
    }
    override suspend fun verify(responseJson: String): VerifyResult {
        verifyGate?.await()
        val signedIn = result as? VerifyResult.SignedIn ?: return result
        // このサーバーに登録した鍵なら、登録時の keyId と持ち主、その持ち主のセッションを返す。それ以外は、旧端末から届いた鍵として扱う
        val verified = keyIdByCredential[responseJson]?.let { keyId ->
            val owner = registeredOwners.getValue(keyId)
            VerifyResult.SignedIn("session-${owner.removePrefix("user-")}", KeyRecord(owner, keyId, restored = true))
        } ?: signedIn
        return if (verified.restoredKey.keyId in revokedKeys) VerifyResult.Rejected else verified
    }
}

class FakeMarker(private var present: Boolean = false) : SyncMarker {
    var setFails = false     // 目印のファイルを作れない状況を再現する
    var deleteFails = false  // 目印のファイルを消せない状況を再現する
    override fun exists() = present
    override fun set() {
        if (setFails) throw IOException("set failed")
        present = true
    }
    override fun delete() {
        if (deleteFails) throw IOException("delete failed")
        present = false
    }
}

class FakeSignOutMarker(private var generation: String? = null) : SignOutMarker {
    private var seq = 0L
    var deleteFails = false
    override fun isPending() = generation != null
    override fun currentGeneration() = generation
    override fun request(): String = "gen-${++seq}".also { generation = it }
    override fun clearIfCurrent(generation: String) {
        if (this.generation != generation) return
        if (deleteFails) throw IOException("delete failed")
        this.generation = null
    }
}

class FakeKeyRecordStore : KeyRecordStore {
    var addFails = false  // 空き容量不足などで保存できない状況を再現する
    private val records = mutableListOf<KeyRecord>()
    override fun all() = records.toList()
    override fun add(record: KeyRecord) {
        if (addFails) throw IOException("save failed")
        if (record !in records) records += record
    }
    override fun remove(records: List<KeyRecord>) { this.records -= records.toSet() }
}

class FakeSessionStore : SessionStore {
    private var accountId: String? = null
    var current: String? = null
        private set
    var saveCalls = 0
    override fun currentAccountId() = accountId
    override fun save(accountId: String, session: String) {
        saveCalls++
        this.accountId = accountId
        current = session
    }
    override fun clear() {
        accountId = null
        current = null
    }
}

@OptIn(ExperimentalCoroutinesApi::class)  // runCurrent() を使うため
class RestoreKeyRepositoryTest {
    private val synced = FakeMarker()
    private val pending = FakeMarker()
    private val providerPending = FakeMarker()
    private val signingOut = FakeSignOutMarker()
    private val cloudBacked = FakeMarker()
    private val replacing = FakeMarker()
    private val keyRecords = FakeKeyRecordStore()
    private val sessions = FakeSessionStore()

    private fun repo(g: CredentialGateway = FakeGateway(), s: RestoreServer = FakeServer()) =
        RestoreKeyRepository(g, s, synced, pending, providerPending, signingOut, cloudBacked, replacing, keyRecords, sessions)

    // 移行直後の新端末を再現する。鍵だけが届き、バックアップされない目印と鍵の記録は無い
    private fun newDevice(s: RestoreServer, sessions: SessionStore) = RestoreKeyRepository(
        FakeGateway(), s, FakeMarker(), FakeMarker(), FakeMarker(), FakeSignOutMarker(), FakeMarker(), FakeMarker(), FakeKeyRecordStore(), sessions,
    )

    // ログイン済みの起動を再現する。ensureKey() は、ログイン中のアカウントと一致しなければ何もしない
    private suspend fun RestoreKeyRepository.ensureKeyAs(accountId: String) {
        sessions.save(accountId, "session-of-$accountId")
        ensureKey(accountId)
    }

    @Test fun `暗号化不可ならD2D専用の鍵を作る`() = runTest {
        val gateway = FakeGateway(cloudOk = false)
        repo(gateway).ensureKeyAs("user-a")
        assertEquals(listOf(true, false), gateway.createCalls)  // 必ずクラウドを先に試す
    }

    @Test fun `D2D専用の鍵は条件が揃ったらクラウド対応で作り直す`() = runTest {
        repo(FakeGateway(cloudOk = false)).ensureKeyAs("user-a")  // D2D 専用の鍵を持つ状態にする
        val notReady = FakeGateway(cloudOk = false)
        repeat(2) { repo(notReady).ensureKeyAs("user-a") }
        assertEquals(listOf(true, true), notReady.createCalls)  // 揃うまでは今の鍵を使い続ける
        val ready = FakeGateway()
        repeat(2) { repo(ready).ensureKeyAs("user-a") }
        assertEquals(listOf(true), ready.createCalls)  // 作り直しは1回だけで済む
    }

    @Test fun `鍵の上書き後に終了したら次の起動で作り直して登録する`() = runTest {
        synced.set()  // D2D 専用の鍵を登録済みの状態にする
        keyRecords.add(KeyRecord("user-a", "key-a"))
        assertFailsWith<CancellationException> { repo(FakeGateway(diesAfterCreate = true)).ensureKeyAs("user-a") }
        val gateway = FakeGateway(cloudOk = false)  // 次の起動では画面ロックが外れている
        repo(gateway).ensureKeyAs("user-a")
        assertEquals(listOf(true, false), gateway.createCalls)  // synced を信用すると未登録の鍵のまま終わる
        assertFalse(replacing.exists())
    }

    @Test fun `サーバー登録に失敗したら目印を立てない`() = runTest {
        assertFailsWith<IOException> { repo(s = FakeServer(registerFails = true)).ensureKeyAs("user-a") }
        assertFalse(synced.exists())  // 立つと二度と登録されなくなる
    }

    @Test fun `通信断では鍵を残す`() = runTest {
        val gateway = FakeGateway()
        val outcome = repo(gateway, FakeServer(offline = true)).restore()
        assertEquals(RestoreOutcome.TRANSIENT_FAILURE, outcome)
        assertEquals(0, gateway.clearCalls)  // 消すと再試行できない
    }

    @Test fun `恒久的な拒否では鍵を消し次のログインで作り直す`() = runTest {
        synced.set()  // この端末で鍵を登録済みの状態にする
        keyRecords.add(KeyRecord("user-a", "key-a"))
        val gateway = FakeGateway()
        val repository = repo(gateway, FakeServer(result = VerifyResult.Rejected))
        repository.restore()
        assertEquals(1, gateway.clearCalls)
        repository.ensureKeyAs("user-a")  // 手動ログインの直後を再現する
        assertEquals(1, gateway.createCalls.size)  // synced が残っていると作られない
    }

    @Test fun `拒否された鍵の削除に失敗しても古い目印を信用しない`() = runTest {
        synced.set()
        cloudBacked.set()
        keyRecords.add(KeyRecord("user-a", "key-a"))
        synced.deleteFails = true
        val gateway = FakeGateway()
        val repository = repo(gateway, FakeServer(result = VerifyResult.Rejected))
        assertEquals(RestoreOutcome.TRANSIENT_FAILURE, repository.restore())
        assertTrue(pending.exists())  // 削除が未完了だと分かる
        repository.ensureKeyAs("user-a")  // 手動ログインの直後を再現する
        assertEquals(1, gateway.createCalls.size)  // 目印を信用すると作られない
        assertEquals(2, gateway.clearCalls)  // 作り直す前に、鍵の削除も再試行する
    }

    @Test fun `目印を消せなければ次の起動で削除をやり直す`() = runTest {
        synced.set()
        synced.deleteFails = true
        val repository = repo()
        repository.signOut()
        assertTrue(pending.exists())  // 未完了の記録が残り、再試行できる
        synced.deleteFails = false
        assertEquals(RestoreOutcome.NO_KEY, repository.restore())
        assertFalse(synced.exists() || pending.exists())
    }

    @Test fun `ログアウトの削除が失敗しても再ログインしない`() = runTest {
        val server = FakeServer()
        repo(s = server).ensureKeyAs("user-a")
        val repository = repo(FakeGateway(clearFails = true), server)
        repository.signOut()
        assertTrue(pending.exists())
        assertEquals(emptyList(), server.revokedKeys)  // ログアウト TTL による移行を妨げない
        assertEquals(RestoreOutcome.NO_KEY, repository.restore())
    }

    @Test fun `別アカウント有効化後に削除と作成が両方失敗しても前の鍵をサーバーで失効する`() = runTest {
        val server = FakeServer()
        repo(s = server).ensureKeyAs("user-a")
        repo(FakeGateway(clearFails = true), server).signOut()
        // 削除も新しい鍵の作成も失敗するが、サーバー側では A の鍵が即時失効される
        assertFailsWith<IllegalStateException> {
            repo(FakeGateway(clearFails = true, createFails = true), server).ensureKeyAs("user-b")
        }
        assertEquals(1, server.registeredKeys.size)
        assertEquals(server.registeredKeys, server.revokedKeys)
        assertTrue(pending.exists())
    }

    @Test fun `登録の応答が失われた鍵も別アカウントへの切替時に失効する`() = runTest {
        val server = FakeServer().apply { responseLost = true }
        assertFailsWith<IOException> { repo(s = server).ensureKeyAs("user-a") }
        server.responseLost = false
        repo(s = server).ensureKeyAs("user-a")  // 次の起動で作り直しても、結果が分からない鍵の記録は残る
        val keysOfA = server.registeredKeys.toList()
        assertEquals(2, keysOfA.size)
        server.sessionAccountId = "user-b"
        repo(s = server).ensureKeyAs("user-b")
        assertEquals(keysOfA, server.revokedKeys)
    }

    @Test fun `鍵の記録を保存できなければサーバーに登録しない`() = runTest {
        keyRecords.addFails = true
        val server = FakeServer()
        assertFailsWith<IOException> { repo(s = server).ensureKeyAs("user-a") }
        assertEquals(emptyList(), server.registeredKeys)  // 登録すると、失効できない鍵が残る
        assertFalse(synced.exists())
    }

    @Test fun `新しい鍵を登録したら旧端末と共有する鍵は失効の対象から外す`() = runTest {
        val server = FakeServer()
        repo(s = server).restore()
        repo(s = server).ensureKeyAs("user-a")
        server.sessionAccountId = "user-b"
        repo(s = server).ensureKeyAs("user-b")
        assertFalse("key-old" in server.revokedKeys)  // 失効すると、旧端末から次の移行ができない
    }

    @Test fun `verifyの応答待ちに重なったログアウトを優先する`() = runTest {
        val gate = CompletableDeferred<Unit>()
        val server = FakeServer(verifyGate = gate)
        val restoring = async { repo(s = server).restore() }
        runCurrent()  // verify() の応答待ちまで進める
        val signingOut = launch { repo(s = server).signOut() }  // 別のインスタンスからのログアウトでも同じ
        runCurrent()
        gate.complete(Unit)  // ログアウトが始まった後に、検証の成功が届く
        assertEquals(RestoreOutcome.NO_KEY, restoring.await())
        signingOut.join()
        assertEquals(0, sessions.saveCalls)  // 一瞬でもログイン状態にしない
        assertFalse(pending.exists())        // 鍵の削除まで終わっている
    }

    @Test fun `復元が終わった直後のログアウトでもセッションを残さない`() = runTest {
        val repository = repo()
        assertEquals(RestoreOutcome.SIGNED_IN, repository.restore())
        assertEquals("session-a", sessions.current)
        repository.signOut()
        assertNull(sessions.current)
    }

    @Test fun `鍵の登録中に始まったログアウトは途中で終了しても次の起動で再開する`() = runTest {
        sessions.save("user-a", "session-a")
        val gate = CompletableDeferred<Unit>()
        val ensuring = launch { repo(s = FakeServer(registerGate = gate)).ensureKeyAs("user-a") }
        runCurrent()  // 登録の応答待ちまで進める
        val interrupted = launch { repo().signOut() }
        runCurrent()
        interrupted.cancel()  // ロックを得る前にプロセスが終了した状況を再現する
        gate.complete(Unit)
        ensuring.join()
        assertTrue(signingOut.isPending())  // ensureKey() が完了しても、ログアウトの記録は残る
        repo().resumeSignOut()  // 次の起動を再現する
        assertNull(sessions.current)
        assertFalse(synced.exists() || signingOut.isPending())
    }

    @Test fun `ログインの順番待ち中に始まったログアウトが途中で終了してもセッションを残さない`() = runTest {
        sessions.save("user-a", "session-a")
        val gate = CompletableDeferred<Unit>()
        val ensuring = launch { repo(s = FakeServer(registerGate = gate)).ensureKeyAs("user-a") }
        runCurrent()  // 登録の応答待ちまで進める
        var authCalls = 0
        val authenticate: suspend (List<String>) -> AuthResult = {
            authCalls++
            AuthResult.SignedIn(SignInResult("user-b", "session-b"))
        }
        val signingIn = async { repo().signIn(authenticate) }  // ロックの順番を待つ
        runCurrent()
        val interrupted = launch { repo().signOut() }
        runCurrent()
        interrupted.cancel()  // ロックを得る前にログアウトが終了した状況を再現する
        gate.complete(Unit)
        ensuring.join()
        assertEquals(SignInOutcome.Cancelled, signingIn.await())
        assertEquals(0, authCalls)  // 認証要求も送らない
        assertNull(sessions.current)
        // ログアウトは済んでいるので、もう一度操作すればログインできる
        assertEquals(SignInOutcome.SignedIn(SignInResult("user-b", "session-b")), repo().signIn(authenticate))
    }

    @Test fun `別アカウントの手動ログイン直後に終了しても前の鍵で復元しない`() = runTest {
        val server = FakeServer()
        repo(s = server).ensureKeyAs("user-a")
        // 移行先には A の鍵が届く。失効前なら復元できることを先に確かめ、最後の拒否が失効によるものだと分かるようにする
        server.result = VerifyResult.SignedIn(
            "session-a", KeyRecord("user-a", server.registeredKeys.single(), restored = true),
        )
        assertEquals(RestoreOutcome.SIGNED_IN, newDevice(server, FakeSessionStore()).restore())
        // B のログイン要求に A の keyId が渡り、セッション確定と同時にサーバーで失効される（ensureKey は呼ばれない）
        val outcome = repo(s = server).signIn { ids -> server.signIn("user-b", "session-b", ids) }
        assertEquals(SignInOutcome.SignedIn(SignInResult("user-b", "session-b")), outcome)
        assertEquals(server.registeredKeys, server.revokedKeys)
        sessions.clear()  // その後、B のセッションだけが失われる
        assertEquals(RestoreOutcome.NO_KEY, repo(s = server).restore())  // この端末では pendingClear が復元を止める
        assertNull(sessions.current)
        // そのまま移行した新端末には pendingClear が無い。A の鍵を拒否できるのはサーバーだけ
        val newSessions = FakeSessionStore()
        assertEquals(RestoreOutcome.REJECTED, newDevice(server, newSessions).restore())
        assertNull(newSessions.current)
    }

    @Test fun `ログイン要求の応答待ち中に始まったログアウトではセッションを保存せず中断を返す`() = runTest {
        val gate = CompletableDeferred<Unit>()
        val signingIn = async {
            repo().signIn {
                gate.await()
                AuthResult.SignedIn(SignInResult("user-b", "session-b"))
            }
        }
        runCurrent()  // authenticate() の応答待ちまで進める
        val signingOutJob = launch { repo().signOut() }
        runCurrent()
        gate.complete(Unit)  // ログアウトが始まった後に、ログイン応答が届く
        assertEquals(SignInOutcome.Cancelled, signingIn.await())
        signingOutJob.join()
        assertEquals(0, sessions.saveCalls)
        assertNull(sessions.current)
    }

    @Test fun `切り替えを記録できなければ認証要求も送らずセッションも保存しない`() = runTest {
        val server = FakeServer()
        repo(s = server).ensureKeyAs("user-a")
        pending.setFails = true
        var called = false
        assertFailsWith<IOException> {
            repo(s = server).signIn { ids ->
                called = true
                server.signIn("user-b", "session-b", ids)
            }
        }
        assertFalse(called)
        assertEquals(emptyList(), server.revokedKeys)
        assertEquals("user-a", sessions.currentAccountId())  // B のセッションに置き換わっていない
    }

    @Test fun `ログイン応答が失われても古い鍵の目印を信用せず作り直す`() = runTest {
        val server = FakeServer()
        repo(s = server).ensureKeyAs("user-a")
        sessions.save("user-a", "session-a")
        assertFailsWith<IOException> {
            repo(s = server).signIn { ids ->
                server.signIn("user-b", "session-b", ids)  // サーバー側では A の鍵が失効済み
                throw IOException("response lost")
            }
        }
        assertTrue(pending.exists())
        val gateway = FakeGateway()
        repo(gateway, server).ensureKeyAs("user-a")  // 古いセッションが残っていても synced を信用しない
        assertEquals(1, gateway.createCalls.size)
    }

    @Test fun `復元直後の別アカウント切替では旧端末の共有鍵を失効せずこの端末だけ消す`() = runTest {
        val gateway = FakeGateway()
        val server = FakeServer()
        repo(gateway, server).restore()  // 旧端末と共有する key-old（restored = true）を取得
        // ensureKey("user-a") で置き換える前に B へ切り替える
        val outcome = repo(gateway, server).signIn { ids -> server.signIn("user-b", "session-b", ids) }
        assertEquals(SignInOutcome.SignedIn(SignInResult("user-b", "session-b")), outcome)
        assertFalse("key-old" in server.revokedKeys)  // 旧端末の共有鍵はサーバーで失効しない
        assertEquals(1, gateway.clearCalls)           // この端末からは削除済み
        sessions.clear()
        assertEquals(RestoreOutcome.NO_KEY, repo(gateway, server).restore())
        assertNull(sessions.current)
    }

    @Test fun `認証が確定的に拒否された場合はpendingClearを戻して既存の鍵を保つ`() = runTest {
        val server = FakeServer()
        repo(s = server).ensureKeyAs("user-a")
        val outcome = repo(s = server).signIn { AuthResult.Rejected }
        assertEquals(SignInOutcome.Rejected, outcome)
        assertFalse(pending.exists())
        assertEquals("user-a", sessions.currentAccountId())
        val gateway = FakeGateway()
        repo(gateway, server).ensureKeyAs("user-a")  // 既存の鍵が保たれているため作り直さない
        assertEquals(emptyList(), gateway.createCalls)
    }

    @Test fun `verifyが既定値のKeyRecordを返してもsignInで旧端末の鍵を失効しない`() = runTest {
        val gateway = FakeGateway()
        // restored を明示しない既定値（restored = false）の KeyRecord を返す偽サーバー
        val server = FakeServer(
            result = VerifyResult.SignedIn("session-a", KeyRecord("user-a", "key-old")),
        )
        assertEquals(RestoreOutcome.SIGNED_IN, repo(gateway, server).restore())
        val outcome = repo(gateway, server).signIn { ids -> server.signIn("user-b", "session-b", ids) }
        assertEquals(SignInOutcome.SignedIn(SignInResult("user-b", "session-b")), outcome)
        assertFalse("key-old" in server.revokedKeys)
    }

    @Test fun `重なったログアウトでは先の完了が後の要求の目印を消さず待機中のsignInも中断する`() = runTest {
        sessions.save("user-a", "session-a")
        val clearGate = CompletableDeferred<Unit>()
        val firstSignOut = launch { repo(FakeGateway(clearGate = clearGate)).signOut() }
        runCurrent()  // 先の signOut() が鍵削除の完了待ちに入った状態まで進める
        var authCalls = 0
        val queuedSignIn = async {
            repo().signIn {
                authCalls++
                AuthResult.SignedIn(SignInResult("user-b", "session-b"))
            }
        }
        runCurrent()  // signIn() がロックの順番待ちに入る
        val secondSignOut = launch { repo().signOut() }
        runCurrent()  // 後の signOut() が新しい要求世代を記録してロック待ちに入る
        secondSignOut.cancel()  // 後の signOut() がロックを得る前に停止した状況を再現する
        clearGate.complete(Unit)  // 先の signOut() が完了し、旧世代の clearIfCurrent() を呼ぶ
        firstSignOut.join()
        // 後の要求の目印が保たれていたため、順番待ちの signIn() は認証せず中断してログアウトを済ませる
        assertEquals(SignInOutcome.Cancelled, queuedSignIn.await())
        assertEquals(0, authCalls)
        assertNull(sessions.current)
        assertFalse(signingOut.isPending())
    }

    @Test fun `通常の認証状態だけ消せなければ記録を残し次の復元の前に再試行する`() = runTest {
        sessions.save("user-a", "session-a")
        val failing = FakeGateway(providerClearFails = true)
        repo(failing).signOut()
        assertEquals(1, failing.clearCalls)   // 復元キーの削除は止めない
        assertFalse(pending.exists())
        assertTrue(providerPending.exists())  // 復元キーとは別に、未完了だと分かる
        val gateway = FakeGateway()
        repo(gateway).restore()
        assertEquals(1, gateway.providerClearCalls)
        assertEquals(0, gateway.clearCalls)   // 復元キーの削除はやり直さない
        assertFalse(providerPending.exists())
    }

    @Test fun `通常の認証状態の削除はログインの前に再試行しログイン中は行わない`() = runTest {
        providerPending.set()
        val failing = FakeGateway(providerClearFails = true)
        repo(failing).signIn { AuthResult.SignedIn(SignInResult("user-b", "session-b")) }
        assertEquals(1, failing.providerClearCalls)            // 認証の前に一度だけ試す
        assertEquals("user-b", sessions.currentAccountId())    // 失敗してもログインは止めない
        val gateway = FakeGateway()
        repo(gateway).ensureKey("user-b")
        repo(gateway).signIn { AuthResult.Rejected }           // ログイン中のアカウント切替
        assertEquals(0, gateway.providerClearCalls)            // B の認証状態まで消さない
        assertTrue(providerPending.exists())
    }

    @Test fun `登録を終えた新しい鍵はセッションが切れた次の起動で消さずに復元に使う`() = runTest {
        pending.set()  // 前のログアウトで、古い鍵の削除が終わっていない
        providerPending.set()
        val gateway = FakeGateway(clearFails = true, providerClearFails = true)
        val server = FakeServer().apply { responseLost = true }  // 登録の直後に終了した状況を再現する
        assertFailsWith<IOException> { repo(gateway, server).ensureKeyAs("user-a") }
        assertEquals(1, server.registeredKeys.size)
        sessions.clear()  // セッション切れを再現する
        gateway.clearCalls = 0
        assertEquals(RestoreOutcome.SIGNED_IN, repo(gateway, server).restore())
        assertEquals(0, gateway.clearCalls)  // 登録済みの新しい鍵を、古い鍵の削除に巻き込まない
        // 復元に使われたのが、旧端末の鍵ではなく、登録した新しい鍵であることを確かめる
        assertEquals(server.registeredKeys, keyRecords.all().filter { it.restored }.map { it.keyId })
        assertEquals("user-a", sessions.currentAccountId())
    }

    @Test fun `切替後の登録の応答が失われ作り直しにも失敗しても新しい鍵を残す`() = runTest {
        val gateway = FakeGateway(clearFails = true)
        val server = FakeServer()
        repo(gateway, server).restore()  // 旧端末と共有する A の鍵を受け取る
        repo(gateway, server).signIn { ids -> server.signIn("user-b", "session-b", ids) }  // A の鍵の削除に失敗する
        server.responseLost = true
        assertFailsWith<IOException> { repo(gateway, server).ensureKey("user-b") }  // B の鍵で上書きし、登録も済んでいる
        gateway.clearFails = false
        gateway.createFails = true
        gateway.clearCalls = 0
        assertFailsWith<IllegalStateException> { repo(gateway, server).ensureKey("user-b") }  // 次の起動では作成に失敗する
        assertEquals(0, gateway.clearCalls)  // A の記録が残っていると、代わりが無いまま B の鍵を消してしまう
        sessions.clear()  // セッション切れを再現する
        assertEquals(RestoreOutcome.SIGNED_IN, repo(gateway, server).restore())
        assertEquals("user-b", sessions.currentAccountId())
    }

    @Test fun `古い鍵の削除記録を消せなければ新しい鍵を登録しない`() = runTest {
        pending.set()
        pending.deleteFails = true
        val server = FakeServer()
        assertFailsWith<IOException> { repo(s = server).ensureKeyAs("user-a") }
        assertEquals(emptyList(), server.registeredKeys)  // 登録すると、次の起動で登録済みの鍵を消してしまう
    }

    @Test fun `順番待ちの間に切り替わったら前のアカウントの鍵の作成も削除もしない`() = runTest {
        val server = FakeServer()
        server.sessionAccountId = "user-b"
        repo(s = server).ensureKeyAs("user-b")  // B への切り替えと、B の鍵の登録が終わっている
        val gateway = FakeGateway()
        repo(gateway, server).ensureKey("user-a")  // 切り替えの前に A を読み取った処理が、後から動く
        repo(gateway, server).dropKey("user-a")
        assertEquals(emptyList(), gateway.createCalls)
        assertEquals(0, gateway.clearCalls)
        assertEquals(emptyList(), server.revokedKeys)  // B の鍵を、別アカウントの鍵として失効しない
        assertTrue(synced.exists())
    }
}
```

### 7.2 代表例の動作トレース

「A さんが画面ロックのない旧端末を使い、ログアウトせずに D2D 移行する」場合の状態変化です。

| 順 | 出来事 | クラウド設定 | 目印 `synced` | 結果 |
|----|--------|--------------|---------------|------|
| 1 | 旧端末でログイン | 未定 | なし | `ensureKey()` を実行 |
| 2 | 暗号化バックアップ不可 | `true` で失敗 | なし | `false` で再作成 |
| 3 | サーバー登録成功 | `false` | あり | 準備完了 |
| 4 | D2D 移行 | `false` | 新端末には無い | 鍵が届く |
| 5 | `restore()` | 対象外 | なし | `SIGNED_IN` |
| 6 | 起動画面で `ensureKey()` | 端末の状態で決定 | あり | 新端末用の鍵に置き換え |

復元に使っただけでは、新端末用の鍵は作られません。手順6が必要です [S5]。

### 7.3 L3: Android Studio で手動確認

画面操作だけで、復元の流れを1台で再現できます [S6]。

**準備**

| 項目 | 条件 |
|------|------|
| Android Studio | Otter 2025.2.1 以上 |
| 端末 | Android 9 以上。エミュレータは **Google Play** システムイメージ |
| アカウント | Google アカウントと画面ロックを設定 |
| ビルド | debuggable |

GMS のバージョンは、次のコマンドで確認します。古いと原因の分かりにくい失敗になるためです。

```bash
# 端末のGoogle Play開発者サービスの版を表示する
adb shell dumpsys package com.google.android.gms | grep -E "versionCode|versionName"
```

**共通の手順**

1. アプリを起動してログインし、復元キーの作成とサーバー登録をログで確認します。登録された `credId` を控えます。
2. 実行中デバイスの操作欄から **Backup App Data** を選び、**Cloud** または **Device to Device** を指定します。
3. 再インストールの前に、Run 構成の **Launch** を **Nothing** にします。復元前にアプリが起動すると、まだ鍵が無いのでログイン画面になります。
4. アプリをアンインストールし、再インストールします。ローカルのデータと鍵が消えます。
5. **Restore App Data** で、作成したバックアップを選びます。第2段を確認する場合は、復元中に機内モードにして、第1段を失敗させます [S6]。無線の `adb` は切れるため、USB 接続の端末かエミュレータを使います [S6]。

**第1段の確認**

1. Logcat で `onRestoreFinished()` の成功を確認してから、アプリを起動します。
2. ログイン済みであること、生トークンと目印がコピーされていないことを確認します。

**第2段の確認**

起動前に `onRestoreFinished()` の成功を求めないでください。第1段が成功すると、起動した時点でログイン済みになり、第2段が動かないためです。

1. アプリを起動する前に、セッションが無いことを確認します。4.8 の例なら、`adb shell run-as com.example.myapp ls shared_prefs` の結果に `auth_session.xml` がない状態です。セッションがあれば、第1段が成功したか、バックアップから除外できていません。原因を直して、最初からやり直します。
2. 生トークンと目印がコピーされていないことも、ここで確認します。起動後は、新しく作られた目印と見分けられないためです。
3. 機内モードを解除し、通信が戻ってからアプリを起動します。
4. この起動の Logcat とサーバーログで、鍵の取得とサーバー検証が成功し、`credId` が控えた値と一致することを確認します。画面だけでは、残っていたセッションによるログインと区別できません。
5. ホーム画面が表示され、アカウントが正しいことを確認します。

### 7.4 L3: `adb shell bmgr`

同じ手順を繰り返し実行できるようにするためです [S6]。

```bash
# バックアップ機能を有効にする。無効だと以降が失敗する
adb shell bmgr enable true
# 使用中の転送方式を確認する。ローカル方式では復元キーが含まれない可能性がある
adb shell bmgr list transports
# 定期実行を待たず、今すぐバックアップする
adb shell bmgr backupnow com.example.myapp
# ローカルデータと端末の鍵を消し、新規インストールの状態にする
adb uninstall com.example.myapp
adb install app-debug.apk
# 復元に使うバックアップセットの番号を調べる
adb shell bmgr list sets
# <token> は直前の一覧で確認した値に置き換える
adb shell bmgr restore <token> com.example.myapp
```

`bmgr restore` は、暗号化されたバックアップを復元できません [S11]。その場合、この手順ではクラウド復元を確認できないことがあります。失敗したら、すぐにアプリの不具合と決めず、7.3 の Android Studio の手順で確認してください。

自動テストの `LOCAL` と `CLOUD_UNENCRYPTED` モードは、復元キーを含みません [S9]。`bmgr` でローカル方式になっている場合も、同じ点を疑ってください（筆者の推奨）。

### 7.5 L4: JUnit 5 自動テスト

手動確認の抜けを、夜間の回帰テストで防ぎます。この機能は**実験的**で、API や DSL が変わる可能性があります [S9]。

| 要件 [S9] | 最低値 |
|-----------|--------|
| Gradle | 9.6.0 |
| JDK | 17 |
| AGP | 9.5.0 推奨 |
| `androidx.test.backup` | `1.0.0-alpha07` を推奨 |
| 端末 | Android 12（API 31）以上 |

API 36.1 以上の端末では、GMS 26.33.30 以上も必要です。

```properties
# 実験的機能を明示的に有効にする
android.experimental.testSuiteSupport=true
android.experimental.enableBackupTest=true
```

```kotlin
android {
    testOptions {
        backupTests {
            // スイート名がソースセット名とタスク名になる
            create("backupTest") {
                // 版を固定して、実験的APIの変化による突然の失敗を防ぐ
                backupTestLibraryVersion = "1.0.0-alpha07"
            }
        }
    }
}
```

ソースの置き場所は次のとおりです。

| 種類 | 置き場所 | 動く場所 |
|------|----------|----------|
| ホストテスト | `src/backupTest/test/kotlin/` | 開発 PC |
| 端末アクション | `src/backupTest/androidTest/kotlin/` | 端末のアプリプロセス |

復元キーが別端末へ届くことを検証する例です。端末アクションの `CreateRestoreKeyAction` と `VerifyRestoreKeyAction` は、作成した `credId` を返し、復元後の値と一致するか確認するように自作します [S9]。

```kotlin
@ExtendWith(BackupRestoreExtension::class)
class RestoreKeyTransferTest {
    @Test
    fun keyMovesToNewDevice(
        @Device(role = "source") source: BackupRestoreController,
        @Device(role = "target") target: BackupRestoreController,
        @TempDir outputDir: Path,
    ): Unit = runBlocking {  // 戻り値がUnitでないとJUnit 5は黙って実行しない
        source.runBackupRestoreFlow(
            storage = StorageDomain.CustomData(
                populateAction = "com.example.myapp.CreateRestoreKeyAction",
                verifyAction = "com.example.myapp.VerifyRestoreKeyAction",
            ),
            outputDir = outputDir,
            mode = BackupTransportMode.DEVICE_TO_DEVICE,
            restoreOn = target,
            // API 34以下はデータ消去だけだと鍵が残ることがあるので再インストールする
            resetMode = AppResetMode.REINSTALL,
        )
    }
}
```

```bash
# checkやconnectedCheckでは実行されないため、タスクを明示する
./gradlew :app:testDebugBackupTestDefaultTestSuite
```

CI に組み込むときの注意点です [S9]。

- Firebase Test Lab には対応していません。`adb` で接続した端末かエミュレータが必要です。
- `CLOUD_ENCRYPTED` と `DEVICE_TO_DEVICE` のバックアップファイルは、復元キーを**暗号化せずに**含みます。成果物として共有せず、秘密情報として扱ってください。
- このテストは鍵の移送を確認します。ログイン画面を飛ばせるかは、`ActivityScenario` を使う端末アクションか、L3 と L5 で別に確認します。

📖 このセクションで登場した用語

- **Fake**: 本物の代わりに使う、簡易な動作を持つテスト用の実装
- **`bmgr`**: バックアップ機能をコマンドで操作する Android のツール
- **ソースセット**: ビルドの目的ごとに分けたソースコードの置き場所
- **AGP**: Android Gradle プラグイン

---

## Step 8. テストケースと端末マトリクス

💡 この章では、そのまま流用できる確認項目を示します。

### 8.1 テストケース

| ID | 優先度 | 条件と操作 | 期待結果 |
|----|--------|------------|----------|
| ZT-01 | P0 | 新規ログイン後、クラウド復元 | 無操作でログイン済み |
| ZT-02 | P0 | 新規ログイン後、D2D 移行 | 同上 |
| ZT-03 | P0 | ログイン済みのまま対応版へ更新し、1回起動して移行 | 鍵が作成され、自動ログイン |
| ZT-04 | P0 | ログアウトし、端末の鍵の削除を確認してから D2D 移行 | 未ログイン |
| ZT-05 | P0 | サーバーでセッションや鍵を失効後に移行 | 拒否し、端末の鍵を削除して通常ログイン |
| ZT-06 | P0 | 復元中と初回起動がオフライン | 通常画面へ。鍵は保持 |
| ZT-07 | P0 | A のログアウト後に B でログインして移行 | B だけが復元される |
| ZT-08 | P0 | 復元機能が使えない端末でログイン | クラッシュせず通常ログイン |
| ZT-09 | P1 | 画面ロックなしで鍵を作成 | D2D 専用にフォールバック |
| ZT-10 | P1 | 第1段を失敗させて起動 | 第2段で成功 |
| ZT-11 | P1 | `allowBackup="false"` の構成で D2D | 第2段で成功 |
| ZT-12 | P1 | 複数アカウントを切り替えて移行 | 最後の有効アカウント |
| ZT-13 | P1 | MFA 必須ユーザーで D2D | 本人を認識し、重要操作で追加認証 |
| ZT-14 | P1 | 移行直後、アプリを開かず通知を送信 | 新端末に届く |
| ZT-15 | P1 | 移行後に旧端末を操作 | 方針どおりに継続または失効 |
| ZT-16 | P1 | 新端末をさらに次の端末へ移行 | 再び自動ログイン |
| ZT-17 | P2 | 新端末に画面ロックなし | 復元後、機密表示の前に方針どおり確認 |
| ZT-18 | P2 | 復元中に画面回転や起動し直し | 二重ログインやちらつきがない |
| ZT-19 | P2 | 復元後に WebView を開く | 新しい Cookie で認証済み |
| ZT-20 | P0 | ログイン中にクラウドへバックアップし、ログアウト後に、そのバックアップから復元 | 即時失効なら、失効がサーバーに届いた後は、第1段でも第2段でもサーバーが古い `credId` を拒否し、未ログイン。TTL なら、期限が切れた後に同じ結果 |

ZT-20 は、ログアウトがクラウドに反映される前の復元（6.2 の R5 と R8）を再現します。ログアウト後に新しいバックアップを作ると、鍵の無いバックアップになり、確認になりません。画面だけで判断せず、古い `credId` を拒否したことをサーバーログで確かめてください。TTL の場合は、期限内に自動ログインしたことも記録し、仕様として合意した動作かを確認します。

ZT-08 は、GMS が無い、または古い端末の確認です。ZT-17 は、復元が画面ロック無しでも成功し得るためです [S5]。

### 8.2 セキュリティの否定テスト

正しく拒否できることを確認するためです [S4] [S5]。

| ID | 攻撃や誤用 | 期待結果 |
|----|------------|----------|
| SEC-01 | 復元キーの応答をパスキー用 API に送る | 拒否 |
| SEC-02 | 使用済みチャレンジで再送する | 拒否 |
| SEC-03 | デバッグ署名の origin を本番へ送る | 拒否 |
| SEC-04 | クライアントが種別フラグを偽装する | DB の種別で判断して拒否 |
| SEC-05 | ログ、解析、クラッシュ報告を検索する | トークンや応答 JSON が無い |
| SEC-06 | 復元されたファイルを調べる | 生の認証情報が無い |

### 8.3 端末・OS マトリクス

OS の版で、バックアップの挙動とテスト手段が変わります [S5] [S9]。

| Android | 重点確認 | 自動テスト |
|---------|----------|------------|
| 9〜11（API 28〜30） | `fullBackupContent` の除外ルール | 非対応。L3 と L5 で確認 |
| 12〜14（API 31〜34） | `dataExtractionRules`、制限モード、データ消去後の鍵の残存 | 対応 |
| 15（API 35） | 制限モードでの `BackupAgent` | 対応 |
| 16 以上（API 36+） | 制限モードのオプトアウト property | 対応。36.1 以上は GMS 条件あり |
| 18 ベータ | 将来の回帰確認（筆者の推奨） | 事前確認 |

次の軸は、筆者の推奨する組み合わせです。全直積ではなく、ペアワイズ（＝2因子の組み合わせを網羅する方法）で減らします。

| 軸 | 値 |
|----|----|
| メーカー | Pixel、Samsung、自社ユーザーの利用が多い他社 |
| 移行の組み合わせ | 同一メーカー、異なるメーカー、旧 OS から新 OS |
| 形態 | スマートフォン、折りたたみ、タブレット |
| プロファイル | 個人、仕事用プロファイル |
| 同一アカウントの端末数 | 1台、スマートフォンとタブレットの2台 |
| GMS | 24.22 の境界付近、最新、なし |

仕事用プロファイルなど複数のシステムプロファイルがある端末では、復元キーを使えるのは最初にセットアップしたプロファイルだけです [S4]。

📖 このセクションで登場した用語

- **否定テスト**: 不正な入力や操作が拒否されることを確認するテスト
- **直積**: すべての値を総当たりで組み合わせること
- **OEM**: 端末メーカー

---

## Step 9. リリースと運用

💡 この章では、期限に間に合わせる進め方と、公開後の監視を説明します。

### 9.1 逆算スケジュール（筆者の推奨）

鍵は、**旧端末で対応版のアプリが動いたときに初めて作られます**。期限直前に公開すると、移行するユーザーの多くがまだ鍵を持っていません。

| 時期 | 作業 |
|------|------|
| 2027年1月 | 対象判定、方針決定、サーバー対応 |
| 2027年1月〜2月 | クライアント実装、L1〜L4 |
| 2027年2月 | L5、内部テストトラックで確認 |
| 2027年3月 | 段階的公開、指標の監視 |
| 2027年4月 | 要件の適用開始 |

別件として、メモリ使用量と DEX 最適化の要件は2027年2月15日から始まります [S3]。計画が重なるので注意してください。

Firebase Authentication を使う場合、SDK の組み込み対応は2027年第1四半期が目標とされています [S3] [S5]。期限に近いため、予定が遅れた場合の自前実装も検討してください。

### 9.2 観測する指標

成否を測れないと、実端末の不具合に気付けません。

| イベント | 記録する属性 | 見る指標 |
|----------|--------------|----------|
| 鍵の作成 | 成否、クラウド設定、例外の型 | 作成率 |
| 復元の試行 | 第1段か第2段、OS、GMS、端末 | 復元成功率 |
| サーバー検証 | 結果コード | 拒否率 |
| 鍵の削除 | 成否、再試行回数 | 削除漏れ |
| 復元後の利用 | ホーム到達 | 到達率 |

問題発生時に復元処理を止められる、リモート設定のスイッチも用意してください（筆者の推奨）。ただし無効化している間は要件を満たせません。

参考として、Uber は5週間の A/B テストで、手動ログインが3.4%、SMS 認証の費用が1.2%減ったと報告しています [S7]。同社は実装の複雑さを考慮して、起動時の復元を選びました [S7]。これは2025年の事例で、現行ドキュメントはバックグラウンド復元と起動時の併用を推奨しています [S5]。

### 9.3 トラブルシューティング

| 症状 | 主な原因 | 確認すること |
|------|----------|--------------|
| `E2eeUnavailableException` | バックアップ無効、画面ロックなし | `false` で再作成しているか |
| `CreateRestoreCredentialDomException` | 登録 JSON が不正 | `user.id` はパディングなし Base64URL で1〜64バイトか |
| `NoCredentialException` | 鍵が無い、未転送 | 旧端末で作成されたか。移行方法は何か |
| `IllegalArgumentException`（取得時） | 他の認証オプションと混在 | 復元用を単独で渡しているか |
| 第1段が呼ばれない | 復元対象のアプリデータが空 | 第2段があるか |
| サーバーが拒否する | `uv`、origin、`rpId` の不一致 | 作成時と同じ `rpId` か |
| 新端末で次の鍵が作られない | 目印がバックアップされた | `noBackupFilesDir` に置いているか |
| ログアウト後に再ログインする | 鍵の削除漏れ | 型を指定して削除しているか |

根拠は [S5] [S9] です。

### 9.4 リリース判定チェックリスト

- [ ] 対象判定の根拠と、例外区分の扱いを記録した
- [ ] ログイン直後と、ログイン済みの起動時の両方で鍵を作る
- [ ] クラウド設定の失敗時に D2D へフォールバックする
- [ ] ログアウトとサーバー側の失効で鍵を削除する
- [ ] 第1段と第2段の両方を確認した
- [ ] P0 と否定テストがすべて合格した
- [ ] 実機のクラウド復元と D2D 移行を確認した
- [ ] 生トークンがバックアップ対象から除外されている
- [ ] プライバシーの開示とアカウント削除の流れを見直した [S4]
- [ ] 指標のダッシュボードと障害時の手順がある

📖 このセクションで登場した用語

- **段階的公開**: 一部のユーザーから順に配信を広げる方法
- **A/B テスト**: ユーザーを分けて効果を比較する実験
- **DEX**: Android アプリの実行コードの形式

---

## 参考ソース

2026年12月に参照しました。要件や API は更新されるため、リリース前に再確認してください。

### 公式（要件と仕様の根拠）

| 番号 | 内容 | URL |
|------|------|-----|
| S1 | アプリの品質向上の発表（日本語版） | <https://developer.android.com/blog/posts/elevating-app-quality-reducing-memory-usage-and-improving-device-migration?hl=ja> |
| S2 | 同発表（Android Developers Blog） | <https://android-developers.googleblog.com/2026/08/app-quality-memory-optimization-secure-onboarding.html> |
| S3 | Play Console の技術品質要件と FAQ | <https://support.google.com/googleplay/android-developer/answer/17492799?hl=en> |
| S4 | Restore Credentials の概要 | <https://developer.android.com/identity/sign-in/restore-credentials> |
| S5 | 実装ガイド | <https://developer.android.com/identity/sign-in/restore-credentials-implementation> |
| S6 | テストガイド | <https://developer.android.com/identity/sign-in/test-restore-credentials> |
| S7 | Uber の事例（Google の Niharika Arora 氏と Uber の Thomás Oliveira Horta 氏） | <https://android-developers.googleblog.com/2025/11/how-uber-is-reducing-manual-logins-by-4.html> |
| S8 | Jetpack Credentials のリリースノート | <https://developer.android.com/jetpack/androidx/releases/credentials> |
| S9 | 自動バックアップ・復元テスト | <https://developer.android.com/studio/preview/backup-restore-testing> |
| S10 | Android Dev Summit のセッション紹介 | <https://developer.android.com/events/dev-summit/talks/delivering-seamless-sign-in-and-digital-credentials-on-android?hl=ja> |
| S11 | `bmgr` の公式解説 | <https://developer.android.com/tools/bmgr> |

S10 は、セッションの概要文を参照しました（動画の内容は確認していません）。Restore Credentials を要件対応に使うことに加え、パスキーやデジタル認証情報も扱うと紹介されています。デジタル認証情報（＝身分属性などを端末から提示する仕組み）は、本ガイドの要件対応の範囲外です。

### コミュニティ（実装者の視点。要件の根拠にはしない）

| 番号 | 内容 | URL |
|------|------|-----|
| C1 | デモ付きの解説記事（Medium） | <https://medium.com/@lucf15/androids-restore-credentials-api-explained-from-zero-549fbbee35ae> |
| C2 | Home Assistant の対応議論。複数サーバーと1鍵の制約 | <https://github.com/orgs/home-assistant/discussions/4858> |
| C3 | Supabase への対応要望 | <https://github.com/orgs/supabase/discussions/55351> |
| C4 | FlutterFire の議論 | <https://github.com/firebase/flutterfire/discussions/18655> |

### 未確定の事項

- 適用日は「2027年4月」までの公表です。
- 要件と例外の詳細は、今後追加で公開される予定です [S3]。
- ゲーム向けガイダンスは2027年の予定です [S1] [S3]。
- 自動復元テストは実験的な機能です [S9]。

[S1]: https://developer.android.com/blog/posts/elevating-app-quality-reducing-memory-usage-and-improving-device-migration?hl=ja
[S2]: https://android-developers.googleblog.com/2026/08/app-quality-memory-optimization-secure-onboarding.html
[S3]: https://support.google.com/googleplay/android-developer/answer/17492799?hl=en
[S4]: https://developer.android.com/identity/sign-in/restore-credentials
[S5]: https://developer.android.com/identity/sign-in/restore-credentials-implementation
[S6]: https://developer.android.com/identity/sign-in/test-restore-credentials
[S7]: https://android-developers.googleblog.com/2025/11/how-uber-is-reducing-manual-logins-by-4.html
[S8]: https://developer.android.com/jetpack/androidx/releases/credentials
[S9]: https://developer.android.com/studio/preview/backup-restore-testing
[S11]: https://developer.android.com/tools/bmgr
