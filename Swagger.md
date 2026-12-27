# Swagger 入門ガイド（初学者向け）

(最終更新日: 2026-12-09)

> OpenAPI と Swagger（Editor / UI / Codegen）を、手を動かしながら一歩ずつ学ぶ解説書

| 項目 | 内容 |
|---|---|
| 対象読者 | API を「作る人」「使う人」「テストする人」のすべて。Swagger を初めて触る方 |
| 前提知識 | HTTP の基本（GET / POST、ステータスコード）、JSON を読める程度。プログラミング経験は必須ではありません |
| 情報基準日 | 2026年11月29日 |
| 主な参照元 | <a href="https://swagger.io/" target="_blank" rel="noopener noreferrer">https://swagger.io/</a> ・ OpenAPI Initiative 公式仕様 ・ 各ツールの公式リポジトリ（第15章に全 URL） |
| 図解の方針 | フローチャートは Mermaid、図解・比較は Markdown の表で表現しています |
| 外部リンクの表記方針 | 本ガイドの外部リンク（上の「主な参照元」および本文・第15章の外部 URL）は、`CLAUDE.md` の「移行作業ルール > 外部リンク」（`target="_blank" rel="noopener noreferrer"` の付与）を優先し、標準 Markdown 記法原則の例外として `.markdownlint.json` の `MD033` で許可されたインライン HTML の `<a>` タグを使用しています |
| ゴール | 読み終えたときに「OpenAPI を書ける」「Swagger UI で API を試せる」「自分のフレームワークで自動生成できる」「本番公開の注意点を説明できる」状態になること |

---

## 目次

