import React from 'react';

/** Category 12: Practice exercises with native <details> disclosures. */
export default function Section12() {
    return (
        <>
            <h2 className="sec" id="ex">
                演習問題
            </h2>
            <details>
                <summary>
                    問題1　パスワード長が8〜64文字で有効。同値クラスと2値境界値のテスト値は？
                </summary>
                <p>
                    無効（7以下）／有効（8〜64）／無効（65以上）の3クラス。境界値は
                    7、8、64、65 の4個。
                </p>
            </details>
            <details>
                <summary>
                    問題2　<code>A and B</code> のMCDCに必要な最小テスト数と1例は？
                </summary>
                <p>
                    n+1＝3ケース。(A,B)＝(T,T)→真、(F,T)→偽、(T,F)→偽。Aは1番目と2番目、Bは1番目と3番目のペアで独立影響を示せる。
                </p>
            </details>
            <details>
                <summary>
                    問題3　正解の並びを決めにくい検索結果の並び替え機能に使える技法は？
                </summary>
                <p>
                    メタモルフィックテスト（例：キーが一意なら入力順を入れ替えても結果は同じ。キーが重複すると同順位の並びが入力順に左右され得る）とランダムテストの組合せ。性質を使ったオラクルで判定する。
                </p>
            </details>
            <details>
                <summary>
                    問題4　テストモデル・カバレッジアイテム・テストケースの関係は？
                </summary>
                <p>
                    テストモデルは対象の注目点を表した表現。その中の「踏める要素」がカバレッジアイテム。それを踏むように事前条件・入力・期待結果をまとめたものがテストケース。
                </p>
            </details>
        </>
    );
}
