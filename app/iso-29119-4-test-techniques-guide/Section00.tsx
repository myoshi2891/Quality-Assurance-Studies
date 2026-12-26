import React from 'react';

/** Category 0: Hero header and positioning callout. */
export default function Section00() {
    return (
        <>
            <header className="hero">
                <span className="badge">ISO規格ガイドシリーズ</span>
                <h1>
                    ISO/IEC/IEEE 29119-4:2021
                    <br />
                    テスト技法 ― 初学者向けステップバイステップ解説
                </h1>
                <p>テスト設計技法の「道具箱」である29119-4を、例題と図解で一歩ずつ理解します。</p>
                <div className="meta">
                    <div>
                        <span>対象規格</span>
                        <b>29119-4:2021（第2版）</b>
                    </div>
                    <div>
                        <span>想定読者</span>
                        <b>QA・開発者・ISTQB学習者</b>
                    </div>
                    <div>
                        <span>情報基準日</span>
                        <b>2026年9月28日時点の公開情報</b>
                    </div>
                </div>
            </header>

            <div className="callout warn">
                <b className="t">この文書の位置づけ</b>
                規格の有償本文は転載せず、公開されている目次・要旨・定義の概要と、著名な実務家・公的機関の資料をもとに、自分の言葉で再構成した学習ガイドです。厳密な「shall要求」や図表番号は必ず原典（
                <a
                    href="https://www.iso.org/standard/79430.html"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    ISO規格ページ
                </a>
                ）で確認してください。例題は学習用の自作で、規格の例題ではありません。
            </div>
        </>
    );
}
