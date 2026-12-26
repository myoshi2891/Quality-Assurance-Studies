import React from 'react';

/** Category 11: Step 10 — Practical caveats, criticisms, and common pitfalls. */
export default function Section11() {
    return (
        <>
            <h2 className="sec" id="s10">
                Step 10: 実務での注意点と批判的視点
            </h2>
            <ul>
                <li>
                    29119-4は<b>技法の辞書</b>
                    であり、「必ずこの方法で」と命じるものではありません。技法集は網羅的でないと明記されています。
                </li>
                <li>
                    2014年ごろ、James Bach、Cem Kaner、Association for Software Testing
                    などから29119の撤回を求める声がありました（専門家間の合意不足、文書化偏重、コンテキスト駆動テストの排除、規定が細かすぎる、など）。Stuart
                    Reid らは反論を公表しています。この批判は主に<b>シリーズ全体</b>
                    （プロセスや文書化）に向けたもので、Part
                    4の技法そのものへのものではありません。Wikipedia経由の要約で、各原文は未読です。
                </li>
                <li>
                    初学者への助言：規格を「守るべき規則」ではなく「<b>共通語彙とチェックリスト</b>
                    」として使う。
                </li>
            </ul>
            <div className="tw" tabIndex={0} role="region" aria-label="実務での落とし穴と対策">
                <table>
                    <thead>
                        <tr>
                            <th>落とし穴</th>
                            <th>対策</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>技法名の暗記で満足する</td>
                            <td>小さな仕様で実際にテストケースを導出する</td>
                        </tr>
                        <tr>
                            <td>カバレッジ100%を品質の証明とみなす</td>
                            <td>抜けの発見に使う。期待結果の正しさは別問題</td>
                        </tr>
                        <tr>
                            <td>境界値を−1/+1で機械的に決める</td>
                            <td>浮動小数点や日時は境界の定義と最小単位を先に決める</td>
                        </tr>
                        <tr>
                            <td>無効な遷移を試さない</td>
                            <td>状態表で「許されない遷移」も明示的にテストする</td>
                        </tr>
                        <tr>
                            <td>MCDCをツール任せにする</td>
                            <td>適格性評価済みのツールを使う</td>
                        </tr>
                        <tr>
                            <td>組合せ爆発を放置する</td>
                            <td>制約付きペアワイズで絞り、リスクに応じて強度を上げる</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </>
    );
}
