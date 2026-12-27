import React from 'react';
import Diagram from './Diagram';
import PythonCodeBlock from './PythonCodeBlock';

const FARE_CODE = `import pytest

def fare_category(age: int) -> str:
    if age < 0 or age > 120: return "error"
    if age <= 12: return "child"
    if age <= 64: return "adult"
    return "senior"

@pytest.mark.parametrize("age,expected", [
    (-1, "error"), (0, "child"), (12, "child"), (13, "adult"),
    (64, "adult"), (65, "senior"), (120, "senior"), (121, "error"),
])
def test_boundaries(age, expected):
    assert fare_category(age) == expected`;

/** Category 4: Step 3 — Specification-based test techniques (12 techniques). */
export default function Section04() {
    return (
        <>
            <h2 className="sec" id="s3">
                Step 3: 仕様ベース技法（12種類）
            </h2>
            <div className="tw" tabIndex={0} role="region" aria-label="仕様ベース技法一覧（12種類）">
                <table>
                    <thead>
                        <tr>
                            <th>節</th>
                            <th>技法</th>
                            <th>カバレッジアイテム（典型）</th>
                            <th>向いている場面</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>5.2.1</td>
                            <td>同値分割</td>
                            <td>同値クラス</td>
                            <td>入出力の値の整理</td>
                        </tr>
                        <tr>
                            <td>5.2.2</td>
                            <td>分類木法</td>
                            <td>分類木のクラス</td>
                            <td>観点が多く階層的</td>
                        </tr>
                        <tr>
                            <td>5.2.3</td>
                            <td>境界値分析</td>
                            <td>境界値</td>
                            <td>範囲・しきい値</td>
                        </tr>
                        <tr>
                            <td>5.2.4</td>
                            <td>構文テスト</td>
                            <td>形式定義の要素</td>
                            <td>入力形式がBNF等で書ける</td>
                        </tr>
                        <tr>
                            <td>5.2.5</td>
                            <td>組合せテスト</td>
                            <td>P-Vペア等</td>
                            <td>パラメータが多い</td>
                        </tr>
                        <tr>
                            <td>5.2.6</td>
                            <td>デシジョンテーブル</td>
                            <td>決定規則</td>
                            <td>条件の組合せで結果が変わる</td>
                        </tr>
                        <tr>
                            <td>5.2.7</td>
                            <td>原因結果グラフ</td>
                            <td>グラフ上の決定規則</td>
                            <td>条件の論理関係が複雑</td>
                        </tr>
                        <tr>
                            <td>5.2.8</td>
                            <td>状態遷移テスト</td>
                            <td>状態・遷移</td>
                            <td>状態で挙動が変わる</td>
                        </tr>
                        <tr>
                            <td>5.2.9</td>
                            <td>シナリオテスト</td>
                            <td>相互作用の列</td>
                            <td>エンドツーエンドの流れ</td>
                        </tr>
                        <tr>
                            <td>5.2.10</td>
                            <td>ランダムテスト</td>
                            <td>なし</td>
                            <td>手作業で網羅しにくい入力空間</td>
                        </tr>
                        <tr>
                            <td>5.2.11</td>
                            <td>メタモルフィックテスト</td>
                            <td>既存テストと変換関係</td>
                            <td>期待結果（オラクル）を決めにくい</td>
                        </tr>
                        <tr>
                            <td>5.2.12</td>
                            <td>要件ベーステスト</td>
                            <td>原子的な要件</td>
                            <td>要件の充足確認</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <h3>3-1. 同値分割と3-3. 境界値分析（年齢で料金が変わる例）</h3>
            <p>
                同値クラス：無効（−1以下）／子供（0〜12）／大人（13〜64）／シニア（65〜120）／無効（121以上）。各クラスから1つ選べば同値クラスカバレッジ100%です。
            </p>
            <div className="tw" tabIndex={0} role="region" aria-label="同値分割と境界値分析のテスト値">
                <table>
                    <thead>
                        <tr>
                            <th>技法</th>
                            <th>テスト値</th>
                            <th>個数</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>同値分割</td>
                            <td>−5、6、30、80、200</td>
                            <td>5</td>
                        </tr>
                        <tr>
                            <td>境界値分析（2値）</td>
                            <td>−1/0、12/13、64/65、120/121</td>
                            <td>8</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <PythonCodeBlock code={FARE_CODE} label="年齢別運賃のテストコード例" />
            <p>3値流儀（境界とその両隣）を使う場合は、どの流儀にするかを組織で決めておきます。</p>

            <h3>3-5. 組合せテスト（P-Vペア）</h3>
            <div className="tw" tabIndex={0} role="region" aria-label="組合せテスト技法の比較">
                <table>
                    <thead>
                        <tr>
                            <th>技法</th>
                            <th>内容</th>
                            <th>テスト数</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>全組合せ</td>
                            <td>すべての組合せ</td>
                            <td>最大（爆発しやすい）</td>
                        </tr>
                        <tr>
                            <td>ペアワイズ</td>
                            <td>任意の2パラメータの値の組をすべて網羅</td>
                            <td>少ない</td>
                        </tr>
                        <tr>
                            <td>各選択</td>
                            <td>各値が少なくとも1回出る</td>
                            <td>最小クラス</td>
                        </tr>
                        <tr>
                            <td>基底選択</td>
                            <td>標準値を基準に1パラメータずつ変える</td>
                            <td>パラメータ数に比例</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                OS(3)×ブラウザ(3)×言語(2)は全組合せ18通りですが、ペアワイズなら9通りで済みます。実務ではPICTなどのツールを使い、「存在しない組合せ」の制約の扱いが鍵になります。
            </p>

            <h3>3-6. デシジョンテーブル（送料ルール）</h3>
            <div className="tw" tabIndex={0} role="region" aria-label="デシジョンテーブル（送料ルール）">
                <table>
                    <thead>
                        <tr>
                            <th>条件・動作</th>
                            <th>R1</th>
                            <th>R2</th>
                            <th>R3</th>
                            <th>R4</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>会員である</td>
                            <td>Y</td>
                            <td>Y</td>
                            <td>N</td>
                            <td>N</td>
                        </tr>
                        <tr>
                            <td>購入額5,000円以上</td>
                            <td>Y</td>
                            <td>N</td>
                            <td>Y</td>
                            <td>N</td>
                        </tr>
                        <tr>
                            <td>
                                <b>送料無料</b>
                            </td>
                            <td>○</td>
                            <td>×</td>
                            <td>○</td>
                            <td>×</td>
                        </tr>
                        <tr>
                            <td>
                                <b>ポイント2倍</b>
                            </td>
                            <td>○</td>
                            <td>×</td>
                            <td>×</td>
                            <td>×</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                4規則＝4テストケースで決定規則カバレッジ100%です。条件が増えて列が爆発したら、結果が変わらない条件を「−（無関係）」にまとめて縮約します。原因結果グラフは、条件間の論理関係が複雑なときにグラフで整理してからこの表に落とす技法です。
            </p>

            <h3>3-8. 状態遷移テスト（注文ステータス）</h3>
            <Diagram index={2} />
            <div className="tw" tabIndex={0} role="region" aria-label="状態遷移テストのカバレッジ基準">
                <table>
                    <thead>
                        <tr>
                            <th>カバレッジ基準</th>
                            <th>アイテム</th>
                            <th>この例での数</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>すべての状態</td>
                            <td>状態</td>
                            <td>7</td>
                        </tr>
                        <tr>
                            <td>0-switch</td>
                            <td>実状態間の有効な単一遷移</td>
                            <td>
                                6（<code>[*]</code>との矢印は数えない）
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                「下書き→出荷済み」のような無効な遷移が拒否されることの確認は、状態表を使うと漏れにくくなります。
            </p>

            <h3>3-4／3-7／3-9〜3-12. その他の技法</h3>
            <ul>
                <li>
                    <b>構文テスト</b>
                    ：入力形式をBNFで定義し、正しい例と「規則を1か所だけ破った例」を作る。書式の検証だけで、実在する日付かどうか（例：02-31）は別の技法で確認します。
                </li>
                <li>
                    <b>シナリオテスト</b>
                    ：他システム（ユーザー含む）との相互作用の流れを、主・代替・例外シナリオで確認。同値分割の入力値を各ステップに使う組合せも可能。
                </li>
                <li>
                    <b>ランダムテスト</b>
                    ：入力分布に従い無作為に入力を選ぶ。認識されたカバレッジアイテムはなく、期待結果の判定（オラクル）が課題。
                </li>
                <li>
                    <b>メタモルフィックテスト</b>
                    ：「入力をこう変えれば出力はこう変わる」という関係で既存テストから新テストを作る。例：検索語に絞り込みを足すと件数は増えない。AI・MLのテストで注目されます。
                </li>
                <li>
                    <b>要件ベーステスト</b>
                    ：要件をこれ以上分割できない原子的要件に分解し、それぞれにテストを作る。
                </li>
            </ul>
        </>
    );
}
