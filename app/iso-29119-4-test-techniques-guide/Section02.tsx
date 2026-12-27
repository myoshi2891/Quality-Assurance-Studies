import React from 'react';
import Diagram from './Diagram';

/** Category 2: Step 1 — Overview of ISO/IEC/IEEE 29119-4 in the series. */
export default function Section02() {
    return (
        <>
            <h2 className="sec" id="s1">
                Step 1: 全体像をつかむ
            </h2>
            <h3>1-1. 29119シリーズの中での位置づけ</h3>
            <p>Part 2が「プロセスの骨組み」、Part 4が「その中で使う道具箱」という関係です。</p>
            <Diagram index={0} />
            <h3>1-2. 技法の3分類</h3>
            <div className="tw" tabIndex={0} role="region" aria-label="技法の3分類">
                <table>
                    <thead>
                        <tr>
                            <th>分類</th>
                            <th>設計の主な情報源</th>
                            <th>別名</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>仕様ベース</td>
                            <td>要件、仕様書、モデル、ユーザーニーズ</td>
                            <td>ブラックボックス</td>
                        </tr>
                        <tr>
                            <td>構造ベース</td>
                            <td>ソースコードやモデルの構造</td>
                            <td>ホワイトボックス</td>
                        </tr>
                        <tr>
                            <td>経験ベース</td>
                            <td>テスターの知識と経験</td>
                            <td>―</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                仕様と構造の両方の知識を組み合わせる場合は<b>グレーボックス</b>
                と呼ばれます。3分類は互いに補完的で、組み合わせるほうが効果的とされます。
            </p>
            <h3>1-3. 2021年版の主な変更点</h3>
            <ul>
                <li>
                    <b>「テスト条件」を廃止し「テストモデル」を使う形に変更</b>
                    。旧版で「テスト条件の意味と、そこからテストケースを導く方法が分かりにくい」というフィードバックがあったためです（詳細は附属書H）。
                </li>
            </ul>
        </>
    );
}
