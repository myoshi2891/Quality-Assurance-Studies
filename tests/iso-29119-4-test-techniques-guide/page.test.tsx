import { describe, it, expect } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { load } from 'cheerio';
import { isTag, type AnyNode } from 'domhandler';
import postcss from 'postcss';
import inventory from '../../docs/migration-inventory/iso-29119-4-test-techniques-guide.json';
import {
    applyReviewCorrections,
    REVIEWED_STATEMENT_COVERAGE_PYTHON,
    reviewedGroupItems,
} from './review-corrections';
import { sourceModule } from '../helpers/source-module';

const base = 'app/iso-29119-4-test-techniques-guide';
const scope = '.iso29119-4-page';
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

function textTokens(root: ReturnType<ReturnType<typeof load>>): string {
    const parts: string[] = [];
    const walk = (node: AnyNode) => {
        if (node.type === 'text') {
            const t = norm(node.data);
            if (t) parts.push(t);
            return;
        }
        if (isTag(node)) {
            for (const child of node.children) walk(child);
        }
    };
    root.contents().each((_, n) => walk(n));
    return parts.join(' ');
}

export function tree(n: AnyNode): unknown {
    if (n.type === 'text') return norm(n.data) || null;
    if (!isTag(n)) return null;
    const attrs = { ...n.attribs };
    for (const k of Object.keys(attrs)) {
        if (k.startsWith('aria-') || ['role', 'inert', 'tabindex'].includes(k)) delete attrs[k];
    }
    if (attrs.class) attrs.class = attrs.class.replace(/\s*active\b/g, '').trim();
    if (attrs.class === '') delete attrs.class;
    if (n.tagName === 'button') delete attrs.type;
    return {
        tag: n.tagName,
        attrs,
        children:
            attrs.class === 'diagram'
                ? []
                : n.children.map(tree).filter((c) => c !== null),
    };
}

export function canonical(html: string, original = false) {
    const $ = load(original ? applyReviewCorrections(html) : html);
    $('script').remove();
    if (original) {
        $('a[href^="http"]').attr('target', '_blank').attr('rel', 'noopener noreferrer');
        // Normalize original <table><tr><th>...</th></tr>... into <thead>/<tbody> for valid React DOM comparison
        $('table').each((_, tableEl) => {
            const $table = $(tableEl);
            if ($table.children('thead').length > 0) return;
            const $tbody = $table.children('tbody');
            const $rows = $tbody.length > 0 ? $tbody.children('tr') : $table.children('tr');
            const $first = $rows.first();
            if ($first.length > 0 && $first.children('th').length > 0) {
                const $thead = $('<thead></thead>');
                $thead.append($first);
                $table.prepend($thead);
            }
        });
    }
    // Compare code blocks by exact text content in structural tree (token spans verified separately)
    $('pre code').each((_, n) => {
        $(n).text($(n).text());
    });
    $('body, main, header, .meta, .meta > div, .tw, ul, ol, details, table, thead, tbody, tr')
        .contents()
        .filter((_, n) => n.type === 'text' && !n.data.trim())
        .remove();
    return $;
}

const markupCache = new Map<string, string>();
export function render(file: string, development = false) {
    const key = `${file}:${development}`;
    let markup = markupCache.get(key);
    if (markup === undefined) {
        const Page = sourceModule(`${base}/${file}.tsx`, { development })
            .default as React.ComponentType;
        markup = renderToStaticMarkup(<Page />);
        markupCache.set(key, markup);
    }
    return canonical(markup);
}

