const MERMAID_CONFIG = `%%{init: {
  "theme": "base",
  "themeVariables": {
    "fontSize": "16px",
    "fontFamily": "Noto Sans JP, sans-serif",
    "background": "#0d1b2d",
    "primaryColor": "#16305a",
    "primaryTextColor": "#e6edf7",
    "primaryBorderColor": "#7c9eff",
    "lineColor": "#9cb0cf",
    "secondaryColor": "#112641",
    "tertiaryColor": "#0d1b2d",
    "textColor": "#e6edf7",
    "edgeLabelBackground": "#0d1b2d",
    "stateBkg": "#16305a",
    "mainBkg": "#16305a",
    "nodeBorder": "#7c9eff",
    "nodeTextColor": "#e6edf7",
    "stateLabelColor": "#e6edf7",
    "labelColor": "#e6edf7",
    "labelTextColor": "#e6edf7",
    "transitionColor": "#9cb0cf",
    "transitionLabelColor": "#e6edf7",
    "compositeBackground": "#0d1b2d"
  },
  "flowchart": {
    "useMaxWidth": false,
    "htmlLabels": true,
    "nodeSpacing": 30,
    "rankSpacing": 36
  },
  "state": {
    "useMaxWidth": false
  }
}}%%`;

export const DIAGRAM_D1 = `${MERMAID_CONFIG}
flowchart TB
  P1["Part 1<br/>一般概念"]
  P2["Part 2<br/>テストプロセス"]
  P3["Part 3<br/>テスト文書化"]
  P4["Part 4<br/>テスト技法<br/>本ガイドの対象"]
  P5["Part 5<br/>キーワード駆動"]
  P1 -->|"用語と概念"| P2
  P2 -->|"TD1〜TD3を提供"| P4
  P4 -->|"ケースを記述"| P3
  P3 -.->|"自動化"| P5
  classDef focus fill:#2a3f73,stroke:#ffd479,color:#ffffff,stroke-width:2px
  class P4 focus`;

export const DIAGRAM_D2 = `${MERMAID_CONFIG}
flowchart TD
  T0["テスト完了基準<br/>（テスト戦略で決まる）"] --> T1["TD1 テストモデル作成"]
  T1 --> T2["TD2 カバレッジアイテム特定"]
  T2 --> T3["TD3 テストケース導出"]
  T3 --> T4["TD4 テスト手順作成<br/>（Part 2の共通手順）"]
  T4 --> T5["テスト実行・カバレッジ測定"]
  T5 -->|"目標未達"| T2
  T5 -->|"目標達成"| T6["完了"]`;

export const DIAGRAM_D3 = `${MERMAID_CONFIG}
stateDiagram-v2
  direction LR
  [*] --> 下書き
  下書き --> 注文済み: 注文確定
  注文済み --> 出荷済み: 出荷処理
  注文済み --> キャンセル: キャンセル
  出荷済み --> 配達完了: 配達
  出荷済み --> 返品中: 返品申請
  返品中 --> 返品完了: 返品処理完了
  配達完了 --> [*]
  返品完了 --> [*]
  キャンセル --> [*]`;

export const DIAGRAM_D4 = `${MERMAID_CONFIG}
flowchart TD
  Q1{"期待結果は<br/>仕様から決められる？"}
  Q1 -->|"いいえ"| M1["メタモルフィック<br/>ランダム／エラー推測"]
  Q1 -->|"はい"| Q2{"入力に範囲・<br/>しきい値がある？"}
  Q2 -->|"はい"| M2["同値分割＋境界値分析"]
  Q2 -->|"いいえ"| Q3{"条件の組合せで<br/>結果が変わる？"}
  Q3 -->|"はい"| M3["デシジョンテーブル<br/>原因結果グラフ"]
  Q3 -->|"いいえ"| Q4{"状態によって<br/>挙動が変わる？"}
  Q4 -->|"はい"| M4["状態遷移テスト"]
  Q4 -->|"いいえ"| Q5{"パラメータ数が<br/>多い？"}
  Q5 -->|"はい"| M5["組合せテスト<br/>ペアワイズ等"]
  Q5 -->|"いいえ"| M6["要件ベース／シナリオ"]
  M1 --> Z["コードがあれば構造ベースで<br/>抜けを確認"]
  M2 --> Z
  M3 --> Z
  M4 --> Z
  M5 --> Z
  M6 --> Z`;

export const DIAGRAMS: readonly string[] = [DIAGRAM_D1, DIAGRAM_D2, DIAGRAM_D3, DIAGRAM_D4];

export const DIAGRAM_IDS: readonly string[] = ['d1', 'd2', 'd3', 'd4'];

export const DESCRIPTIONS: readonly string[] = [
    'ISO/IEC/IEEE 29119シリーズにおけるPart 4の位置づけを示すフローチャート。Part 1（一般概念）が用語と概念をPart 2（テストプロセス）へ提供し、Part 2がTD1〜TD3をPart 4（テスト技法・本ガイドの対象）へ提供し、Part 4がケースを記述してPart 3（テスト文書化）へ渡し、Part 3から点線でPart 5（キーワード駆動）の自動化へつながる。',
    'テスト設計・実装のTD1〜TD3とTD4および実行のフローチャート。テスト完了基準（テスト戦略で決まる）からTD1 テストモデル作成、TD2 カバレッジアイテム特定、TD3 テストケース導出、TD4 テスト手順作成（Part 2の共通手順）、テスト実行・カバレッジ測定へ進み、目標未達ならTD2へ戻り、目標達成で完了する。',
    '注文ステータスの状態遷移図（左から右方向）。開始から下書きへ遷移し、下書きから注文確定で注文済みへ遷移。注文済みから出荷処理で出荷済み、キャンセルでキャンセルへ遷移。出荷済みから配達で配達完了、返品申請で返品中へ遷移。返品中から返品処理完了で返品完了へ遷移。配達完了・返品完了・キャンセルが終了へ至る。',
    'テスト技法の選び方を示す意思決定フローチャート。期待結果を仕様から決められるか（いいえならメタモルフィック・ランダム／エラー推測）、入力に範囲・しきい値があるか（はいなら同値分割＋境界値分析）、条件の組合せで結果が変わるか（はいならデシジョンテーブル・原因結果グラフ）、状態によって挙動が変わるか（はいなら状態遷移テスト）、パラメータ数が多いか（はいなら組合せテスト・ペアワイズ等、いいえなら要件ベース／シナリオ）を順に判定し、すべての分岐が最後に「コードがあれば構造ベースで抜けを確認」へ合流する。',
];
