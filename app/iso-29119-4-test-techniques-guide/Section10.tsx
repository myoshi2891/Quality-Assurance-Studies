import React from 'react';

/** Category 10: Step 9 — How to use informative annexes A through H. */
export default function Section10() {
    return (
        <>
            <h2 className="sec" id="s9">
                Step 9: 附属書の使い方
            </h2>
            <p>
                附属書はすべて<b>参考情報（informative）</b>です。
            </p>
            <div className="tw" tabIndex={0} role="region" aria-label="附属書A〜Hの内容">
                <table>
                    <thead>
                        <tr>
                            <th>附属書</th>
                            <th>内容</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A</td>
                            <td>品質特性とのマッピング</td>
                        </tr>
                        <tr>
                            <td>B</td>
                            <td>仕様ベース技法の適用ガイドと例（約50ページ。最重要）</td>
                        </tr>
                        <tr>
                            <td>C／D</td>
                            <td>構造ベース／経験ベース技法の適用ガイドと例</td>
                        </tr>
                        <tr>
                            <td>E</td>
                            <td>グレーボックス技法の例</td>
                        </tr>
                        <tr>
                            <td>F</td>
                            <td>テスト設計技法の有効性</td>
                        </tr>
                        <tr>
                            <td>G</td>
                            <td>BS 7925-2 との対応表</td>
                        </tr>
                        <tr>
                            <td>H</td>
                            <td>テストモデル（「テスト条件」から変更した理由）</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </>
    );
}
