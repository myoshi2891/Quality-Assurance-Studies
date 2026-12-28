import React from 'react';
import PythonCodeBlock from './PythonCodeBlock';

const GRANT_ACCESS_CODE = `def grant_access(is_admin: bool, is_active: bool, has_token: bool) -> bool:
    if is_admin and (is_active or has_token):   # 判定（decision）
        return True
    return False`;

const STATEMENT_COVERAGE_LIMIT_CODE = `def f(x):
    y = 0
    if x > 0:
        y = 1
    return y`;

/** Category 5: Step 4 — Structure-based test techniques (7 techniques). */
export default function Section05() {
    return (
        <>
            <h2 className="sec" id="s4">
                Step 4: 構造ベース技法（7種類）
            </h2>
            <p>共通の題材として次の関数を使います。</p>
            <PythonCodeBlock code={GRANT_ACCESS_CODE} label="構造ベース技法の題材となる関数のコード例" />
            <div className="tw" tabIndex={0} role="region" aria-label="条件と判定の定義">
                <table>
                    <thead>
                        <tr>
                            <th>用語</th>
                            <th>意味</th>
                            <th>例</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>条件</td>
                            <td>論理演算子を含まない真偽式</td>
                            <td>
                                <code>is_admin</code>、<code>is_active</code>、
                                <code>has_token</code>
                            </td>
                        </tr>
                        <tr>
                            <td>判定</td>
                            <td>条件を論理演算子でつないだ式</td>
                            <td>
                                <code>is_admin and (is_active or has_token)</code>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                7技法は、文テスト／分岐テスト／判定テスト／分岐条件テスト／分岐条件組合せテスト／MCDCテスト／データフローテストです。
            </p>
            <div className="callout warn">
                <b className="t">文カバレッジの限界</b>
                <PythonCodeBlock
                    code={STATEMENT_COVERAGE_LIMIT_CODE}
                    label="文カバレッジの限界を示すコード例"
                />
                この関数を <code>f(1)</code> だけで試すと文カバレッジは100%ですが、if
                が偽になる経路は未実施で分岐カバレッジは50%です。
            </div>
            <h3>テスト数の比較（上の例）</h3>
            <div className="tw" tabIndex={0} role="region" aria-label="構造ベース技法のテスト数比較">
                <table>
                    <thead>
                        <tr>
                            <th>技法</th>
                            <th>テスト数</th>
                            <th>ひとこと</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>判定テスト</td>
                            <td>2</td>
                            <td>真と偽の両方を出す</td>
                        </tr>
                        <tr>
                            <td>分岐条件テスト</td>
                            <td>4</td>
                            <td>Pythonの短絡評価で評価されなかった条件は数えない</td>
                        </tr>
                        <tr>
                            <td>MCDCテスト</td>
                            <td>4（n+1）</td>
                            <td>各条件が単独で判定結果を変えることを示す</td>
                        </tr>
                        <tr>
                            <td>分岐条件組合せテスト</td>
                            <td>
                                8（2<sup>n</sup>）
                            </td>
                            <td>条件が増えると指数的に増える</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3>MCDCの具体例</h3>
            <div className="tw" tabIndex={0} role="region" aria-label="MCDCの具体例">
                <table>
                    <thead>
                        <tr>
                            <th>TC</th>
                            <th>is_admin (A)</th>
                            <th>is_active (B)</th>
                            <th>has_token (C)</th>
                            <th>結果</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>M-1</td>
                            <td>True</td>
                            <td>True</td>
                            <td>False</td>
                            <td>True</td>
                        </tr>
                        <tr>
                            <td>M-2</td>
                            <td>False</td>
                            <td>True</td>
                            <td>False</td>
                            <td>False</td>
                        </tr>
                        <tr>
                            <td>M-3</td>
                            <td>True</td>
                            <td>False</td>
                            <td>False</td>
                            <td>False</td>
                        </tr>
                        <tr>
                            <td>M-4</td>
                            <td>True</td>
                            <td>False</td>
                            <td>True</td>
                            <td>True</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                独立影響のペア：A＝M-1とM-2、B＝M-1とM-3、C＝M-3とM-4。MCDCは航空ソフトのDO-178Bレベル最上位で要求されることで知られ、NASAのチュートリアル（Hayhurstほか、2001）が定番の解説です。一部のカバレッジツールは厳密な解釈を使わず、実際には満たしていないのに100%と表示する場合があるため、認証目的ではツールの適格性評価が必要です。
            </p>
            <p>
                <b>データフローテスト</b>
                は、変数の定義（def）と使用（c-use／p-use）のペアを網羅し、「定義した値が使われない」「定義前に使う」といった変数まわりの不具合に強い技法です。
            </p>
        </>
    );
}