describe('source CSS', () => {
    inventory.css.forEach((rule, i) =>
        it(`rule ${i}: ${rule.selector} with all declarations`, () => {
            const selector = rule.selector
                .split(',')
                .map((s) =>
                    [':root', 'html', 'body'].includes(s.trim()) ? scope : `${scope} ${s.trim()}`,
                )
                .join(', ');
            const candidates: unknown[] = [];
            postcss.parse(readFileSync(`${base}/guide.css`, 'utf8')).walkRules((r) => {
                if (
                    r.selector === selector &&
                    (r.parent?.type === 'atrule' ? (r.parent as postcss.AtRule).params : null) ===
                        rule.media
                ) {
                    candidates.push(
                        r.nodes
                            .filter((n) => n.type === 'decl')
                            .map((d) => {
                                const n = d as postcss.Declaration;
                                return [n.prop, n.value, n.important ? '!important' : null];
                            }),
                    );
                }
            });
            expect(candidates).toContainEqual(rule.decls);
        }),
    );

    it('scopes every rule, restores native elements, protects Mermaid/lists/code, and offsets chrome', () => {
        const css = readFileSync(`${base}/guide.css`, 'utf8');
        postcss.parse(css).walkRules((r) =>
            r.selectors.forEach((s) =>
                expect(
                    s.startsWith(scope) || s === 'html:has(.iso29119-4-page)',
                ).toBe(true),
            ),
        );
        for (const snippet of [
            'all: revert',
            'var(--disclaimer-height, 0px)',
            '100dvh',
            'prefers-reduced-motion: reduce',
            'foreignObject',
            '.mermaid-wrapper',
            '.statediagram-state',
            'scroll-margin-top: calc',
            'list-style-type: disc',
            '.code-line',
        ]) {
            expect(css).toContain(snippet);
        }
        expect(readFileSync(`${base}/page.tsx`, 'utf8')).toContain("import './guide.css'");

        const rules: postcss.Rule[] = [];
        postcss.parse(css).walkRules((rule) => {
            rules.push(rule);
        });
        const reset = (selector: string) =>
            Object.fromEntries(
                rules
                    .filter((rule) => rule.selectors.includes(selector))
                    .flatMap((rule) =>
                        rule.nodes
                            .filter((node): node is postcss.Declaration => node.type === 'decl')
                            .map((decl) => [decl.prop, { value: decl.value, important: !!decl.important }]),
                    ),
            );

        expect(reset(`${scope} .mermaid-wrapper`)).toEqual(
            Object.fromEntries(
                Object.entries({
                    background: 'transparent',
                    border: 'none',
                    'border-radius': '0',
                    'box-shadow': 'none',
                    margin: '0',
                    padding: '0',
                    width: '100%',
                    'max-width': 'none',
                }).map(([prop, value]) => [prop, { value, important: true }]),
            ),
        );
        for (const selector of ['.mermaid-container', '.mermaid-wrap']) {
            expect(reset(`${scope} ${selector}`)).toMatchObject({
                'overflow-x': { value: 'auto', important: true },
                width: { value: '100%', important: true },
                'max-width': { value: '100%', important: true },
            });
        }
        expect(reset(`${scope} .mermaid-wrapper svg`)['max-width']).toEqual({
            value: 'none',
            important: true,
        });
        // 原本の 14px は固定値のため、利用者のルート文字サイズに追従する 1rem へ補正する
        for (const selector of ['td', 'tbody td']) {
            expect(reset(`${scope} ${selector}`)['font-size']).toEqual({ value: '1rem', important: true });
        }
    });
});

describe('all original diagrams', () => {
    inventory.diagrams.forEach((diagram, i) =>
        it(`${diagram.id}: exact source, local base theme, accessible label, and valid Mermaid parse`, async () => {
            const charts: string[] = [];
            const Diagram = sourceModule(`${base}/Diagram.tsx`, {
                onMermaidChart: (c) => charts.push(c),
            }).default as React.ComponentType<{ index: number }>;
            const $ = load(renderToStaticMarkup(<Diagram index={i} />));
            expect(charts).toHaveLength(1);
            const chart = charts[0]!;
            expect(chart.slice(chart.indexOf('}%%') + 3).trim()).toBe(diagram.source);
            expect($('[role="img"]').attr('aria-label')).toBe(diagram.description);
            const config = JSON.parse(chart.match(/%%\{init: ([\s\S]*?)\}%%/)![1]!);
            expect(config.theme).toBe('base');
            expect(config.flowchart).toMatchObject({
                useMaxWidth: false,
                htmlLabels: true,
                nodeSpacing: 30,
                rankSpacing: 36,
            });
            expect(config.state).toMatchObject({ useMaxWidth: false });
            expect(config.themeVariables).toMatchObject({
                background: '#0d1b2d',
                primaryColor: '#16305a',
                mainBkg: '#16305a',
                stateBkg: '#16305a',
                primaryTextColor: '#e6edf7',
                primaryBorderColor: '#7c9eff',
                lineColor: '#9cb0cf',
                edgeLabelBackground: '#0d1b2d',
            });
            expect(chart.split('}%%')[0]).not.toContain("'");
            const entry: string = 'mermaid/dist/mermaid.esm.mjs';
            const mermaid = (await import(entry)).default;
            expect(await mermaid.parse(chart)).toBeTruthy();
        }),
    );
});

