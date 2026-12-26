import React from 'react';
import Diagram from './Diagram';

/** Category 8: Step 7 — Practical guidance on selecting test techniques. */
export default function Section08() {
    return (
        <>
            <h2 className="sec" id="s7">
                Step 7: 技法の選び方
            </h2>
            <p>
                規格は文脈ごとの選択指針を与えません。以下は初学者向けの<b>実務的な目安</b>
                （規格の規定ではありません）です。
            </p>
            <Diagram index={3} />
            <div className="tw" tabIndex={0} role="region" aria-label="状況別の候補となるテスト技法">
                <table>
                    <thead>
                        <tr>
                            <th>状況</th>
                            <th>候補となる技法</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>フォームの入力チェック</td>
                            <td>同値分割、境界値分析、エラー推測</td>
                        </tr>
                        <tr>
                            <td>料金計算・権限判定</td>
                            <td>デシジョンテーブル、境界値分析、MCDC（重要な場合）</td>
                        </tr>
                        <tr>
                            <td>ワークフロー・ステータス管理</td>
                            <td>状態遷移、シナリオ</td>
                        </tr>
                        <tr>
                            <td>設定項目が多い製品の互換性</td>
                            <td>ペアワイズなどの組合せ</td>
                        </tr>
                        <tr>
                            <td>ファイル・プロトコルの解析</td>
                            <td>構文テスト</td>
                        </tr>
                        <tr>
                            <td>機械学習・科学計算</td>
                            <td>メタモルフィック、ランダム</td>
                        </tr>
                        <tr>
                            <td>安全重視の組込みソフト</td>
                            <td>MCDC、データフロー</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                附属書Aには、ISO/IEC
                25010（2011年版）の8品質特性と技法のマッピング例があります。なお現行の25010:2023は9特性に再編されているため、旧モデル前提である点に注意してください。
            </p>
        </>
    );
}
