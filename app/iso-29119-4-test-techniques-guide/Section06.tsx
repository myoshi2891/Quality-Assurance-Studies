import React from 'react';

/** Category 6: Step 5 — Experience-based test technique (Error guessing). */
export default function Section06() {
    return (
        <>
            <h2 className="sec" id="s5">
                Step 5: 経験ベース技法（1種類）
            </h2>
            <p>
                <b>エラー推測</b>
                ：テスターの経験や過去の欠陥データから「壊れやすい箇所」を推測してテストを作ります。手順は、欠陥リストを作る→各項目に対応するテストを設計→実行して記録、の3段階です。
            </p>
            <div className="tw" tabIndex={0} role="region" aria-label="エラー推測の代表的な観点と例">
                <table>
                    <thead>
                        <tr>
                            <th>種類</th>
                            <th>例</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>空・欠損</td>
                            <td>空文字、null、未入力</td>
                        </tr>
                        <tr>
                            <td>極端な長さ</td>
                            <td>1文字、上限+1文字、10万文字</td>
                        </tr>
                        <tr>
                            <td>特殊文字</td>
                            <td>引用符、改行、絵文字、サロゲートペア</td>
                        </tr>
                        <tr>
                            <td>日時</td>
                            <td>うるう日、月末、タイムゾーン境界、サマータイム切替</td>
                        </tr>
                        <tr>
                            <td>同時実行</td>
                            <td>ダブルクリック、二重送信、同時更新</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                探索的テストそのものは29119-1の扱いで、探索的テストの中でエラー推測などを使う、という関係です。
            </p>
        </>
    );
}
