export interface TocItem {
    readonly href: string;
    readonly id: string;
    readonly text: string;
}

export const TOC_ITEMS: readonly TocItem[] = [
    { href: '#s0', id: 's0', text: 'Step 0 基本情報' },
    { href: '#s1', id: 's1', text: 'Step 1 全体像' },
    { href: '#s2', id: 's2', text: 'Step 2 TD1〜TD3' },
    { href: '#s3', id: 's3', text: 'Step 3 仕様ベース' },
    { href: '#s4', id: 's4', text: 'Step 4 構造ベース' },
    { href: '#s5', id: 's5', text: 'Step 5 経験ベース' },
    { href: '#s6', id: 's6', text: 'Step 6 カバレッジ測定' },
    { href: '#s7', id: 's7', text: 'Step 7 技法の選び方' },
    { href: '#s8', id: 's8', text: 'Step 8 適合性' },
    { href: '#s9', id: 's9', text: 'Step 9 附属書' },
    { href: '#s10', id: 's10', text: 'Step 10 実務の注意点' },
    { href: '#ex', id: 'ex', text: '演習問題' },
    { href: '#src', id: 'src', text: '参考ソースURL' },
];
