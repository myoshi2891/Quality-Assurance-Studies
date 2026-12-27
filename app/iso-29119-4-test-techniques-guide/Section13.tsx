import React from 'react';

interface ReferenceRow {
    readonly label: string;
    readonly url: string;
}

const STANDARD_REFS: readonly ReferenceRow[] = [
    { label: 'ISO公式：29119-4:2021', url: 'https://www.iso.org/standard/79430.html' },
    { label: '前版 29119-4:2015（Withdrawn）', url: 'https://www.iso.org/standard/60245.html' },
    { label: 'IEC Webstore', url: 'https://webstore.iec.ch/publication/71836' },
    {
        label: 'iTeh Standards（目次・序文・用語のサンプル）',
        url: 'https://standards.iteh.ai/catalog/standards/iso/20536fd0-e74a-4b3c-8285-af54a8441204/iso-iec-ieee-29119-4-2021',
    },
    {
        label: 'BSI版プレビュー',
        url: 'https://webstore.ansi.org/preview-pages/BSI/preview_30421243.pdf',
    },
    {
        label: 'SCC 規格データベース',
        url: 'https://scc-ccn.ca/standardsdb/standards/2048855',
    },
];

const SERIES_REFS: readonly ReferenceRow[] = [
    { label: 'Wikipedia: ISO/IEC 29119', url: 'https://en.wikipedia.org/wiki/ISO/IEC_29119' },
    {
        label: 'James Bach: How Not to Standardize Testing',
        url: 'http://www.satisfice.com/blog/archives/1464',
    },
    {
        label: 'Cem Kaner: Please sign the Petition to Stop ISO 29119',
        url: 'http://context-driven-testing.com/?p=91',
    },
    {
        label: 'Association for Software Testing: The ISO29119 debate',
        url: 'https://www.associationforsoftwaretesting.org/2014/09/05/the-iso29119-debate/',
    },
    {
        label: 'Stuart Reid ほか：Response to Stop 29119 Petition（アーカイブ）',
        url: 'https://web.archive.org/web/20200216150848/http://www.softwaretestingstandard.org/29119petitionresponse.php',
    },
];

const TECHNIQUE_REFS: readonly ReferenceRow[] = [
    {
        label: 'Martin Fowler: Test Coverage',
        url: 'https://martinfowler.com/bliki/TestCoverage.html',
    },
    {
        label: 'ThoughtWorks: Are Test Coverage Metrics Overrated?',
        url: 'https://www.thoughtworks.com/insights/blog/are-test-coverage-metrics-overrated',
    },
    {
        label: 'NASA (Hayhurstほか): A Practical Tutorial on MC/DC',
        url: 'https://shemesh.larc.nasa.gov/fm/papers/Hayhurst-2001-tm210876-MCDC.pdf',
    },
    {
        label: 'NASA NTRS 登録ページ',
        url: 'https://ntrs.nasa.gov/citations/20010057789',
    },
    {
        label: 'Wikipedia: Modified condition/decision coverage',
        url: 'https://en.wikipedia.org/wiki/Modified_condition/decision_coverage',
    },
    {
        label: 'ACCU 2023: Introduction to MC/DC',
        url: 'https://www.accu.org/conf-docs/PDFs_2023/XModifiedconditiondecisioncoverageingcc.pdf',
    },
];

function ReferenceTable({ label, rows }: { label: string; rows: readonly ReferenceRow[] }) {
    return (
        <div className="tw" tabIndex={0} role="region" aria-label={label}>
            <table>
                <thead>
                    <tr>
                        <th>内容</th>
                        <th>URL</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.url}>
                            <td>{row.label}</td>
                            <td>
                                <a href={row.url} target="_blank" rel="noopener noreferrer">
                                    {row.url}
                                </a>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/** Category 13: Reference source URLs, survey limitations callout, and footer. */
export default function Section13() {
    return (
        <>
            <h2 className="sec" id="src">
                参考ソースURL
            </h2>
            <p>
                調査日：2026年10月4日（基準日：9月28日時点の公開情報）。今回の再生成では新規の検索は行わず、同調査で確認したソースをそのまま掲載しています。リンク先は更新されることがあります。
            </p>
            <h3>A. 規格に関する情報</h3>
            <ReferenceTable label="A. 規格に関する情報" rows={STANDARD_REFS} />
            <h3>B. シリーズ全体の解説・批判（Wikipedia経由で確認、原文は未読）</h3>
            <ReferenceTable
                label="B. シリーズ全体の解説・批判（Wikipedia経由で確認、原文は未読）"
                rows={SERIES_REFS}
            />
            <h3>C. 技法・カバレッジの理解に役立つ資料</h3>
            <ReferenceTable label="C. 技法・カバレッジの理解に役立つ資料" rows={TECHNIQUE_REFS} />
            <div className="callout">
                <b className="t">調査の限界</b>
                規格本文（技法ごとの厳密なshall要求、附属書の例題）は有償のため、公開されている目次・要旨・用語定義・序文・プレビューと一般的な技法知識をもとに構成しています。29119-4の技法そのものを論じた著名開発者のブログは見つけられませんでした。厳密な定義は原典で確認してください。
            </div>
            <footer>本ガイドは学習用の再構成であり、規格本文の代替ではありません。</footer>
        </>
    );
}