- [第0章 まずは全体像をつかむ](#第0章-まずは全体像をつかむ)
- [第1章 Swagger と OpenAPI の関係を整理する](#第1章-swagger-と-openapi-の関係を整理する)
- [第2章 なぜ Swagger / OpenAPI が必要なのか](#第2章-なぜ-swagger--openapi-が必要なのか)
- [第3章 Swagger エコシステムの地図](#第3章-swagger-エコシステムの地図)
- [第4章 OpenAPI ドキュメントを一から書く（8ステップ）](#第4章-openapi-ドキュメントを一から書く8ステップ)
- [第5章 Swagger Editor で書いて検証する](#第5章-swagger-editor-で書いて検証する)
- [第6章 Swagger UI で API を読む・試す・公開する](#第6章-swagger-ui-で-api-を読む試す公開する)
- [第7章 FastAPI と Spring Boot で自動生成する](#第7章-fastapi-と-spring-boot-で自動生成する)
- [第8章 設計ファースト と コードファースト](#第8章-設計ファースト-と-コードファースト)
- [第9章 コード生成（Swagger Codegen と OpenAPI Generator）](#第9章-コード生成swagger-codegen-と-openapi-generator)
- [第10章 OpenAPI 3.2 の新機能と追従方法](#第10章-openapi-32-の新機能と追従方法)
- [第11章 セキュリティと本番運用の注意点](#第11章-セキュリティと本番運用の注意点)
- [第12章 CI/CD と AI 時代の Swagger](#第12章-cicd-と-ai-時代の-swagger)
- [第13章 つまずきポイントと対処表](#第13章-つまずきポイントと対処表)
- [第14章 学習ロードマップ・練習課題・チェックリスト](#第14章-学習ロードマップ練習課題チェックリスト)
- [用語集](#用語集)
- [第15章 参考ソースと根拠一覧](#第15章-参考ソースと根拠一覧)

---

## 第0章 まずは全体像をつかむ

### 0-1. 一言でいうと

| たとえ | 実体 | 役割 |
|---|---|---|
| レストランのメニュー表 | **OpenAPI ファイル**（`openapi.yaml`） | 「どんな料理（API）が、どんな注文方法（リクエスト）で、どんな形で出てくるか（レスポンス）」を書いた約束事 |
| メニューを見やすくして注文もできる端末 | **Swagger UI** | OpenAPI ファイルを読み込み、ブラウザ上で API を閲覧・試行できる画面にする |
| メニューを書くための専用ノート | **Swagger Editor** | OpenAPI ファイルを書きながら、間違いをリアルタイムで教えてくれる |
| メニューから注文伝票やレシピ本を自動で作る機械 | **Swagger Codegen / OpenAPI Generator** | OpenAPI ファイルからクライアント SDK やサーバーの雛形コードを作る |

### 0-2. このガイドで作る・使うもの

```mermaid
flowchart LR
    G1["Swagger Editor<br/>書く・検証する"]:::tool
    G2["OpenAPI ファイル<br/>openapi.yaml<br/>唯一の情報源"]:::core
    G3["Swagger UI<br/>読む・試す"]:::tool
    G4["コード生成<br/>SDK・サーバー雛形"]:::tool
    G5["テスト・モック・Lint<br/>自動化"]:::tool
    G1 --> G2
    G2 --> G3
    G2 --> G4
    G2 --> G5
    classDef core fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55,stroke-width:2px
    classDef tool fill:#f3f8ec,stroke:#5a8a1f,color:#1d3300
```

> 💡 **学習のコツ**　最初から全部を覚える必要はありません。第4章（OpenAPI の書き方）と第6章（Swagger UI）だけでも「API を伝える」目的の 8 割は達成できます。

### 0-3. 最新情報のスナップショット（2026年11月29日時点）

| 項目 | 最新の状況 | 確認元 |
|---|---|---|
| OpenAPI Specification の最新版 | **3.2.1**（2026-09-10 公開。3.2.0 の修正・明確化を行うパッチリリース） | 公式仕様ページ spec.openapis.org |
| 初の 3.2 系 | 3.2.0（2025-09-19 公開） | 公式仕様ページ |
| Swagger UI の最新版 | **5.36.0**（2026-11-23） | Swagger UI リリース（npm / GitHub） |
| OpenAPI 3.2 への Swagger 対応 | Swagger UI / Client / Editor / ApiDOM が 3.2.0 に対応（2026-04-10 発表） | swagger.io 公式ブログ |
| springdoc-openapi（Spring Boot 用） | **3.2.1**（2026-11-20、Spring Boot 4.2 系） | springdoc GitHub リリース |

> ⚠️ **情報の鮮度に関する注意**　Wikipedia や swagger.io の旧仕様ページなど、一部のページは「最新版は 3.2.0」と表示したままです。仕様の最新版は **spec.openapis.org の一次情報** で確認してください。また、Swagger UI の GitHub Releases ページを取得した際に 5.32.15（2026-09-04）までしか表示されない場合がありました。実際には 5.36 系（5.36.0）まで公開されているため、導入時は npm か GitHub で最新を確認してください。

---

## 第1章 Swagger と OpenAPI の関係を整理する

初学者が最初につまずくのが「Swagger と OpenAPI は同じもの？違うもの？」という点です。

### 1-1. 結論：3つの意味で使われている

| 「Swagger」の意味 | 説明 | 現在の呼び方 |
|---|---|---|
| ① 仕様の元の名前 | 2010 年代前半に Tony Tam 氏が始めた API 記述フォーマット | 現在は **OpenAPI Specification（OAS）** |
| ② オープンソースのツール群 | Swagger UI・Swagger Editor・Swagger Codegen など | 今も **Swagger** と呼ぶのが一般的 |
| ③ SmartBear 社の製品ブランド | Swagger Studio・Portal・Explore など | 商用の **Swagger** 製品群 |

つまり、**「仕様」は OpenAPI、「その仕様を扱う道具」が Swagger** と覚えれば大きくは間違いません。

### 1-2. 歴史の流れ

```mermaid
flowchart TB
    H1["2011年8月：Swagger 1.0 公開"]:::old
    H2["2014年9月：Swagger 2.0 公開"]:::old
    H3["2015年：SmartBear が仕様を<br/>OpenAPI Initiative に寄贈<br/>Linux Foundation 配下"]:::move
    H4["2016年1月：名称が<br/>OpenAPI Specification に"]:::move
    H5["2017年7月：OAS 3.0.0"]:::new
    H6["2021年2月：OAS 3.1.0<br/>JSON Schema と整合"]:::new
    H7["2025年9月：OAS 3.2.0"]:::new
    H8["2026年9月：OAS 3.2.1<br/>現時点の最新"]:::latest
    H1 --> H2 --> H3 --> H4 --> H5 --> H6 --> H7 --> H8
    classDef old fill:#f1f1f1,stroke:#888,color:#222
    classDef move fill:#fff4d6,stroke:#c28a00,color:#3a2a00
    classDef new fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55
    classDef latest fill:#dff5e1,stroke:#2a8a3e,color:#0b3317,stroke-width:2px
```

### 1-3. バージョン対応表

| 仕様のバージョン | 公開日 | 一言メモ | 初学者へのおすすめ度 |
|---|---|---|---|
| Swagger 1.x | 2011〜2014 | 歴史的な旧仕様 | 触る必要なし |
| Swagger 2.0 | 2014-09-08 | 今も古いシステムで現役。Go の go-swagger など OpenAPI 2.0 専用ツールもある | 既存資産の読解用 |
| OpenAPI 3.0.x | 2017-07 〜（3.0.4 は 2024-10） | 長く標準だった版。対応ツールが非常に多い | 既存プロジェクトの多くが該当 |
| OpenAPI 3.1.x | 2021-02 〜（3.1.2 は 2025-09） | JSON Schema と整合。新規なら有力候補 | ◎ 新規の標準的な選択肢 |
| OpenAPI 3.2.x | 2025-09 〜（3.2.1 は 2026-09） | QUERY メソッド、階層タグ、ストリーミングなど | ○ ツールの対応状況を確認して採用 |

> 💡 **ベストプラクティス**　新規で書くなら、**使うツールが対応しているバージョンの最新**を選びます。仕様の公開直後は、ツール側の対応が追いついていないことがあります（第10章）。

### 1-4. ファイルの見分け方

ファイルの先頭行を見れば、どの世代かが分かります。

| 先頭に書かれている行 | 世代 |
|---|---|
| `swagger: "2.0"` | Swagger 2.0（OpenAPI 2.0） |
| `openapi: 3.0.3` | OpenAPI 3.0.x |
| `openapi: 3.1.0` | OpenAPI 3.1.x |
| `openapi: 3.2.0` | OpenAPI 3.2.x |

---

## 第2章 なぜ Swagger / OpenAPI が必要なのか

### 2-1. API 開発でよくある困りごと

| 困りごと | 具体例 | OpenAPI があるとどうなるか |
|---|---|---|
| ドキュメントが古くなる | 仕様書 Excel と実装がズレる | 実装（またはファイル）から自動生成でき、ズレを減らせる |
| 認識違い | フロントとバックエンドで項目名が違う | 同じファイルを見て合意できる |
| 手作業のクライアント実装 | 毎回 HTTP 呼び出しコードを書く | SDK を自動生成できる |
| テストの属人化 | curl コマンドを個人が管理 | Swagger UI の Try it out で誰でも試せる |
| 互換性の破壊に気づけない | 項目削除で他チームが壊れる | 差分検出・コントラクトテストに活用できる |

### 2-2. 「機械が読める仕様」の威力

OpenAPI が広く使われる最大の理由は、**人間にも機械にも読める共通フォーマット**だからです。OpenAPI Initiative の学習サイト（learn.openapis.org）は、機械可読な API 記述があることでセキュリティ分析などを設計段階から自動化できる点を利点に挙げています。さらに、**特定ベンダーに依存しない形式**であり、**最も充実したツールのエコシステム**を持つことも強みとされています。

### 2-3. 1つのファイルから広がる使い道

```mermaid
flowchart LR
    W1["openapi.yaml"]:::core
    W2["対話型ドキュメント<br/>Swagger UI"]:::use
    W3["クライアント SDK<br/>多言語"]:::use
    W4["サーバー雛形<br/>スタブ"]:::use
    W5["モックサーバー<br/>先行開発"]:::use
    W6["自動テスト<br/>契約テスト"]:::use
    W7["Lint・ガバナンス<br/>命名規約チェック"]:::use
    W1 --> W2
    W1 --> W3
    W1 --> W4
    W1 --> W5
    W1 --> W6
    W1 --> W7
    classDef core fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55,stroke-width:2px
    classDef use fill:#f3f8ec,stroke:#5a8a1f,color:#1d3300
```

---

## 第3章 Swagger エコシステムの地図

### 3-1. オープンソースのツール（個人・小規模チーム向け）

| ツール | 役割 | 初学者が最初に触る順番 |
|---|---|---|
| **Swagger Editor** | ブラウザで OpenAPI / AsyncAPI を書く。Monaco Editor（VS Code と同じエディタ基盤）を採用し、補完・検証・定義へのジャンプなどを備える | 1 |
| **Swagger UI** | OpenAPI から対話型ドキュメントを生成し、ブラウザで API を試せる。npm では `swagger-ui` / `swagger-ui-dist` / `swagger-ui-react` の3種類で配布 | 2 |
| **Swagger Codegen** | OpenAPI からサーバー雛形・クライアントライブラリを生成（40 以上の言語に対応と公式ドキュメントに記載） | 3 |
| Swagger Core | Java で OpenAPI 定義を作成・利用するためのライブラリ（アノテーション連携） | Java 利用者のみ |
| Swagger Parser | OpenAPI 定義を解析する単体ライブラリ | 開発者向け |
| Swagger ApiDOM | 各種 API 記述言語を統一的な構造で扱う基盤（Editor などの内部で利用） | 内部基盤 |
| Swagger Client | OpenAPI / Swagger の文書を取得・解決・呼び出す JavaScript モジュール | 開発者向け |

### 3-2. 商用の Swagger 製品（チーム・企業向け）

swagger.io のトップページでは、次の製品群が案内されています。

| 製品 | キャッチコピー（公式の趣旨） | 用途 |
|---|---|---|
| Studio | API 設計の共同作業 | チームでの設計・レビュー |
| Portal | 最新の API ドキュメントを届ける | 開発者ポータル |
| Explore | API を素早く試す | 探索・動作確認 |
| Functional Testing | 自動 API テスト | 機能テスト |
| Contract Testing | API の破壊的変更をブロック | 互換性の担保 |
| Catalog | 一元的な可視化と統制 | API 棚卸し・ガバナンス |
| Enterprise | プロジェクト・スタイルチェック・再利用可能なドメインで API を標準化 | 組織標準化 |

> 💡 **初学者の指針**　まずは**無料のオープンソース 3 点セット（Editor / UI / Codegen）**で十分に学べます。商用製品は「チームで使う」「ガバナンスが必要」になった段階で検討すれば間に合います。

### 3-3. 他ベンダー・コミュニティのツールとの関係

OpenAPI は**ベンダー中立の標準**なので、Swagger 以外のツールでも同じファイルを使い回せます。

| カテゴリ | 例（本ガイドで確認できたもの） | 備考 |
|---|---|---|
| 対話型ドキュメント | ReDoc、Scalar | FastAPI は Swagger UI（`/docs`）と ReDoc（`/redoc`）を標準で併設。springdoc も Scalar 連携を提供 |
| コード生成 | OpenAPI Generator | Swagger Codegen から派生したコミュニティ版（第9章） |
| OpenAPI 2.0 専用 | go-swagger | Go 向け。OpenAPI 3.x は非対応と明記されている |
| パーサー | Scalar の OpenAPI パーサー | OpenAPI Initiative のニュースレターで注目事例として紹介 |

---

## 第4章 OpenAPI ドキュメントを一から書く（8ステップ）

この章では、シンプルな「TODO 管理 API」を題材に、OpenAPI ファイルを少しずつ育てます。形式は YAML（JSON でも書けます）。第5章の Swagger Editor に貼り付けながら読み進めると理解が早まります。

### 4-0. 全体の構造

```mermaid
flowchart TB
    R0["openapi.yaml"]:::root
    R1["openapi<br/>仕様のバージョン"]:::top
    R2["info<br/>タイトル・版数・説明"]:::top
    R3["servers<br/>接続先 URL"]:::top
    R4["tags<br/>グループ分け"]:::top
    R5["paths<br/>エンドポイント一覧"]:::main
    R6["components<br/>再利用部品"]:::main
    R7["security<br/>認証の適用"]:::top
    R8["操作 get・post など"]:::sub
    R9["parameters・requestBody<br/>responses"]:::sub
    R10["schemas・responses<br/>securitySchemes"]:::sub
    R0 --> R1
    R0 --> R2
    R0 --> R3
    R0 --> R4
    R0 --> R5
    R0 --> R6
    R0 --> R7
    R5 --> R8
    R8 --> R9
    R6 --> R10
    classDef root fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55,stroke-width:2px
    classDef top fill:#f3f8ec,stroke:#5a8a1f,color:#1d3300
    classDef main fill:#fff4d6,stroke:#c28a00,color:#3a2a00,stroke-width:2px
    classDef sub fill:#f6eefb,stroke:#8a3fb5,color:#2b0f40
```

| トップレベル項目 | 必須？ | 役割 |
|---|---|---|
| `openapi` | 必須 | 使用する仕様バージョン（例：`3.1.0`） |
| `info` | 必須 | API の名前・OpenAPI ドキュメントの版数・説明 |
| `paths` / `webhooks` / `components` | いずれか1つ以上 | API の本体。3.1 以降は `paths` が必須ではなくなりました |
| `servers` | 任意 | 本番・開発などの接続先。省略時は `/` |
| `tags` | 任意 | 操作のグルーピングと説明 |
| `security` | 任意 | 全体に適用する認証要件 |

> ⚠️ **YAML の鉄則**　インデント（字下げ）は**半角スペース**を使い、**タブは使えません**。字下げの 1 段は 2 スペースが慣例です。初学者の失敗の大半はここです。

### ステップ1：最小構成を書く

まずは「何も操作がない API」を書きます。これだけでも有効な OpenAPI ファイルです。

```yaml
openapi: 3.1.0
info:
  title: Todo API
  version: 1.0.0
paths: {}
```

| 行 | 意味 |
|---|---|
| `openapi: 3.1.0` | 「この文書は OpenAPI 3.1.0 で書かれています」という宣言 |
| `info.title` | ドキュメントの見出しになる名前 |
| `info.version` | **この OpenAPI ドキュメントの版数**（OpenAPI 仕様の版数や API 実装の版数とは別物である点に注意） |
| `paths: {}` | エンドポイントはまだ 0 件という意味 |

> 💡 **よくある混同**　`openapi`（OpenAPI 仕様の版数）と `info.version`（この OpenAPI ドキュメントの版数）は別物です。また、`info.version` はサーバー側の API 実装の版数とも区別されます。

### ステップ2：エンドポイント（paths）と操作を追加する

`/todos` というパスに、`GET`（一覧取得）を追加します。トップレベルの `paths:` を重複定義しないよう、**ステップ1 で書いた既存の `paths: {}` を次の内容で置き換えます**。

```yaml
# ステップ1 の既存 paths: {} を丸ごと置き換える
paths:
  /todos:
    get:
      operationId: listTodos
      summary: TODO 一覧を取得する
      responses:
        "200":
          description: 取得に成功
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Todo"
```

| 項目 | 意味 | 初学者向け補足 |
|---|---|---|
| `/todos` | URL のパス部分 | `servers` の URL の後ろに連結される |
| `get` | HTTP メソッド | `post` / `put` / `patch` / `delete` なども同じ階層に並べる |
| `operationId` | 操作の一意な識別子 | **コード生成時の関数名**になる。全体で重複させない |
| `summary` | 1 行の要約 | Swagger UI の一覧に表示される |
| `responses` | 結果のパターン | 最低 1 つ必要。ステータスコードは**文字列**（`"200"`）で書くのが無難。ここでは `Todo` の配列を返す形を `$ref` で後述のステップ6 から参照している |

### ステップ3：パラメータ（parameters）を追加する

「状態で絞り込む」「件数を指定する」といったクエリパラメータを足します。

```yaml
      parameters:
        - name: status
          in: query
          description: 絞り込む状態
          schema:
            type: string
            enum: [open, done]
        - name: limit
          in: query
          description: 取得件数の上限
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
```

パラメータの置き場所は `in` で決まります。

| `in` の値 | 置き場所 | 例 |
|---|---|---|
| `query` | URL の `?` 以降 | `/todos?status=open&limit=10` |
| `path` | URL のパス内（**必須**） | `/todos/42` の `42` |
| `header` | HTTP ヘッダー | `X-Request-Id` |
| `cookie` | Cookie | `session` |

### ステップ4：リクエストボディ（requestBody）を追加する

TODO を新規作成する `POST` を書きます。

```yaml
    post:
      operationId: createTodo
      summary: TODO を作成する
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/TodoCreate"
            examples:
              simple:
                summary: 最小の例
                value:
                  title: 牛乳を買う
```

| 項目 | 意味 |
|---|---|
| `requestBody.required` | ボディが必須かどうか |
| `content` | **メディアタイプごと**に形を書く（`application/json` など） |
| `schema` | ボディの形。ここでは `$ref` で後述の部品を参照 |
| `examples` | Swagger UI の「Try it out」に初期値として出る |

### ステップ5：レスポンス（responses）を充実させる

成功だけでなく、失敗パターンも書くのが**良い API 仕様書**の条件です。

```yaml
      responses:
        "201":
          description: 作成に成功
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Todo"
        "400":
          description: 入力が不正
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Error"
        "401":
          description: 認証が必要
```

| ステータス | 意味 | 使いどころ |
|---|---|---|
| 200 | 成功 | 取得・更新の成功 |
| 201 | 作成成功 | POST で新規作成したとき |
| 204 | 成功（本文なし） | 削除成功など |
| 400 | 不正な要求 | 入力値エラー |
| 401 | 未認証 | トークンなし・期限切れ |
| 404 | 見つからない | 存在しない ID |

### ステップ6：部品化（components と $ref）で重複をなくす

同じ形（スキーマ）を何度も書くと、修正漏れの原因になります。`components` に 1 度だけ定義し、`$ref` で呼び出します。

```yaml
components:
  schemas:
    Todo:
      type: object
      required: [id, title, status]
      properties:
        id:
          type: integer
          examples: [42]
        title:
          type: string
          examples: [牛乳を買う]
        status:
          type: string
          enum: [open, done]
        dueDate:
          type: [string, "null"]
          format: date
    TodoCreate:
      type: object
      required: [title]
      properties:
        title:
          type: string
          minLength: 1
          maxLength: 200
        dueDate:
          type: [string, "null"]
          format: date
    Error:
      type: object
      required: [code, message]
      properties:
        code:
          type: string
          examples: [validation_error]
        message:
          type: string
          examples: [title は必須です]
```

```mermaid
flowchart LR
    Q1["paths の中の<br/>GET /todos"]:::ref
    Q2["paths の中の<br/>POST /todos"]:::ref
    Q3["components の中の<br/>schemas Todo<br/>1か所だけ定義"]:::def
    Q1 -- "$ref で参照" --> Q3
    Q2 -- "$ref で参照" --> Q3
    classDef ref fill:#f3f8ec,stroke:#5a8a1f,color:#1d3300
    classDef def fill:#fff4d6,stroke:#c28a00,color:#3a2a00,stroke-width:2px
```

| 書き方 | 意味 |
|---|---|
| `$ref: "#/components/schemas/Todo"` | 「同じファイル内の components.schemas.Todo を使う」 |
| `#` | 同じファイルの先頭 |
| `required` | 必ず存在すべき項目の一覧 |
| `type: [string, "null"]` | **OpenAPI 3.1 の書き方**で「文字列または null」。3.0 では `nullable: true` を使っていた |

> 💡 **3.0 と 3.1 の違いの代表例**　3.1 では JSON Schema の考え方に整合したため、null 許容の書き方が変わりました。古い記事のコードをそのままコピーすると、バージョン不一致で警告が出ることがあります。

### ステップ7：認証（security）を宣言する

「Bearer トークン（JWT など）で認証する」ことを宣言します。`securitySchemes` はトップレベルの `components:` を重複定義せず、**ステップ6 で書いた既存の `components:` 配下（`schemas:` と同じ階層）に追加**して既存のスキーマ定義を保持します。

```yaml
  # ステップ6 の既存 components: 配下（schemas: と同じ 2 スペース字下げ）に追加
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

続けて、トップレベルに `security` を追加します。

```yaml
security:
  - bearerAuth: []
```

| 手順 | 場所 | 内容 |
|---|---|---|
| ① 認証方式を定義 | `components.securitySchemes` | 方式の「名前」と種類（http / apiKey / oauth2 / openIdConnect） |
| ② 適用する | トップレベル `security` または操作ごとの `security` | どの方式を要求するか |

Swagger UI には **Authorize** ボタンが現れ、トークンを 1 度入力すると以降の Try it out で自動付与されます。

### ステップ8：タグ・サーバーを足して完成させる

`tags` で一覧をグループ化し、`servers` で接続先を示します。完成版は次のとおりです。**第5章でそのまま Swagger Editor に貼れます。**

```yaml
openapi: 3.1.0
info:
  title: Todo API
  summary: 学習用のシンプルな TODO 管理 API
  description: |
    Swagger 入門ガイド用のサンプル API です。
    TODO の作成・一覧・取得・削除ができます。
  version: 1.0.0
  license:
    name: Apache 2.0
    identifier: Apache-2.0
servers:
  - url: http://localhost:8000
    description: ローカル開発
  - url: https://api.example.com/v1
    description: 本番（例）
tags:
  - name: todos
    description: TODO の操作
security:
  - bearerAuth: []
paths:
  /todos:
    get:
      tags: [todos]
      operationId: listTodos
      summary: TODO 一覧を取得する
      parameters:
        - name: status
          in: query
          description: 絞り込む状態
          schema:
            type: string
            enum: [open, done]
        - name: limit
          in: query
          description: 取得件数の上限
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
      responses:
        "200":
          description: 取得に成功
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Todo"
        "401":
          description: 認証が必要
    post:
      tags: [todos]
      operationId: createTodo
      summary: TODO を作成する
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/TodoCreate"
            examples:
              simple:
                summary: 最小の例
                value:
                  title: 牛乳を買う
      responses:
        "201":
          description: 作成に成功
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Todo"
        "400":
          description: 入力が不正
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Error"
        "401":
          description: 認証が必要
  /todos/{todoId}:
    parameters:
      - name: todoId
        in: path
        required: true
        description: TODO の ID
        schema:
          type: integer
    get:
      tags: [todos]
      operationId: getTodo
      summary: TODO を 1 件取得する
      responses:
        "200":
          description: 取得に成功
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Todo"
        "404":
          description: 見つからない
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Error"
    delete:
      tags: [todos]
      operationId: deleteTodo
      summary: TODO を削除する
      responses:
        "204":
          description: 削除に成功
        "404":
          description: 見つからない
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Error"
components:
  schemas:
    Todo:
      type: object
      required: [id, title, status]
      properties:
        id:
          type: integer
          examples: [42]
        title:
          type: string
          examples: [牛乳を買う]
        status:
          type: string
          enum: [open, done]
        dueDate:
          type: [string, "null"]
          format: date
    TodoCreate:
      type: object
      required: [title]
      properties:
        title:
          type: string
          minLength: 1
          maxLength: 200
        dueDate:
          type: [string, "null"]
          format: date
    Error:
      type: object
      required: [code, message]
      properties:
        code:
          type: string
          examples: [validation_error]
        message:
          type: string
          examples: [title は必須です]
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

### 4-9. 書き終えたら確認する 5 つのポイント

| チェック | 見るべき点 |
|---|---|
| ① 字下げ | タブが混ざっていないか。親子関係が正しいか |
| ② `$ref` | 参照先の名前（大文字小文字含む）が `components` に存在するか |
| ③ `operationId` | ファイル全体で重複していないか |
| ④ レスポンス | 成功だけでなく代表的な失敗（400・401・404）を書いたか |
| ⑤ 例（examples） | Try it out で使える現実的な値が入っているか |

---

## 第5章 Swagger Editor で書いて検証する

### 5-1. Swagger Editor とは

ブラウザ上で OpenAPI（と AsyncAPI）を書くための編集ツールです。2022 年に登場した新世代の Editor は、VS Code と同じ **Monaco Editor** を土台にしており、補完・構文ハイライト・検証・定義へのジャンプなど IDE 的な機能を備えています。2025 年 12 月の公式ブログでは、OpenAPI 2.0 / 3.0.x / 3.1.0 と AsyncAPI 2.x に標準対応し、プラグインで拡張できる設計だと説明されています。さらに 2026 年 4 月には OpenAPI 3.2.0 への対応が発表されました。

```mermaid
flowchart LR
    E1["左：YAML を書く<br/>補完・エラー表示"]:::left
    E2["Swagger Editor"]:::core
    E3["右：Swagger UI で<br/>リアルタイム表示"]:::right
    E1 --> E2 --> E3
    classDef left fill:#f3f8ec,stroke:#5a8a1f,color:#1d3300
    classDef core fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55,stroke-width:2px
    classDef right fill:#fff4d6,stroke:#c28a00,color:#3a2a00
```

### 5-2. ハンズオン：Todo API を貼り付けて動かす

| 手順 | 操作 | 期待する結果 |
|---|---|---|
| ① | ブラウザで <a href="https://editor.swagger.io/" target="_blank" rel="noopener noreferrer">https://editor.swagger.io/</a> を開く | 左にサンプル、右にプレビューが表示される |
| ② | 左側のサンプルをすべて削除する | 右側が空になる |
| ③ | 第4章ステップ8の完成版 YAML を貼り付ける | 右側に **Todo API** と 4 つの操作（`/todos` の GET・POST、`/todos/{todoId}` の GET・DELETE）が現れる |
| ④ | 右側の `GET /todos` をクリックして展開する | パラメータ `status`・`limit` と、レスポンス例が見える |
| ⑤ | 画面右上の **Authorize** を押す | 認証入力ダイアログが開く（Bearer トークン用） |
| ⑥ | 左側の `openapi: 3.1.0` を `openapi: 9.9.9` に変えてみる | エラー表示が出る（元に戻す） |

> 💡 **ベストプラクティス**　**わざと壊してエラーを見る**習慣をつけると、実務で本物のエラーを見たとき慌てません。

<!-- -->

> ℹ️ **メニュー名に関する注意**　Editor は版（従来版 / 新世代版）によって、ファイルの保存・変換・コード生成のメニュー名や位置が異なります。画面のメニュー（File など）を実際に開いて確認してください。

### 5-3. わざと壊して学ぶ：4 つの典型エラー

| 症状 | 壊し方の例 | 直し方 |
|---|---|---|
| 字下げエラー | `responses:` の下の行を 1 スペースだけずらす | 兄弟要素は同じ字下げに揃える（2 スペース単位） |
| 参照が見つからない | `$ref: "#/components/schemas/Todoo"`（綴り違い） | `components.schemas` に実在する名前へ修正 |
| 必須項目の欠落 | `info` から `version` を消す | `info.title` と `info.version` を必ず書く |
| `operationId` の重複 | 2 つの操作に `listTodos` を付ける | 全体で一意にする（コード生成の関数名になるため） |

### 5-4. 手元で編集する選択肢

| 方法 | 向いている人 | 補足 |
|---|---|---|
| ブラウザの Swagger Editor | とにかく手軽に試したい | 保存はファイルとして手元に出力する |
| VS Code など普段のエディタ + Swagger UI のプレビュー | Git 管理しながら開発したい | `openapi.yaml` を Git に入れ、レビューは差分で行う |
| 他社製の OpenAPI エディタ | 3.2 の新機能を検証したい | 例：DeveloperHub が「Swagger Editor の後継を意識した」無料の 3.2 対応エディタを公開（2026 年） |

---

## 第6章 Swagger UI で API を読む・試す・公開する

### 6-1. 画面の読み方

| 画面の領域 | 何が表示されるか | 見るポイント |
|---|---|---|
| ヘッダー | タイトル・版数・説明・ライセンス | `info` の内容 |
| Servers 選択 | `servers` に書いた URL の一覧 | どの環境に送信するかの切り替え |
| Authorize ボタン | 認証情報の入力 | `securitySchemes` を定義すると表示される |
| タグ見出し | 操作のグループ | `tags` の名前と説明 |
| 操作の行 | メソッド名・パス・summary | GET は青、POST は緑、PUT は橙、DELETE は赤の配色が標準 |
| 展開した操作 | Parameters / Request body / Responses | 入力の形と、返ってくる形が分かる |
| Schemas | `components.schemas` の一覧 | 共通のデータ型の定義集 |

### 6-2. Try it out の流れ

```mermaid
sequenceDiagram
    participant D as 開発者
    participant U as Swagger UI<br/>ブラウザ上
    participant A as API サーバー
    D->>U: Try it out を押して値を入力
    D->>U: Execute を押す
    U->>A: HTTP リクエストを送信
    A-->>U: HTTP レスポンスを返す
    U-->>D: curl・URL・ステータス・本文を表示
```

**前提：** Swagger UI は API サーバーや認証の仕組み自体は起動しません。**Execute** でリクエストを送る前に、`servers` に指定した接続先（Todo API の例では `http://localhost:8000`）で稼働する API サーバーと認証設定が別途用意されている必要があります。認証が必要な操作は、先に画面右上の **Authorize** から認証情報を入力しておきます。

| 手順 | 操作 |
|---|---|
| ① | 操作を展開し **Try it out** を押す（入力欄が編集可能になる） |
| ② | パラメータや Request body を入力（examples があれば初期値になる） |
| ③ | **Execute** を押す |
| ④ | 下に表示される **curl コマンド・Request URL・Response body・Response headers** を確認する |

> ⚠️ **重要**　Try it out は**ブラウザから**実際の API にリクエストを送ります。接続先がローカルや別ドメインの場合、API 側で **CORS（クロスオリジン許可）** の設定が必要です。画面にエラーが出る典型原因の 1 つです（第13章）。

### 6-3. 公開方法の選択肢

| 方法 | 手軽さ | 向いている場面 |
|---|---|---|
| 静的 HTML に CDN で埋め込む | ◎ | 社内共有・小規模・最初の一歩 |
| Docker イメージで配信する | ○ | 社内サーバー・CI 上でのプレビュー |
| フレームワーク連携で自動配信する | ○ | アプリと一緒にデプロイ（第7章） |
| npm パッケージとして SPA に組み込む | △ | 自社ポータルへ統合 |

### 6-4. 実習：静的 HTML で Swagger UI を表示する

**準備：** 空のフォルダに、第4章で作った `openapi.yaml` と、次の `index.html` を置きます。

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <title>Todo API ドキュメント</title>
  <link rel="stylesheet"
        href="https://unpkg.com/swagger-ui-dist@5.35.0/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.35.0/swagger-ui-bundle.js"
          crossorigin></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: "./openapi.yaml",
        dom_id: "#swagger-ui",
        deepLinking: true
      });
    };
  </script>
</body>
</html>
```

**起動：** `index.html` をダブルクリックで開く（`file://`）と、ブラウザの制限で `openapi.yaml` を読めないことがあります。次のように簡易サーバーを立てると確実です。

```bash
python3 -m http.server 8080
```

ブラウザで `http://localhost:8080/` を開くと、Swagger UI が表示されます。

| 設定 | 意味 |
|---|---|
| `url` | 読み込む OpenAPI ファイルの場所 |
| `dom_id` | UI を描画する要素の CSS セレクタ |
| `deepLinking` | 操作ごとの URL（アンカー）で直接開けるようにする |

> 💡 **ベストプラクティス（サプライチェーン対策）**　CDN の URL には `@5` のような**範囲指定ではなく、固定バージョン**を書きます。範囲指定だと「今朝公開されたばかりの版」が利用者のブラウザで動くことになり、不具合や不正な版の混入リスクがあります。上のサンプルの 5.35.0 は例なので、導入時は最新の安定版を確認して固定してください。閉域網（インターネットに出られない環境）では CDN が読めないため、自社配信に切り替えます。

### 6-5. 実習：Docker で Swagger UI を動かす

6-4 で起動した Python 簡易サーバーが 8080 番ポートを使用中の場合は、先に `Ctrl+C` で停止してから実行してください（併用する場合は `-p 8081:8080` のようにホスト側ポートを変更し、`http://localhost:8081/` で開きます）。

```bash
docker run -p 8080:8080 \
  -e SWAGGER_JSON=/spec/openapi.yaml \
  -v "$(pwd)":/spec \
  docker.swagger.io/swaggerapi/swagger-ui
```

| オプション | 意味 |
|---|---|
| `-p 8080:8080` | 手元の 8080 番ポートをコンテナに接続 |
| `-e SWAGGER_JSON=...` | コンテナ内の OpenAPI ファイルの場所を指定 |
| `-v "$(pwd)":/spec` | 現在のフォルダをコンテナ内 `/spec` に見せる |
| `docker.swagger.io/swaggerapi/swagger-ui` | 公式イメージ。2025 年 1 月に案内されたレジストリの新しい URL |

### 6-6. よく使う設定

| 設定名 | 効果 | 使いどころ |
|---|---|---|
| `docExpansion` | 初期の展開状態（`list` / `full` / `none`） | 大きな API は `none` で見通しを良くする |
| `persistAuthorization` | リロードしても認証入力を保持する | 開発中のトークン入力の手間を減らす |
| `supportedSubmitMethods` | Try it out を許可するメソッドを制限する | `delete` を無効にして誤操作を防ぐ。公開用本番ドキュメント（第11章 S5）では空リスト `[]` を指定して Try it out を無効化する |
| `tryItOutEnabled` | 最初から Try it out を有効にする | 検証用ページ |

> ℹ️ **補足**　OpenAPI 3.2 の `query` メソッドが、Swagger UI の `supportedSubmitMethods` 既定値に含まれるよう修正されたのは 5.32.15（2026-09-04）です。新機能は**ツールの版**によって利用可否が変わる典型例です。

### 6-7. npm パッケージの選び方

| パッケージ | 特徴 | 選ぶ場面 |
|---|---|---|
| `swagger-ui` | 依存解決できる SPA 向けの通常モジュール | webpack 等を使うアプリに組み込む（公式が推奨） |
| `swagger-ui-dist` | 依存なしで配信できるが、サイズは大きい | サーバー側アプリや、依存解決ができない環境 |
| `swagger-ui-react` | React コンポーネント版 | React アプリに組み込む |

---

## 第7章 FastAPI と Spring Boot で自動生成する

### 7-1. 「コードから OpenAPI を自動生成する」仕組み

```mermaid
flowchart LR
    F1["アプリのコード<br/>型・アノテーション"]:::code
    F2["フレームワーク<br/>FastAPI・springdoc"]:::fw
    F3["OpenAPI 文書<br/>openapi.json など"]:::spec
    F4["Swagger UI<br/>自動で配信"]:::ui
    F1 --> F2 --> F3 --> F4
    classDef code fill:#f1f1f1,stroke:#888,color:#222
    classDef fw fill:#f3f8ec,stroke:#5a8a1f,color:#1d3300
    classDef spec fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55,stroke-width:2px
    classDef ui fill:#fff4d6,stroke:#c28a00,color:#3a2a00
```

### 7-2. FastAPI（Python）

FastAPI は、型ヒントと Pydantic モデルから OpenAPI を自動生成します。公式ドキュメントによると、既定で次の 3 つの URL が使えます。

| URL | 内容 |
|---|---|
| `/docs` | Swagger UI（対話型ドキュメント） |
| `/redoc` | ReDoc（もう 1 つの閲覧 UI） |
| `/openapi.json` | 生の OpenAPI 文書 |

**最小コード（`main.py`）：**

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(
    title="Todo API",
    version="1.0.0",
    description="Swagger 入門ガイド用のサンプル",
)


class TodoCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200, examples=["牛乳を買う"])


@app.post("/todos", status_code=201, tags=["todos"], summary="TODO を作成する")
async def create_todo(body: TodoCreate):
    return {"id": 1, "title": body.title, "status": "open"}
```

**起動と確認：**

```bash
pip install fastapi uvicorn
uvicorn main:app --reload
```

ブラウザで `http://127.0.0.1:8000/docs` を開き、`POST /todos` を **Try it out** してみましょう。`http://127.0.0.1:8000/openapi.json` で、自動生成された OpenAPI 文書そのものも見られます。

| カスタマイズ | 書き方 | 効果 |
|---|---|---|
| メタデータ | `FastAPI(title=..., version=..., description=...)` | `info` に反映 |
| タグの説明と順序 | `openapi_tags=[...]` | UI のグループ順を制御 |
| URL の変更 | `docs_url` / `redoc_url` / `openapi_url` | 公開パスを変更 |
| 無効化 | `docs_url=None` など | UI やスキーマの配信を止める（本番向け） |

> ℹ️ **補足**　FastAPI 公式ドキュメントには、「OpenAPI 3.1.0 および FastAPI 0.99.0 以降」でライセンスの `identifier` を使えるとあり、3.1 世代に対応していることが分かります。

### 7-3. Spring Boot（Java）

Spring Boot では **springdoc-openapi** が定番です。実行時にアプリを調べて OpenAPI を作り、公式の swagger-ui を自動配信します。

> ⚠️ **知っておくべき事実**　springdoc-openapi は**コミュニティ主体のプロジェクト**で、Spring Framework のコントリビューターが保守しているものではない、と公式 README に明記されています。

| Spring Boot の世代 | 使う springdoc-openapi | 備考 |
|---|---|---|
| 4.2.x | **3.2.1**（v3 最新、2026-11-20 公開） | v3.2.1 は Spring Boot 4.2 系、swagger-core 3.0、Jackson 3、swagger-ui 5.35.1 に基づく |
| 4.1.x | **3.1.x–3.2.x** | Spring Boot 4.1 系向け（v3 系列） |
| 4.0.x | **3.0.x** | Spring Boot 4.0 系向け（3.2.1 ではなく 3.0.x を使用） |
| 3.x | v2（例：2.8.x） | 公式ドキュメントに「Spring Boot 3.x 向け」と記載 |
| 2.x / 1.x | v1.8.0 が最後 | 保守終了系列 |

**Gradle の依存関係（Spring Boot 4.2 系の例）：**

```groovy
implementation 'org.springdoc:springdoc-openapi-starter-webmvc-ui:3.2.1'
```

WebFlux の場合は `springdoc-openapi-starter-webflux-ui` を使います。起動後の既定 URL は次のとおりです。

| URL | 内容 |
|---|---|
| `/swagger-ui.html` | Swagger UI（`swagger-ui/index.html` へ誘導される） |
| `/v3/api-docs` | OpenAPI（JSON） |
| `/v3/api-docs.yaml` | OpenAPI（YAML） |

**コントローラーへの注釈の例：**

```java
@RestController
@RequestMapping("/todos")
@Tag(name = "todos", description = "TODO の操作")
class TodoController {

    @Operation(summary = "TODO を 1 件取得する")
    @ApiResponse(responseCode = "200", description = "取得に成功")
    @ApiResponse(responseCode = "404", description = "見つからない")
    @GetMapping("/{todoId}")
    Todo get(@PathVariable long todoId) {
        // 実装は省略
        return null;
    }
}
```

| アノテーション | 役割 | OpenAPI での対応 |
|---|---|---|
| `@Tag` | グループ名と説明 | `tags` |
| `@Operation` | 操作の要約・説明 | `summary` / `description` |
| `@ApiResponse` | 返却パターン | `responses` |
| `@Schema` | モデルの項目説明 | `components.schemas` |

**Spring Security を使うとき：** 認証が必要な設定だと、ドキュメント URL も保護されてしまいます。開発環境で見せたい場合は、`/v3/api-docs/**`・`/swagger-ui/**`・`/swagger-ui.html` を許可対象に加えます（公開範囲は第11章を必ず確認）。

### 7-4. 連携方式の比較

| 観点 | FastAPI | Spring Boot（springdoc） |
|---|---|---|
| 生成の元 | 型ヒント + Pydantic | クラス構造 + Spring 設定 + アノテーション |
| 追加の設定 | ほぼ不要 | 依存関係を足すだけで動く |
| UI の URL | `/docs` | `/swagger-ui.html` |
| 文書の URL | `/openapi.json` | `/v3/api-docs` |
| 注意点 | 本番での `/docs` 公開を意識する | Boot の世代と springdoc の版の対応に注意 |

---

## 第8章 設計ファースト と コードファースト

OpenAPI の作り方には 2 つの流派があります。どちらが正解というわけではなく、チームの状況で選びます。

### 8-1. 2 つの進め方

```mermaid
flowchart TB
    subgraph DF["設計ファースト"]
        DF1["OpenAPI を先に書く"]:::step
        DF2["関係者でレビュー・合意"]:::step
        DF3["モック・SDK・雛形を生成"]:::step
        DF4["サーバーを実装"]:::step
        DF1 --> DF2 --> DF3 --> DF4
    end
    subgraph CF["コードファースト"]
        CF1["コードを先に書く"]:::step2
        CF2["注釈・型を付ける"]:::step2
        CF3["OpenAPI を自動生成"]:::step2
        CF4["Swagger UI で公開"]:::step2
        CF1 --> CF2 --> CF3 --> CF4
    end
    classDef step fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55
    classDef step2 fill:#fff4d6,stroke:#c28a00,color:#3a2a00
```

### 8-2. 比較表

| 観点 | 設計ファースト | コードファースト |
|---|---|---|
| 最初にやること | OpenAPI ファイルを書く | 実装コードを書く |
| 合意形成 | 実装前にレビューできる | 実装後に仕様が見える |
| フロントとの並行開発 | モックで先行できる | 実装完了を待ちがち |
| 仕様と実装のズレ | 実装側が仕様に追従できないとズレる | 自動生成なのでズレにくい |
| 学習コスト | OpenAPI の記述を覚える必要 | フレームワークの注釈を覚える |
| 向いている場面 | 公開 API・複数チーム・契約が重要 | 社内 API・小規模・スピード重視 |

### 8-3. どちらを選ぶか（判断フロー）

```mermaid
flowchart TB
    J1{"外部公開 API か<br/>複数チームで合意が必要か"}:::q
    J2{"実装前に<br/>フロントが先行したいか"}:::q
    J3["設計ファーストを推奨"]:::ans
    J4["コードファーストでも十分"]:::ans2
    J5["コードファースト +<br/>生成した OpenAPI を<br/>Git 管理してレビュー"]:::ans2
    J1 -- "はい" --> J3
    J1 -- "いいえ" --> J2
    J2 -- "はい" --> J3
    J2 -- "いいえ" --> J4
    J4 --> J5
    classDef q fill:#fff4d6,stroke:#c28a00,color:#3a2a00,stroke-width:2px
    classDef ans fill:#dff5e1,stroke:#2a8a3e,color:#0b3317
    classDef ans2 fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55
```

> 💡 **ベストプラクティス**　コードファーストでも、**生成された OpenAPI ファイルを Git にコミット**し、変更を差分でレビューすると「うっかり互換性を壊した」を早期発見できます（第12章）。

---

## 第9章 コード生成（Swagger Codegen と OpenAPI Generator）

### 9-1. できること

OpenAPI ファイルから、次のような成果物を生成できます。

| 生成物 | 用途 |
|---|---|
| クライアント SDK | 利用側が HTTP 呼び出しを手書きせずに済む |
| サーバーの雛形（スタブ） | ルーティングと型だけ作り、中身を実装する |
| ドキュメント・設定ファイル | 補助的な成果物 |

### 9-2. 2 つのツールの関係

| 観点 | Swagger Codegen | OpenAPI Generator |
|---|---|---|
| 運営 | SmartBear 主導 | コミュニティ主導 |
| 成り立ち | 元祖 | Swagger Codegen 2.3.1〜2.4.0 の間から派生したフォーク |
| ライセンス | — | Apache 2.0（変更なし） |
| 対応言語 | 公式ドキュメントでは 40 以上の言語 | 50 以上の言語・フレームワークとされる（第三者記事） |
| テンプレート | — | Mustache テンプレートで調整できる |
| 補足 | 公式ブランド「Swagger」の一部 | 移行ガイドあり。名称に Swagger の語を使うのは参照目的のみ（商標は SmartBear） |

フォークの理由として、OpenAPI Generator 側の Q&A は「Swagger Codegen 3.0.0 の方向性への意見の相違」「2.x と 3.x の二系統を保守する負担」「より速いリリースサイクル」「コミュニティ主導の開発」などを挙げています。

### 9-3. どちらを使うか（判断フロー）

```mermaid
flowchart TB
    C1{"Swagger Codegen の<br/>公式サポートを重視するか"}:::q
    C2{"対応言語の幅や<br/>コミュニティの<br/>更新速度を重視するか"}:::q
    C3["Swagger Codegen を検討"]:::ans
    C4["OpenAPI Generator を検討"]:::ans2
    C5["どちらも試して<br/>生成コードを比較する"]:::ans3
    C1 -- "はい" --> C3
    C1 -- "いいえ" --> C2
    C2 -- "はい" --> C4
    C2 -- "どちらでもない" --> C5
    classDef q fill:#fff4d6,stroke:#c28a00,color:#3a2a00,stroke-width:2px
    classDef ans fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55
    classDef ans2 fill:#dff5e1,stroke:#2a8a3e,color:#0b3317
    classDef ans3 fill:#f6eefb,stroke:#8a3fb5,color:#2b0f40
```

### 9-4. 実習：TypeScript のクライアントを生成する

OpenAPI Generator の CLI は npm ラッパー経由でも使えます（内部は Java で動くため JVM が必要）。

```bash
npx @openapitools/openapi-generator-cli generate \
  -i openapi.yaml \
  -g typescript-fetch \
  -o ./client
```

| オプション | 意味 |
|---|---|
| `-i` | 入力する OpenAPI ファイル |
| `-g` | 使う生成器の名前（言語・フレームワークごとに用意されている） |
| `-o` | 出力先フォルダ |

> ⚠️ **注意**　生成コードを手で直すと、**次に生成したとき上書きされて消えます**。直したいときは、テンプレートの調整・生成器の設定・生成されたコードを包む（ラップする）薄い層を自作する、のいずれかを選びます。

<!-- -->

> 💡 **ベストプラクティス**　`operationId` は生成コードの**関数名**になります。`listTodos` のような動詞 + 名詞のキャメルケースで、最初から決めておくと SDK が読みやすくなります。

---

## 第10章 OpenAPI 3.2 の新機能と追従方法

### 10-1. 3.2 で何が変わったか

OpenAPI Initiative と各解説記事によると、3.2.0（2025-09-19）の主な内容は次のとおりです。

| 新機能 | 内容 | 初学者向けの一言 |
|---|---|---|
| 構造化タグ | Tag Object に `summary`・`parent`（入れ子）・`kind`（用途分類）を追加 | これまで拡張（`x-tagGroups` など）で凌いでいた階層表示が標準化 |
| `QUERY` メソッド | 安全・冪等で「ボディ付きの検索」を表せる | 条件が複雑な検索を POST で代用せずに済む |
| `additionalOperations` | 仕様にない HTTP メソッドも記述できる | 独自メソッドを無理なく書く |
| `querystring` | クエリパラメータ全体を 1 つのスキーマとして定義 | 複雑なクエリ文字列を表現しやすい |
| ストリーミング・逐次データ | 連続データ系のメディアタイプを正式にサポート | 「延々とデータが流れる」API を曖昧な記述にしなくて済む |
| セキュリティ強化 | OAuth 2.0 デバイス認可フロー、OAuth 2.0 サーバーメタデータ | テレビや IoT などの入力が不便な端末の認証を記述 |
| 例の意味の明確化 | `dataValue` と `serializedValue` などで、データ値と直列化された表現を区別 | 例のズレによる表示差を減らす |
| サーバー名 | Server Object に `name` を追加 | 環境の識別がしやすい |

### 10-2. 書き方の例

**入れ子のタグ（3.1 の拡張から 3.2 の標準へ）：**

```yaml
openapi: 3.2.0
info:
  title: Shop API
  version: 1.0.0
tags:
  - name: products
    summary: 商品
    kind: nav
  - name: books
    summary: 書籍
    parent: products
    kind: nav
paths: {}
```

**QUERY メソッド（検索条件をボディで渡す）：**

```yaml
paths:
  /products/search:
    query:
      operationId: searchProducts
      summary: 商品を検索する
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                keyword:
                  type: string
      responses:
        "200":
          description: 検索結果
```

> ℹ️ **補足**　OpenAPI 3.2.1 では `kind` に任意の文字列を指定できます。OpenAPI Initiative の登録簿（レジストリ）は許可される値を制限するものではなく、一般的な値を一覧化したものです。代表的な値は最新のレジストリで確認してください。

### 10-3. 3.1 から 3.2 へ上げる手順

OpenAPI の学習サイト learn.openapis.org の移行ガイドは、**3.2 は 3.1 との完全な後方互換性があり、3.0 から 3.1 のときのような破壊的変更はない**と説明しています。

```mermaid
flowchart TB
    M1["STEP1：使っているツールが<br/>3.2 に対応しているか確認"]:::s
    M2["STEP2：openapi の値を<br/>3.1.x から 3.2.0 へ変更"]:::s
    M3["STEP3：Editor や Lint で<br/>検証して警告を確認"]:::s
    M4["STEP4：独自拡張を<br/>標準機能へ置き換える"]:::s
    M5["STEP5：新機能を<br/>必要な所から採用"]:::s
    M1 --> M2 --> M3 --> M4 --> M5
    classDef s fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55
```

| 確認項目 | 具体的に見るもの |
|---|---|
| Swagger のツール | Swagger UI / Client / Editor / ApiDOM は 3.2.0 に対応（2026-04-10 発表）。Swagger Client 3.37.x は 2.0・3.0.x・3.1.0・3.2.0 を対応版として明記 |
| ライブラリのバージョン | 自分の環境の Swagger UI や springdoc の版が 3.2 対応を明記しているか（Swagger の 3.2.0 対応発表は 2026-04 なので、それ以降の版を選ぶ） |
| コード生成 | 使う生成器が 3.2 をどこまで扱えるか（個別に確認） |
| 他ツール | Lint・モック・ゲートウェイが 3.2 に対応しているか |

### 10-4. 仕様の版管理について知っておくこと

| 事実 | 内容 | 出典の種類 |
|---|---|---|
| 最新版 | 3.2.1（2026-09-10）。3.2.0 の誤りの修正と明確化が中心（`$ref` の説明、パーセントエンコードの解説、リクエストボディの注意点など） | 公式 GitHub リリース・公式仕様ページ |
| 公開の経緯 | 3.2.1 は予定より 20 日早く公開されたと API Evangelist のニュースレターが報告 | 業界ニュースレター |
| 正本 | spec.openapis.org の HTML 版が正式な版（以前は GitHub 上の Markdown が正本） | 公式 GitHub リリースノート |
| スキーマの扱い | 仕様の文章と機械可読スキーマは**別の系統**で公開され、スキーマの日付は仕様の版番号と対応しない（3.2 系のスキーマは 2025-09-17、2025-11-23、2026-08-30、2026-11-12 の反復がある） | 公式スキーマ一覧・ニュースレター |
| 今後 | リポジトリの開発方針の記述では、3.3 が開発中、4.0（Moonwalk）は議論段階 | 公式リポジトリ |

> 💡 **ベストプラクティス**　「最新版を使う」より「**チームのツールが確実に対応している版を使う**」を優先します。新機能（QUERY など）が必要になったタイミングで上げるのが安全です。

---

## 第11章 セキュリティと本番運用の注意点

### 11-1. Swagger UI は「API の地図」を見せる道具

Swagger UI や `openapi.json` を公開するということは、**エンドポイント一覧・パラメータ・データ型という「API の地図」**を相手に渡すことでもあります。OWASP API Security Top 10（2023 年版）は、**API9:2023 不適切なインベントリ管理（Improper Inventory Management）**として、把握できていない API・古い版・文書化されていないエンドポイントが攻撃の足がかりになることを警告しています。OWASP が推奨する対策には、「オープンな標準を使って文書生成を自動化し CI/CD に組み込む」ことと、「本番だけでなく**すべての版**に多層の防御を実装する」ことが含まれます。

つまり、**OpenAPI による棚卸しは防御に役立つ一方、無防備に公開すると逆に攻撃者の助けになり得ます。**

### 11-2. 公開してよいかの判断フロー

```mermaid
flowchart TB
    S1{"本番環境か<br/>（社内専用の本番を含む）"}:::q
    S1b{"インターネットから<br/>到達できるか"}:::q
    S2{"ドキュメントの読者は<br/>誰か"}:::q
    S3["無効化する<br/>または認証の背後に置く"]:::ng
    S4["社内 SSO・VPN 越しに公開<br/>読み取り専用で運用"]:::mid
    S5["公開用に切り出した<br/>OpenAPI だけを公開<br/>supportedSubmitMethods: [] で Try it out 無効"]:::ok
    S6["非公開の開発・検証環境のみ<br/>Try it out を許可"]:::ok
    S1 -- "はい（本番環境）" --> S2
    S1 -- "いいえ（開発・検証環境）" --> S1b
    S1b -- "はい（外部到達可）" --> S2
    S1b -- "いいえ（非公開のみ）" --> S6
    S2 -- "不特定多数" --> S5
    S2 -- "社内のみ" --> S4
    S2 -- "不明・決めていない" --> S3
    classDef q fill:#fff4d6,stroke:#c28a00,color:#3a2a00,stroke-width:2px
    classDef ng fill:#fde4e4,stroke:#c0392b,color:#4a0f0f
    classDef mid fill:#fff4d6,stroke:#c28a00,color:#3a2a00
    classDef ok fill:#dff5e1,stroke:#2a8a3e,color:#0b3317
```

### 11-3. 環境ごとの設定例

| 目的 | FastAPI | Spring Boot（springdoc） |
|---|---|---|
| 本番で UI を止める | `FastAPI(docs_url=None, redoc_url=None)` | `springdoc.swagger-ui.enabled=false` |
| 本番で OpenAPI 文書も止める | `FastAPI(openapi_url=None)`（UI も使えなくなる） | `springdoc.api-docs.enabled=false` |
| 公開パスを変更する | `docs_url="/internal/docs"` など | `springdoc.swagger-ui.path=...` |

> 💡 **ベストプラクティス**　Spring Boot では `application-prod.properties` のようにプロファイルで本番だけ無効化すると、設定ミスで開発用の UI が本番に残る事故を防げます。「パスを変えるだけ」は**隠蔽であって防御ではない**点に注意してください。

### 11-4. 書いてはいけないもの・気をつけるもの

| 項目 | リスク | 対策 |
|---|---|---|
| `examples` の実データ | 個人情報・本物のトークンが漏れる | **架空のデータ**だけを書く |
| `servers` の URL | 社内ホスト名・ステージング環境が見える | 公開版では本番 URL のみにする |
| `description` の内部メモ | 内部事情・脆弱性のヒントが漏れる | 公開前にレビューする |
| Try it out の許可メソッド | 本番データを誤って削除・更新される | `supportedSubmitMethods` で制限する |
| 認証の入力 | 画面共有・スクリーンショットでトークンが映る | 検証用の期限付きトークンを使う |

### 11-5. 配信するライブラリ自体の安全性

| 観点 | 内容 |
|---|---|
| 固定バージョン | CDN には範囲指定でなく**固定の版**を指定する。ある Go 製プロダクトの実装コメントは、「`@5` のようなタグは今朝公開された版に解決され、認証済み管理者のブラウザで実行される」ことを理由に、Swagger UI の資産を CDN から取得せず**同梱**していると説明している |
| 閉域網 | CDN に出られない環境では、静的資産を自社配信する |
| 更新 | Swagger UI のリリースには依存ライブラリの脆弱性対応（DOMPurify、Docker ベースイメージなど）が頻繁に含まれる。**定期的に更新する** |
| 同居する認証設定 | Spring Security でドキュメント URL を許可リストに入れる場合は、本番では外す |

---

## 第12章 CI/CD と AI 時代の Swagger

### 12-1. OpenAPI を「開発の中心」に置くパイプライン

```mermaid
flowchart LR
    P1["プルリクエスト<br/>openapi.yaml を変更"]:::s
    P2["検証・Lint<br/>構文と命名規約"]:::s
    P3["差分検査<br/>破壊的変更の検出"]:::s
    P4["契約テスト<br/>実装と仕様の一致"]:::s
    P5["SDK 生成<br/>ドキュメント公開"]:::s
    P1 --> P2 --> P3 --> P4 --> P5
    classDef s fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55
```

| ステージ | 目的 | 補足 |
|---|---|---|
| 検証・Lint | 構文エラーと社内ルール違反の早期発見 | 命名規則・必須の説明文などを自動チェック。Swagger の商用版にはスタイルチェックやガバナンス機能がある |
| 差分検査 | 互換性を壊す変更（項目削除・必須化など）の検出 | 「ブロックする」運用にすると事故が減る |
| 契約テスト | 実装が OpenAPI どおりに動くか確認 | Swagger Contract Testing の訴求は「API の破壊的変更のブロック」 |
| 公開 | 最新の仕様を常に反映 | 手書きドキュメントより陳腐化しにくい |

### 12-2. AI 時代の位置づけ

swagger.io のトップページは、「AI が API を書き、Swagger がそれを正しく保つ」という趣旨のメッセージを掲げ、**Swagger MCP Server** が Claude・Cursor・ChatGPT・AWS Kiro・GitHub Copilot にガバナンスチェックを持ち込める、と案内しています。また、Swagger の OpenAPI 3.2.0 対応は、AI 支援の開発を全面的に使って従来より短期間で実現したと公式ブログで述べられています。springdoc-openapi にも MCP 連携用のモジュールが用意されています。

| 実務での意味 | 内容（筆者の整理） |
|---|---|
| 仕様が AI の「入力」になる | 説明文・例・`operationId` が丁寧な OpenAPI ほど、AI エージェントが API を正しく呼びやすい |
| 仕様が AI の「出力の検証基準」になる | AI が書いたコードやエンドポイントが、OpenAPI の契約に合っているかを機械的に確認できる |
| 人間の責任は変わらない | 自動生成された仕様でも、公開範囲・認可・個人情報の扱いは**人が**確認する |

---

## 第13章 つまずきポイントと対処表

| 症状 | よくある原因 | 対処 |
|---|---|---|
| UI に「Failed to load API definition」 | `url` の誤り、`file://` で開いている、CORS | URL を確認し、簡易サーバー経由で開く。別サーバーなら CORS を許可 |
| Try it out で「Failed to fetch」 | CORS、HTTPS ページから HTTP の API を呼ぶ（混在コンテンツ）、自己署名証明書 | API 側の CORS 設定、`servers` の URL とスキームを見直す |
| 「No operations defined in spec!」 | `paths` が空、字下げ崩れで `paths` の中身が認識されない | Editor で構文エラーを確認 |
| 「Unable to render this definition」 | `openapi` / `swagger` の値が不正・欠落 | 先頭行を `openapi: 3.1.0` などの正しい形にする |
| Authorize したのに 401 | トークン入力欄に `Bearer`（後ろの空白を含む）まで入れた、スキームの設定ミス | `type: http` + `scheme: bearer` の場合は**トークン本体だけ**を入れる |
| 「Could not resolve reference」 | `$ref` の綴り違い、参照先の欠落 | `#/components/schemas/名前` が実在するか確認 |
| 警告「operationId が重複」 | 同じ名前を複数の操作に付けた | 全体で一意にする |
| Spring で `/swagger-ui.html` が 404 | 依存関係が `-api` のみ、Boot と springdoc の世代不一致、Security による遮断、コンテキストパス | 依存を `-ui` 付きにする。世代の対応表（第7章）を確認。リバースプロキシ配下ではパスの付与方法も確認（Spring Boot 4.2 は `X-Forwarded-Prefix` を既定で無視する） |
| FastAPI の `/docs` が真っ白 | 閉域網で UI の資産を読み込めない（FastAPI は既定で CDN から UI の資産を読み込む） | 公式ドキュメントにある UI 資産の自前配信（セルフホスティング）に切り替える |
| 古いツールが 3.x を読めない | OpenAPI 2.0 専用ツール（例：go-swagger は 3.x 非対応と明記） | ツールを OpenAPI 3.x 対応のものにする、または仕様を 2.0 に変換する |
| 生成コードの修正が消えた | 再生成による上書き | テンプレート調整や薄いラッパー層で対応（第9章） |

---

## 第14章 学習ロードマップ・練習課題・チェックリスト

### 14-1. 学習ロードマップ

```mermaid
flowchart LR
    L1["段階1<br/>用語と全体像<br/>第0〜3章"]:::s1
    L2["段階2<br/>OpenAPI を書く<br/>第4〜5章"]:::s2
    L3["段階3<br/>UI で公開・試す<br/>第6章"]:::s3
    L4["段階4<br/>自動生成・コード生成<br/>第7〜9章"]:::s4
    L5["段階5<br/>運用・セキュリティ<br/>第11〜12章"]:::s5
    L6["段階6<br/>最新仕様の追従<br/>第10章"]:::s6
    L1 --> L2 --> L3 --> L4 --> L5 --> L6
    classDef s1 fill:#f1f1f1,stroke:#888,color:#222
    classDef s2 fill:#e7f0ff,stroke:#2f5bd8,color:#0b1f55
    classDef s3 fill:#f3f8ec,stroke:#5a8a1f,color:#1d3300
    classDef s4 fill:#fff4d6,stroke:#c28a00,color:#3a2a00
    classDef s5 fill:#fde4e4,stroke:#c0392b,color:#4a0f0f
    classDef s6 fill:#f6eefb,stroke:#8a3fb5,color:#2b0f40
```

| 段階 | ゴール | 目安時間（筆者の想定） |
|---|---|---|
| 1 | Swagger / OpenAPI / Swagger UI の違いを自分の言葉で説明できる | 30 分 |
| 2 | 空のファイルから Todo API を書き、エラーなく検証できる | 2〜3 時間 |
| 3 | 静的 HTML か Docker で自分の API を Swagger UI 表示できる | 1 時間 |
| 4 | 使っているフレームワークで OpenAPI を自動生成し、SDK を 1 つ作る | 半日 |
| 5 | 本番での公開方針を決め、CI に検証を組み込める | 半日 |
| 6 | 3.2 の新機能の採否を判断できる | 1 時間 |

### 14-2. 練習課題

| 課題 | やること | 合格の目安 |
|---|---|---|
| 課題1 | 第4章のサンプルに `PUT /todos/{todoId}`（更新）を追加する | Editor でエラーがなく、UI に表示される |
| 課題2 | `components.schemas` に共通の `status` スキーマ（例：`TodoStatus`）を作成して `archived` を追加し、`Todo` と `TodoCreate`（`status` プロパティを追加）の両方から `$ref` で参照する | `Todo` と `TodoCreate` の両方が共通スキーマを `$ref` で参照しており、値の追加が 1 か所の修正で済んでいる |
| 課題3 | `404` と `400` のエラー応答を共通部品（`components.responses`）にまとめる | 複数の操作から `$ref` で参照している |
| 課題4 | 静的 HTML で表示し、`supportedSubmitMethods` から `delete` を除外する | UI で削除が実行できなくなる |
| 課題5 | 自分のプロジェクトの FastAPI または Spring Boot で `/docs` か `/swagger-ui.html` を表示する | 実在のエンドポイントが一覧に出る |
| 課題6 | 本番で UI を無効にする設定を入れ、環境ごとに動作を確認する | 開発では表示され、本番では表示されない |
| 課題7 | OpenAPI Generator で TypeScript クライアントを生成し、1 つの API を呼ぶ | 生成した関数で `listTodos` が呼べる |

### 14-3. 理解度チェック

| 質問 | 答えの要点 |
|---|---|
| Swagger と OpenAPI の違いは？ | OpenAPI は仕様、Swagger は仕様を扱うツール群（歴史的には仕様の元の名前でもある） |
| `info.version` と `openapi` の違いは？ | 前者はこの OpenAPI ドキュメントの版数（API 実装の版数とも別物）、後者は OpenAPI 仕様の版数 |
| `$ref` は何のためにある？ | 共通部品の再利用と重複の排除 |
| 設計ファーストの利点は？ | 実装前にレビューでき、モックで先行開発できる |
| 本番で Swagger UI を公開する際の注意は？ | API の地図が見えるため、認証・無効化・公開範囲の設計が必要（OWASP API9:2023） |
| CDN の URL をなぜ固定する？ | 範囲指定だと新しく公開された版が勝手に動き、サプライチェーンのリスクになる |

### 14-4. 総合チェックリスト

- [ ] Swagger・OpenAPI・Swagger UI・Swagger Editor・Codegen の役割を説明できる
- [ ] `openapi.yaml` の先頭行で仕様の世代を見分けられる
- [ ] `paths` / `components` / `$ref` / `security` の役割を説明できる
- [ ] Swagger Editor で構文エラーを読み取り、修正できる
- [ ] Swagger UI で Try it out を実行し、curl とレスポンスを確認できる
- [ ] 静的 HTML か Docker で Swagger UI を表示できる
- [ ] 使っているフレームワークの自動生成の URL を言える
- [ ] 設計ファーストとコードファーストの違いを説明できる
- [ ] Swagger Codegen と OpenAPI Generator の違いを説明できる
- [ ] 本番での UI 公開の可否を判断する基準を持っている
- [ ] CDN の固定バージョンや閉域網対応の理由を説明できる
- [ ] OpenAPI 3.2 の主な新機能を 3 つ挙げられる

---

## 用語集

| 用語 | 意味 |
|---|---|
| API | ソフトウェア同士が機能やデータをやり取りするための窓口 |
| REST API | HTTP を使い、URL とメソッドで資源を操作する設計スタイルの API |
| OpenAPI Specification（OAS） | HTTP API を記述するベンダー中立の標準仕様。旧称 Swagger Specification |
| OpenAPI Description（OAD） | OAS に従って書かれた 1 つ以上の文書（ファイル）の総称 |
| OpenAPI Initiative（OAI） | OAS を保守・推進するコンソーシアム。Linux Foundation 配下 |
| Swagger UI | OpenAPI を対話型ドキュメントとして表示するツール |
| Swagger Editor | ブラウザで OpenAPI / AsyncAPI を編集・検証するツール |
| Swagger Codegen | OpenAPI から SDK やサーバー雛形を生成するツール |
| OpenAPI Generator | Swagger Codegen から派生したコミュニティ版のコード生成ツール |
| Swagger Core | Java で OpenAPI を扱うライブラリ（アノテーション連携の基盤） |
| ApiDOM | 複数の API 記述言語を統一的な構造で扱う Swagger の基盤 |
| AsyncAPI | イベント駆動 API を記述する仕様。Swagger Editor が対応 |
| operationId | 操作の一意な識別子。コード生成時の関数名になる |
| `$ref` | 他の定義を参照する記法。重複を避けるために使う |
| components | 再利用する部品（スキーマ・レスポンス・認証方式など）の置き場 |
| スキーマ（Schema） | データの形（型・必須項目・制約）の定義 |
| securityScheme | 認証方式の定義（http・apiKey・oauth2・openIdConnect） |
| タグ（Tag） | 操作をグループ化する仕組み。3.2 で入れ子や用途分類に対応 |
| CORS | ブラウザが別オリジンの API を呼べるかを制御する仕組み |
| Try it out | Swagger UI から実際にリクエストを送る機能 |
| 設計ファースト | OpenAPI を先に書いてから実装する進め方 |
| コードファースト | 実装を先に書き、そこから OpenAPI を生成する進め方 |
| 契約テスト | 実装が仕様（契約）どおりに動くかを検証するテスト |
| ReDoc | OpenAPI を閲覧するための別の UI |
| springdoc-openapi | Spring Boot 向けに OpenAPI と Swagger UI を自動生成するライブラリ |

---

## 第15章 参考ソースと根拠一覧

### 15-1. 参照方針

- 基準日は **2026年11月29日**。この日までに公開・更新された情報を検索して確認しました
- 仕様と各ツールの**公式・一次情報**を最優先し、OpenAPI の策定や主要ツールの保守に関わる開発者の発信と、業界ウォッチャーの記事で補強しました
- 公式ページの表示が古い場合（例：最新版を 3.2.0 と表示）は、公式の仕様ページやリリースページを優先しました

### 15-2. 公式・一次情報

| 区分 | 内容 | URL |
|---|---|---|
| Swagger 公式 | トップページ（製品群・OSS ツール・AI 関連の案内） | <a href="https://swagger.io/" target="_blank" rel="noopener noreferrer">https://swagger.io/</a> |
| Swagger 公式 | OpenAPI 3.2.0 対応の発表（2026-04-10、Robert Hebel 氏） | <a href="https://swagger.io/blog/swagger-launches-support-for-openapi-3-2-0/" target="_blank" rel="noopener noreferrer">https://swagger.io/blog/swagger-launches-support-for-openapi-3-2-0/</a> |
| Swagger 公式 | 新世代 Swagger Editor の技術解説（2025-12-05、Oliwia Rogala 氏） | <a href="https://swagger.io/blog/inside-the-new-swagger-editor/" target="_blank" rel="noopener noreferrer">https://swagger.io/blog/inside-the-new-swagger-editor/</a> |
| Swagger 公式（SmartBear） | 新世代 Swagger Editor の発表（2022-09-08、公式プレスリリース） | <a href="https://smartbear.com/news/news-releases/next-generation-swagger-editor-supports-asyncapi-s/" target="_blank" rel="noopener noreferrer">https://smartbear.com/news/news-releases/next-generation-swagger-editor-supports-asyncapi-s/</a> |
| Swagger 公式 | OpenAPI と Swagger の説明ドキュメント | <a href="https://swagger.io/docs/specification/about/" target="_blank" rel="noopener noreferrer">https://swagger.io/docs/specification/about/</a> |
| Swagger 公式 | OpenAPI 仕様ページ | <a href="https://swagger.io/specification/" target="_blank" rel="noopener noreferrer">https://swagger.io/specification/</a> |
| OAI 公式 | OpenAPI Specification v3.2.1（正式版の HTML、改訂履歴） | <a href="https://spec.openapis.org/oas/v3.2.1.html" target="_blank" rel="noopener noreferrer">https://spec.openapis.org/oas/v3.2.1.html</a> |
| OAI 公式 | 仕様のバージョン一覧とスキーマの反復 | <a href="https://spec.openapis.org/oas/" target="_blank" rel="noopener noreferrer">https://spec.openapis.org/oas/</a> |
| OAI 公式 | GitHub リリース（3.2.1 のリリースノート） | <a href="https://github.com/OAI/OpenAPI-Specification/releases" target="_blank" rel="noopener noreferrer">https://github.com/OAI/OpenAPI-Specification/releases</a> |
| OAI 公式 | 学習サイト：はじめに | <a href="https://learn.openapis.org/" target="_blank" rel="noopener noreferrer">https://learn.openapis.org/</a> |
| OAI 公式 | 学習サイト：導入（OAS とは） | <a href="https://learn.openapis.org/introduction" target="_blank" rel="noopener noreferrer">https://learn.openapis.org/introduction</a> |
| OAI 公式 | 学習サイト：3.1 から 3.2 への移行ガイド | <a href="https://learn.openapis.org/upgrading/v3.1-to-v3.2.html" target="_blank" rel="noopener noreferrer">https://learn.openapis.org/upgrading/v3.1-to-v3.2.html</a> |
| OAI 公式 | ニュースレター（3.2.0 の機能紹介） | <a href="https://www.openapis.org/?p=4078" target="_blank" rel="noopener noreferrer">https://www.openapis.org/?p=4078</a> |
| OAI 公式 | ニュースレター（3.2.0 / 3.1.2 リリースと貢献者） | <a href="https://www.openapis.org/?p=4090" target="_blank" rel="noopener noreferrer">https://www.openapis.org/?p=4090</a> |
| OAI 公式 | ニュースレター（3.2 への反響と今後） | <a href="https://www.openapis.org/?p=4135" target="_blank" rel="noopener noreferrer">https://www.openapis.org/?p=4135</a> |
| Swagger UI | リポジトリ（README・互換性表） | <a href="https://github.com/swagger-api/swagger-ui" target="_blank" rel="noopener noreferrer">https://github.com/swagger-api/swagger-ui</a> |
| Swagger UI | リリース一覧 | <a href="https://github.com/swagger-api/swagger-ui/releases" target="_blank" rel="noopener noreferrer">https://github.com/swagger-api/swagger-ui/releases</a> |
| Swagger Client | リポジトリ（3.37.x と対応する仕様の表） | <a href="https://github.com/swagger-api/swagger-client" target="_blank" rel="noopener noreferrer">https://github.com/swagger-api/swagger-client</a> |
| OpenAPI Generator | 移行ガイド（Swagger Codegen からのフォークの経緯） | <a href="https://raw.githubusercontent.com/OpenAPITools/openapi-generator/master/docs/migration-from-swagger-codegen.md" target="_blank" rel="noopener noreferrer">https://raw.githubusercontent.com/OpenAPITools/openapi-generator/master/docs/migration-from-swagger-codegen.md</a> |
| OpenAPI Generator | フォークの理由を説明する Q&A | <a href="https://github.com/OpenAPITools/openapi-generator/blob/master/docs/qna.md" target="_blank" rel="noopener noreferrer">https://github.com/OpenAPITools/openapi-generator/blob/master/docs/qna.md</a> |

### 15-3. 著名な開発者・メンテナーの発信

| 発信者 | 内容 | URL |
|---|---|---|
| Lorna Mitchell 氏（OpenAPI の主要貢献者。3.2.0 の貢献者として OAI が名指しし、3.2.1 のリリースも担当） | 3.2.1 のリリースノート | <a href="https://github.com/OAI/OpenAPI-Specification/releases" target="_blank" rel="noopener noreferrer">https://github.com/OAI/OpenAPI-Specification/releases</a> |
| Kin Lane 氏運営の API Evangelist | 3.2.1 の公開経緯と、仕様・スキーマが別系統で公開される運用の解説（2026-09-14 週） | <a href="https://newsletters.apievangelist.com/specifications/2026/09/14/week-of-2026-09-13/" target="_blank" rel="noopener noreferrer">https://newsletters.apievangelist.com/specifications/2026/09/14/week-of-2026-09-13/</a> |
| Sebastián Ramírez 氏（FastAPI の作者）の公式ドキュメント | `/docs`・`/redoc`・`/openapi.json` と URL 設定の公式説明 | <a href="https://fastapi.tiangolo.com/tutorial/metadata" target="_blank" rel="noopener noreferrer">https://fastapi.tiangolo.com/tutorial/metadata</a> |
| Bruno Nasslahsen 氏（springdoc-openapi のメンテナー） | v3.2.1（2026-11-20）のリリースノート | <a href="https://github.com/springdoc/springdoc-openapi/releases/tag/v3.2.1" target="_blank" rel="noopener noreferrer">https://github.com/springdoc/springdoc-openapi/releases/tag/v3.2.1</a> |
| springdoc-openapi チーム | README・導入手順・世代の対応 | <a href="https://github.com/springdoc/springdoc-openapi" target="_blank" rel="noopener noreferrer">https://github.com/springdoc/springdoc-openapi</a> |
| springdoc-openapi チーム | 公式ドキュメント（v3 系の導入） | <a href="https://springdoc.org/" target="_blank" rel="noopener noreferrer">https://springdoc.org/</a> |

### 15-4. 補足資料（解説記事・実装事例）

| 内容 | URL |
|---|---|
| OpenAPI 3.2.0 の新機能解説（Nordic APIs） | <a href="https://nordicapis.com/whats-new-in-openapi-specification-v3-2-0" target="_blank" rel="noopener noreferrer">https://nordicapis.com/whats-new-in-openapi-specification-v3-2-0</a> |
| OpenAPI の概要と版の一覧（API7.ai、2026 年 10 月時点の最新を 3.2.1 と記載） | <a href="https://api7.ai/learning-center/api-101/openapi-specification" target="_blank" rel="noopener noreferrer">https://api7.ai/learning-center/api-101/openapi-specification</a> |
| OpenAPI Specification の沿革（Wikipedia。最新版の記載は 3.2.0 のままで古い） | <a href="https://en.wikipedia.org/wiki/OpenAPI_Specification" target="_blank" rel="noopener noreferrer">https://en.wikipedia.org/wiki/OpenAPI_Specification</a> |
| Swagger UI 5.35.x の公開日の確認（依存更新の記録） | <a href="https://github.com/cessda/cessda.cvs.two/pull/1541" target="_blank" rel="noopener noreferrer">https://github.com/cessda/cessda.cvs.two/pull/1541</a> |
| Swagger UI 5.35.0 の公開日の確認（依存更新の記録） | <a href="https://github.com/BrentIO/SkyFollower/pull/2576" target="_blank" rel="noopener noreferrer">https://github.com/BrentIO/SkyFollower/pull/2576</a> |
| go-swagger（Swagger 2.0 専用であることの確認） | <a href="https://github.com/go-swagger/go-swagger" target="_blank" rel="noopener noreferrer">https://github.com/go-swagger/go-swagger</a> |
| OpenAPI Generator の概要と比較（Fern） | <a href="https://buildwithfern.com/post/openapi-generator-cli-vs-fern" target="_blank" rel="noopener noreferrer">https://buildwithfern.com/post/openapi-generator-cli-vs-fern</a> |
| OWASP API9:2023 の解説（Barracuda） | <a href="https://blog.barracuda.com/2023/08/08/owasp-top-10-api-improper-inventory-management" target="_blank" rel="noopener noreferrer">https://blog.barracuda.com/2023/08/08/owasp-top-10-api-improper-inventory-management</a> |
| OWASP API9:2023 の解説（Palo Alto Networks） | <a href="https://www.paloaltonetworks.com/cyberpedia/improper-inventory-management-api9" target="_blank" rel="noopener noreferrer">https://www.paloaltonetworks.com/cyberpedia/improper-inventory-management-api9</a> |
| 公式 Swagger UI の資産を同梱する理由の実装コメント（Go 製プロダクト） | <a href="https://pkg.go.dev/github.com/Azimuthal-HQ/azimuthal/internal/core/api/swaggerui" target="_blank" rel="noopener noreferrer">https://pkg.go.dev/github.com/Azimuthal-HQ/azimuthal/internal/core/api/swaggerui</a> |
| FastAPI の Swagger UI 資産の既定 CDN を示すプラグインのページ | <a href="https://pypi.org/project/fastapi-swagger/0.4.67/" target="_blank" rel="noopener noreferrer">https://pypi.org/project/fastapi-swagger/0.4.67/</a> |
| 3.2 対応の他社製 OpenAPI エディタの紹介（DeveloperHub） | <a href="https://developerhub.io/blog/meet-your-new-openapi-editor-a-modern-alternative-to-swagger-editor/" target="_blank" rel="noopener noreferrer">https://developerhub.io/blog/meet-your-new-openapi-editor-a-modern-alternative-to-swagger-editor/</a> |

### 15-5. 主な主張と根拠の対応表

| 本文の主張 | 根拠 |
|---|---|
| OAS の最新版は 3.2.1（2026-09-10） | spec.openapis.org の v3.2.1 ページの改訂履歴、GitHub のリリースノート |
| Swagger の元の仕様は SmartBear が 2015 年に寄贈し OpenAPI になった | learn.openapis.org の導入、API7.ai、Wikipedia |
| Swagger UI の最新は 5.36.0（2026-11-23） | Swagger UI 公式リリース（npm / GitHub） |
| Swagger の OSS が 3.2.0 に対応（2026-04-10） | swagger.io 公式ブログ |
| 新 Editor は Monaco ベース、OpenAPI 2.0 / 3.0.x / 3.1.0 と AsyncAPI 2.x に対応 | swagger.io の Editor 解説ブログ（2025-12） |
| springdoc の世代対応（Boot 4 → v3、Boot 3 → v2、Boot 2 以前 → v1.8.0） | springdoc-openapi の README・公式ドキュメント |
| FastAPI の既定 URL（`/docs`・`/redoc`・`/openapi.json`） | FastAPI 公式ドキュメント |
| OpenAPI Generator は Swagger Codegen のコミュニティ版フォーク | OpenAPI Generator の移行ガイド・Q&A |
| 3.2 は 3.1 と互換で破壊的変更なし | learn.openapis.org の移行ガイド |
| 3.2 の新機能（QUERY・タグ・ストリーミングなど） | OAI ニュースレター、Nordic APIs |
| 公開すると API の地図になり得る | OWASP API9:2023 の解説（Barracuda、Palo Alto Networks） |
| CDN を固定すべき理由 | Go 製プロダクトの実装コメント（pkg.go.dev） |

### 15-6. 確認できなかった点・注意事項

| 項目 | 状況 | 推奨する対応 |
|---|---|---|
| Swagger UI のリリース一覧 | 一部の取得経路では 5.32.15（2026-09-04）で止まって表示される場合がある（スナップショット時点の最新は 5.36.0） | 導入時に npm（`swagger-ui-dist`）で最新を確認 |
| Swagger Editor のメニュー名 | 版によって異なる可能性がある | 画面で確認 |
| `kind` の値 | レジストリで管理され、本ガイドでは網羅していない | OAI のレジストリを確認 |
| Swagger Codegen の最新版・対応仕様 | 今回は詳細を確認できなかった | 公式リポジトリで確認 |
| OpenAPI Lint ツールの詳細 | 本ガイドでは概念の説明にとどめた | 採用ツールの公式を確認 |
| OWASP の一次ページ | 今回は解説記事経由で確認 | <a href="https://owasp.org/" target="_blank" rel="noopener noreferrer">https://owasp.org/</a> の API Security Top 10 を参照 |

---

*本ガイドは 2026年11月29日時点の公開情報にもとづいています。仕様やツールは頻繁に更新されるため、実装前に必ず公式ページで最新情報を確認してください。*
