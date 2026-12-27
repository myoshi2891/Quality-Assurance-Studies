import fs from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { load } from 'cheerio';
import postcss from 'postcss';

const stem = 'Iso-29119-4-test-techniques-guide';
const slug = stem.toLowerCase();
const read = (ext) =>
    fs.readFileSync(
        fs.existsSync(`${stem}.${ext}`) ? `${stem}.${ext}` : `archive/${ext}-archive/iso/${stem}.${ext}`,
        'utf8',
    );

const html = read('html');
const md = read('md');
const $ = load(html);
const norm = (s) => s.replace(/\s+/g, ' ').trim();

// Extract sections split at top-level h2 inside main
const sections = [];
let current = { name: '導入・位置づけ', id: null, html: '' };
$('main')
    .contents()
    .each((_, n) => {
        if (n.type === 'tag' && n.tagName === 'h2') {
            sections.push(current);
            current = { name: norm($(n).text()), id: $(n).attr('id') ?? null, html: '' };
        }
        current.html += $.html(n);
    });
sections.push(current);

// Extract every CSS rule from head <style>
const css = [];
postcss.parse($('head style').text()).walkRules((r) =>
    css.push({
        selector: r.selector.replace(/\s+/g, ' ').trim(),
        media: r.parent?.type === 'atrule' ? r.parent.params : null,
        decls: r.nodes
            .filter((n) => n.type === 'decl')
            .map((d) => [d.prop, d.value, d.important ? '!important' : null]),
    }),
);

// Extract MERMAID_DIAGRAMS object from inline script
const diagramScript = $('script')
    .toArray()
    .map((s) => $(s).html() ?? '')
    .find((s) => s.includes('const MERMAID_DIAGRAMS ='));
if (!diagramScript) throw new Error('MERMAID_DIAGRAMS script not found');
const match = diagramScript.match(/const MERMAID_DIAGRAMS\s*=\s*(\{[\s\S]*?\n\s*\});/);
if (!match) throw new Error('Failed to parse MERMAID_DIAGRAMS literal');
const rawDiagrams = vm.runInNewContext(`(${match[1]})`);

const DESCRIPTIONS = {
    d1: 'ISO/IEC/IEEE 29119シリーズにおけるPart 4の位置づけを示すフローチャート。Part 1（一般概念）が用語と概念をPart 2（テストプロセス）へ提供し、Part 2がTD1〜TD3をPart 4（テスト技法・本ガイドの対象）へ提供し、Part 4がケースを記述してPart 3（テスト文書化）へ渡し、Part 3から点線でPart 5（キーワード駆動）の自動化へつながる。',
    d2: 'テスト設計・実装のTD1〜TD3とTD4および実行のフローチャート。テスト完了基準（テスト戦略で決まる）からTD1 テストモデル作成、TD2 カバレッジアイテム特定、TD3 テストケース導出、TD4 テスト手順作成（Part 2の共通手順）、テスト実行・カバレッジ測定へ進み、目標未達ならTD2へ戻り、目標達成で完了する。',
    d3: '注文ステータスの状態遷移図（左から右方向）。開始から下書きへ遷移し、下書きから注文確定で注文済みへ遷移。注文済みから出荷処理で出荷済み、キャンセルでキャンセルへ遷移。出荷済みから配達で配達完了、返品申請で返品中へ遷移。返品中から返品処理完了で返品完了へ遷移。配達完了・返品完了・キャンセルが終了へ至る。',
    d4: 'テスト技法の選び方を示す意思決定フローチャート。期待結果を仕様から決められるか（いいえならメタモルフィック・ランダム／エラー推測）、入力に範囲・しきい値があるか（はいなら同値分割＋境界値分析）、条件の組合せで結果が変わるか（はいならデシジョンテーブル・原因結果グラフ）、状態によって挙動が変わるか（はいなら状態遷移テスト）、パラメータ数が多いか（はいなら組合せテスト・ペアワイズ等、いいえなら要件ベース／シナリオ）を順に判定し、すべての分岐が最後に「コードがあれば構造ベースで抜けを確認」へ合流する。',
};

const diagrams = $('.diagram')
    .toArray()
    .map((n) => {
        const id = $(n).attr('id');
        const source = rawDiagrams[id].trim();
        const type = source.startsWith('stateDiagram-v2') ? 'stateDiagram-v2' : 'flowchart';
        const direction =
            source.match(/(?:flowchart|graph)\s+(TD|LR|TB|RL|BT)/)?.[1] ??
            source.match(/direction\s+(TD|LR|TB|RL|BT)/)?.[1] ??
            null;
        return {
            id,
            type,
            direction,
            source,
            description: DESCRIPTIONS[id],
        };
    });

const selectors = {
    headings: 'main h1, main h2, main h3, main h4',
    toc: '#sb a',
    tables: 'main table',
    diagrams: 'main .diagram',
    codeBlocks: 'main pre code',
    inlineCode: 'main code:not(pre code)',
    callouts: 'main .callout',
    details: 'main details',
    lists: 'main ul, main ol',
    references: 'main a[href^="http"]',
};
const groups = Object.fromEntries(
    Object.entries(selectors).map(([k, selector]) => [
        k,
        { selector, items: $(selector).toArray().map((n) => $.html(n)) },
    ]),
);

const inventory = {
    source: `${stem}.html`,
    title: norm($('title').text()),
    hashes: Object.fromEntries(
        ['html', 'md'].map((ext) => [
            ext,
            crypto.createHash('sha256').update(ext === 'html' ? html : md).digest('hex'),
        ]),
    ),
    originalBody: $('body').clone().find('script').remove().end().html(),
    originalCss: $('head style').text(),
    sidebar: $.html($('#sb')),
    sections,
    css,
    diagrams,
    groups,
};

const output = `docs/migration-inventory/${slug}.json`;
const serialized = JSON.stringify(inventory, null, 2) + '\n';
if (process.argv.includes('--check')) {
    if (fs.readFileSync(output, 'utf8') !== serialized) {
        throw new Error('Inventory differs from archived sources');
    }
} else {
    fs.writeFileSync(output, serialized);
}
console.log({
    categories: sections.map((s) => s.name),
    css: css.length,
    diagrams: diagrams.length,
    groups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.items.length])),
});
