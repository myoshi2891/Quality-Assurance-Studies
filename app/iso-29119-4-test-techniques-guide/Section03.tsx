import React from 'react';
import Diagram from './Diagram';

/** Category 3: Step 2 — Common activities TD1 to TD3 across test techniques. */
export default function Section03() {
    return (
        <>
            <h2 className="sec" id="s2">
                Step 2: 技法に共通する3つの作業 TD1〜TD3
            </h2>
            <p>
                29119-2のテスト設計・実装は4活動で構成され、技法ごとに固有のやり方が必要な
                <b>TD1〜TD3</b>を29119-4が定義します。TD4（テスト手順の作成）は技法によらず共通です。
            </p>
            <Diagram index={1} />
            <div className="tw" tabIndex={0} role="region" aria-label="TD1〜TD3の用語と意味">
                <table>
                    <thead>
                        <tr>
                            <th>用語</th>
                            <th>意味</th>
                            <th>たとえ：ラーメン屋の味チェック</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>テストモデル</td>
                            <td>
                                注目したい性質を表した表現（要件文、同値クラス、状態遷移図、決定表、制御フローグラフなど）
                            </td>
                            <td>メニュー表</td>
                        </tr>
                        <tr>
                            <td>カバレッジアイテム</td>
                            <td>モデルの中で「テストで踏める」要素</td>
                            <td>メニューの各行（醤油、味噌、塩）</td>
                        </tr>
                        <tr>
                            <td>テストケース</td>
                            <td>事前条件・入力・期待結果の組</td>
                            <td>「醤油を注文してスープが熱いか確認する」1回の確認</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                例（状態遷移）：完了基準が「全状態を踏む」なら、TD1で状態モデルを作り、TD2で各状態をカバレッジアイテムにし、TD3で全状態を通る操作列を作ります。「全遷移」が基準なら、遷移まで書いたモデルが必要です。つまりテストモデルは
                <b>完了基準に応じて選びます</b>。
            </p>
        </>
    );
}
