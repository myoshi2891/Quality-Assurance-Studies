import React from 'react';

/** Category 1: Step 0 — Basic standard information and what is not defined. */
export default function Section01() {
    return (
        <>
            <h2 className="sec" id="s0">
                Step 0: 規格の基本情報
            </h2>
            <div className="tw" tabIndex={0} role="region" aria-label="規格の基本情報">
                <table>
                    <thead>
                        <tr>
                            <th>項目</th>
                            <th>内容</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>規格番号／タイトル</td>
                            <td>
                                ISO/IEC/IEEE 29119-4:2021 Software testing — Part 4: Test techniques
                            </td>
                        </tr>
                        <tr>
                            <td>版</td>
                            <td>第2版（2015年版を置き換え。前版は Withdrawn）</td>
                        </tr>
                        <tr>
                            <td>発行</td>
                            <td>
                                2021年10月（ISOページでは 2021-10-28、販売サイトにより1〜2日の差あり）
                            </td>
                        </tr>
                        <tr>
                            <td>ページ数／委員会</td>
                            <td>135ページ／ISO/IEC JTC 1/SC 7</td>
                        </tr>
                        <tr>
                            <td>ステータス</td>
                            <td>
                                Published（現行）。ライフサイクル段階 90.20（定期見直し中）。改訂中・廃止の表示は確認できず
                            </td>
                        </tr>
                        <tr>
                            <td>ベース</td>
                            <td>英国規格 BS 7925-2</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3>定めていないこと（初学者が誤解しやすい点）</h3>
            <div
                className="tw"
                tabIndex={0}
                role="region"
                aria-label="定めていないこと（初学者が誤解しやすい点）"
            >
                <table>
                    <thead>
                        <tr>
                            <th>定めていないこと</th>
                            <th>代わりに見る場所</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>テストプロセス全体の進め方</td>
                            <td>29119-2</td>
                        </tr>
                        <tr>
                            <td>テストケースの書式・ID・優先度・トレーサビリティ</td>
                            <td>29119-3</td>
                        </tr>
                        <tr>
                            <td>探索的テストやモデルベーステストといった「実践」</td>
                            <td>29119-1</td>
                        </tr>
                        <tr>
                            <td>全技法の網羅（この技法集は網羅的ではないと明記）</td>
                            <td>―</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </>
    );
}
