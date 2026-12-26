import React from 'react';

/** Category 7: Step 6 — Test coverage measurement (Clause 6). */
export default function Section07() {
    return (
        <>
            <h2 className="sec" id="s6">
                Step 6: テストカバレッジ測定（第6章）
            </h2>
            <p>
                <b>カバレッジ（%）＝ 踏んだカバレッジアイテム数 ÷ 全カバレッジアイテム数 × 100</b>
                （例：5クラス中4クラス実行＝80%）
            </p>
            <div className="callout warn">
                <b className="t">適用上の注意</b>
                構文テスト・ランダムテスト・メタモルフィックテスト・エラー推測には、業界で合意された計算方法がありません。このうちランダムテストとエラー推測には、認識されたカバレッジアイテム自体がありません。これら4技法には上の式をそのまま当てはめないでください。
            </div>
            <p>
                Martin Fowler
                は、カバレッジの数値は「テストされていない部分を見つける道具」としては有用だが、テストの良さを表す数値としてはほとんど役に立たない、と述べています。
            </p>
            <div className="tw" tabIndex={0} role="region" aria-label="カバレッジの良い使い方と悪い使い方">
                <table>
                    <thead>
                        <tr>
                            <th>良い使い方</th>
                            <th>悪い使い方</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>未テスト箇所を探す</td>
                            <td>カバレッジ%を品質の証明にする</td>
                        </tr>
                        <tr>
                            <td>技法の選択とセットで目標を決める</td>
                            <td>全社一律のカバレッジ目標を置く</td>
                        </tr>
                        <tr>
                            <td>重要な判定にだけ強い基準（MCDC等）を使う</td>
                            <td>全コードに最強の基準を求める</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </>
    );
}
