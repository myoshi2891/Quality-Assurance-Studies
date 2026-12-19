import React from 'react';

/** Category 9: Step 8 — Conformance (full and tailored conformance). */
export default function Section09() {
    return (
        <>
            <h2 className="sec" id="s8">
                Step 8: 適合性（Conformance）の考え方
            </h2>
            <div className="tw" tabIndex={0} role="region" aria-label="適合性の種類と内容">
                <table>
                    <thead>
                        <tr>
                            <th>種類</th>
                            <th>内容</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>完全適合</td>
                            <td>
                                選んだ技法（空でない集合）について、第5章の技法と第6章の測定方法の
                                <b>すべてのshall</b>を満たす
                            </td>
                        </tr>
                        <tr>
                            <td>調整適合</td>
                            <td>
                                一部だけでもよいが、
                                <b>調整の理由を記録し、リスクを考慮し、関係者の合意を得る</b>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <ul>
                <li>全技法を使う必要はない（例：境界値分析だけで適合を主張してもよい）。</li>
                <li>組織は完全適合か調整適合かを明示しなければならない。</li>
            </ul>
        </>
    );
}