describe('PythonCodeBlock syntax highlighter', () => {
    const expectedCodeBlocks = reviewedGroupItems(
        'codeBlocks',
        inventory.groups.codeBlocks.selector,
        inventory.groups.codeBlocks.items,
        inventory.originalBody,
    );
    expectedCodeBlocks.forEach((html, i) =>
        it(`code block ${i}: preserves exact text, wraps lines in .code-line, and emits .tk-* tokens`, () => {
            const expectedText = load(html)('code').text();
            const PythonCodeBlock = sourceModule(`${base}/PythonCodeBlock.tsx`)
                .default as React.ComponentType<{ code: string; label: string }>;
            const $ = load(
                renderToStaticMarkup(<PythonCodeBlock code={expectedText} label="コード例" />),
            );
            expect($('pre code.language-python').text()).toBe(expectedText);
            expect($('pre code .code-line').length).toBe(expectedText.split('\n').length);
            expect($('pre code span[class^="tk-"]').length).toBeGreaterThan(0);
        }),
    );

    it('exposes every scrollable code block as a named keyboard-focusable region', () => {
        const $ = render('page');
        const blocks = $('pre').toArray();
        expect(blocks.map((pre) => [$(pre).attr('tabindex'), $(pre).attr('role')])).toEqual(
            expectedCodeBlocks.map(() => ['0', 'region']),
        );
        expect(blocks.map((pre) => $(pre).attr('aria-label'))).toEqual([
            '年齢別運賃のテストコード例',
            '構造ベース技法の題材となる関数のコード例',
            '文カバレッジの限界を示すコード例',
        ]);
    });

    it('Section05 statement-coverage callout defines runnable multiline def f(x)', () => {
        const $ = render('Section05');
        const callout = $('.callout.warn');
        expect(callout.find('pre code.language-python').text()).toBe(
            REVIEWED_STATEMENT_COVERAGE_PYTHON,
        );
        expect(callout.text()).not.toContain('y=0; if x>0: y=1; return y');
        expect(callout.text()).toContain('f(1)');
    });
});

describe('sidebar navigation structure', () => {
    it('renders #sb and #tg matching original TOC links in order', () => {
        const actual = render('page');
        const original = canonical(inventory.originalBody, true);
        for (const selector of ['#sb', '#tg']) {
            expect(tree(actual(selector)[0]!)).toEqual(tree(original(selector)[0]!));
        }
        expect(actual('#sb a').length).toBe(inventory.groups.toc.items.length);
        const navSource = readFileSync(`${base}/NavBar.tsx`, 'utf8');
        expect(navSource).not.toContain('href="#');
    });
});

function describeCategory(i: number) {
    const section = inventory.sections[i]!;
    describe(`category ${i}: ${section.name}`, () => {
        for (const dev of [false, true]) {
            it(`complete ordered DOM and text: SWC development=${dev}`, () => {
                const actual = render(`Section${String(i).padStart(2, '0')}`, dev);
                const expected = canonical(section.html, true);
                expect(
                    actual('body')
                        .contents()
                        .toArray()
                        .map(tree)
                        .filter((c) => c !== null),
                ).toEqual(
                    expected('body')
                        .contents()
                        .toArray()
                        .map(tree)
                        .filter((c) => c !== null),
                );
                actual('.diagram').empty();
                expected('.diagram').empty();
                expect(textTokens(actual('body'))).toBe(textTokens(expected('body')));
            });
        }
    });
}

describeCategory(0);
describeCategory(1);
describeCategory(2);
describeCategory(3);
describeCategory(4);
describeCategory(5);
describeCategory(6);
describeCategory(7);
describeCategory(8);
describeCategory(9);
describeCategory(10);
describeCategory(11);
describeCategory(12);
describeCategory(13);

describe('fixed ordered inventories (1-to-1 with zero missing or extra)', () => {
    for (const [group, { selector, items }] of Object.entries(inventory.groups)) {
        const expectedItems = reviewedGroupItems(group, selector, items, inventory.originalBody);
        it(`${group}: exact count (${expectedItems.length}) rejects missing AND extra elements`, () => {
            expect(render('page')(selector).length).toBe(expectedItems.length);
        });
        expectedItems.forEach((html, i) =>
            it(`${group}[${i}]: complete structure, attributes and text`, () => {
                const actual = render('page')(selector).eq(i);
                const expected = canonical(html, true)('body').children().first();
                expect(tree(actual[0]!)).toEqual(tree(expected[0]!));
            }),
        );
    }

    it('contains zero Gherkin/Feature code blocks as in original HTML', () => {
        expect(render('page')('code.language-gherkin').length).toBe(0);
    });
});

for (const development of [false, true]) {
    it(`complete assembled page and sidebar, SWC development=${development}`, () => {
        const actual = render('page', development);
        const original = canonical(inventory.originalBody, true);
        for (const selector of ['main.main', '#sb', '#tg']) {
            expect(tree(actual(selector)[0]!)).toEqual(tree(original(selector)[0]!));
        }
        actual('.diagram').empty();
        original('.diagram').empty();
        expect(textTokens(actual('main'))).toBe(textTokens(original('main')));
        const ids = actual('[id]')
            .map((_, n) => actual(n).attr('id'))
            .get();
        expect(new Set(ids).size).toBe(ids.length);
    });
}

it('archives identical original HTML and Markdown with no root duplicates', () => {
    for (const ext of ['html', 'md'] as const) {
        const file = `archive/${ext}-archive/iso/Iso-29119-4-test-techniques-guide.${ext}`;
        expect(existsSync(file)).toBe(true);
        expect(createHash('sha256').update(readFileSync(file)).digest('hex')).toBe(
            inventory.hashes[ext],
        );
        expect(existsSync(`Iso-29119-4-test-techniques-guide.${ext}`)).toBe(false);
    }
});
