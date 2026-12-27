import { test, expect } from '@playwright/test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, existsSync } from 'node:fs';
import { transformSync } from 'next/dist/build/swc';
import { sourceModule } from '../tests/helpers/source-module';
import { applyReviewCorrections } from '../tests/iso-29119-4-test-techniques-guide/review-corrections';
import inventory from '../docs/migration-inventory/iso-29119-4-test-techniques-guide.json';

const base = 'app/iso-29119-4-test-techniques-guide';
const globals =
    readFileSync('node_modules/tailwindcss/preflight.css', 'utf8') +
    readFileSync('app/globals.css', 'utf8');
// 原本からの意図的な補正: 表の本文セルをルートの文字サイズに追従させる
const reviewedTableCss = 'td{font-size:1rem}';
const retained = readFileSync(
    'app/istqb-ct-game-complete-guide/istqb-ct-game-complete-guide.css',
    'utf8',
);

function markup() {
    const Page = sourceModule(`${base}/page.tsx`).default as React.ComponentType;
    return renderToStaticMarkup(React.createElement(Page));
}

function readOriginalHtml() {
    return readFileSync(
        existsSync('Iso-29119-4-test-techniques-guide.html')
            ? 'Iso-29119-4-test-techniques-guide.html'
            : 'archive/html-archive/iso/Iso-29119-4-test-techniques-guide.html',
        'utf8',
    );
}

const selectors = [
    '.sidebar',
    '.sidebar h2',
    '.sidebar a',
    '.main',
    '.hero',
    '.badge',
    '.hero h1',
    '.hero p',
    '.meta',
    '.meta div',
    '.meta span',
    '.meta b',
    'h2.sec',
    'h3',
    'p',
    'ul',
    'li',
    'a',
    'code',
    'pre',
    'pre code',
    '.tw',
    'table',
    'th',
    'td',
    '.callout',
    '.callout.warn',
    '.callout b.t',
    '.diagram',
    'details',
    'summary',
    'footer',
];

const properties = [
    'color',
    'backgroundColor',
    'fontFamily',
    'fontSize',
    'fontWeight',
    'fontStyle',
    'lineHeight',
    'letterSpacing',
    'textAlign',
    'whiteSpace',
    'textTransform',
    'marginTop',
    'marginRight',
    'marginBottom',
    'marginLeft',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
    'borderTopColor',
    'borderRightColor',
    'borderBottomColor',
    'borderLeftColor',
    'borderRadius',
    'display',
    'width',
    'minWidth',
    'maxWidth',
    'minHeight',
    'listStyleType',
    'boxShadow',
    'backgroundImage',
    'overflowX',
    'verticalAlign',
    'webkitTextFillColor',
    'animationName',
];

for (const width of [390, 768, 900, 901, 1440]) {
    for (const order of ['before', 'after']) {
        test(`${width}px styles ${order}: every source category and declaration`, async ({
            page,
        }) => {
            await page.setViewportSize({ width, height: 980 });
            const ref = await page.context().newPage();
            await ref.setViewportSize({ width, height: 980 });
            await ref.setContent(
                `<style>${inventory.originalCss}${reviewedTableCss}</style>${applyReviewCorrections(inventory.originalBody)}`,
            );
            const own = readFileSync(`${base}/guide.css`, 'utf8');
            await page.setContent(
                `<style>${globals}${order === 'before' ? retained + own : own + retained}</style>${markup()}`,
            );
            for (const p of [ref, page]) {
                await p
                    .locator('.diagram')
                    .evaluateAll((nodes) => nodes.forEach((n) => n.replaceChildren()));
                await p
                    .locator('details')
                    .evaluateAll((nodes) =>
                        nodes.forEach((n) => ((n as HTMLDetailsElement).open = true)),
                    );
            }
            const collect = ({
                root,
                selectors,
                properties,
            }: {
                root: string;
                selectors: string[];
                properties: string[];
            }) =>
                Object.fromEntries(
                    selectors.map((selector) => [
                        selector,
                        Array.from(document.querySelectorAll(root + selector), (el) => {
                            const s = getComputedStyle(el);
                            return Object.fromEntries(
                                properties.map((p) => [p, s[p as keyof CSSStyleDeclaration]]),
                            );
                        }),
                    ]),
                );
            const expected = await ref.evaluate(collect, { root: '', selectors, properties });
            const actual = await page.evaluate(collect, {
                root: '.iso29119-4-page ',
                selectors,
                properties,
            });
            for (const selector of selectors) {
                expect.soft(actual[selector], selector).toEqual(expected[selector]);
            }
            const pseudo = (el: Element) => {
                const s = getComputedStyle(el, '::before');
                return {
                    content: s.content,
                    width: s.width,
                    height: s.height,
                    background: s.backgroundImage,
                    position: s.position,
                    top: s.top,
                    right: s.right,
                    pointer: s.pointerEvents,
                };
            };
            const expectedPseudo = await ref.locator('.hero').evaluate(pseudo);
            expect(await page.locator('.hero').evaluate(pseudo)).toEqual({
                ...expectedPseudo,
                pointer: 'none',
            });
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
                true,
            );
            await ref.close();
        });
    }
}

const shared = readFileSync('components/Mermaid.tsx', 'utf8');
const sharedConfig = Function(
    'return (' + shared.match(/mermaid\.initialize\((\{[\s\S]*?\n\})\);/)![1] + ');',
)() as object;
const fixupStart = shared.indexOf('function applySvgFixups');
const fixups = transformSync(shared.slice(fixupStart, shared.indexOf('/**', fixupStart)), {
    filename: 'fixups.ts',
    jsc: { parser: { syntax: 'typescript' } },
}).code as string;

for (const width of [390, 1440]) {
    for (const [i, d] of inventory.diagrams.entries()) {
        test(`${width}px ${d.id}: real SVG typography, palette, nodes and scrollability`, async ({
            page,
        }) => {
            await page.setViewportSize({ width, height: 980 });
            await page.setContent(
                `<style>${globals}${readFileSync(`${base}/guide.css`, 'utf8')}</style>${markup()}`,
            );
            await page.addScriptTag({ path: 'node_modules/mermaid/dist/mermaid.min.js' });
            const { DIAGRAMS } = sourceModule(`${base}/diagrams.ts`) as { DIAGRAMS: string[] };
            await page.evaluate(
                async ({ id, chart, config, fixups }) => {
                    const m = (
                        window as unknown as {
                            mermaid: {
                                initialize: (c: object) => void;
                                render: (id: string, c: string) => Promise<{ svg: string }>;
                            };
                        }
                    ).mermaid;
                    m.initialize(config);
                    const { svg } = await m.render('generated-' + id, chart);
                    const host = document.getElementById(id)!.querySelector('.mermaid-wrapper')!;
                    host.innerHTML = svg;
                    const applyFixups = Function(fixups + ';return applySvgFixups;')() as (
                        el: SVGSVGElement,
                        c: string,
                    ) => void;
                    applyFixups(host.querySelector('svg')!, chart);
                },
                { id: d.id, chart: DIAGRAMS[i]!, config: sharedConfig, fixups },
            );

            expect(await page.locator(`#${d.id} svg`).count()).toBe(1);
            const geometry = await page.locator(`#${d.id}`).evaluate((el) => {
                const svg = el.querySelector('svg')!;
                el.scrollLeft = 0;
                const box = svg.getBoundingClientRect();
                const left = box.left;
                el.scrollLeft = el.scrollWidth;
                const nodes = Array.from(
                    svg.querySelectorAll('g.node, g.statediagram-state'),
                    (n) => {
                        const r = n.getBoundingClientRect();
                        return { w: r.width, h: r.height };
                    },
                );
                return {
                    width: box.width,
                    height: box.height,
                    left,
                    outer: el.getBoundingClientRect().left,
                    scroll: el.scrollLeft,
                    moved: left - svg.getBoundingClientRect().left,
                    nodes,
                };
            });
            expect(geometry.width).toBeGreaterThan(0);
            expect(geometry.height).toBeGreaterThan(0);
            expect(geometry.left).toBeGreaterThanOrEqual(geometry.outer - 1);
            expect(Math.abs(geometry.scroll - geometry.moved)).toBeLessThanOrEqual(1);
            expect(geometry.nodes.length).toBeGreaterThan(0);
            expect(geometry.nodes.every((n) => n.w > 0 && n.h > 0)).toBe(true);
        });
    }
}

for (const width of [390, 768, 900, 901, 1440]) {
    test(`${width}px chrome offsets, keyboard disclosures and mermaid reset protection`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 980 });
        await page.setContent(
            `<style>${globals}${readFileSync(`${base}/guide.css`, 'utf8')}</style>${markup()}`,
        );
        for (const height of [38, 76, 120]) {
            await page.evaluate(
                (h) => document.documentElement.style.setProperty('--disclaimer-height', h + 'px'),
                height,
            );
            await expect(page.locator('#sb')).toHaveCSS('top', `${60 + height}px`);
            if (width <= 900) {
                await expect(page.locator('#tg')).toHaveCSS('top', `${70 + height}px`);
            }
            for (const selector of ['h2.sec', 'h3']) {
                await expect(page.locator(selector).last()).toHaveCSS(
                    'scroll-margin-top',
                    `${(width <= 900 ? 132 : 80) + height}px`,
                );
            }
        }
        for (const d of await page.locator('details').all()) {
            const summary = d.locator('summary');
            await summary.focus();
            await page.keyboard.press('Enter');
            await expect(d).toHaveAttribute('open', '');
            await page.keyboard.press('Space');
            await expect(d).not.toHaveAttribute('open');
        }
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
    });
}

test('all Python code blocks preserve original syntax tokens, colors and whitespace', async ({
    page,
}) => {
    const ref = await page.context().newPage();
    await ref.setContent(
        `<style>${inventory.originalCss}</style>${applyReviewCorrections(inventory.originalBody)}`,
    );
    const original = readOriginalHtml();
    const start = original.indexOf('var KW =');
    const end = original.indexOf('</script>', start);
    const body = original.slice(start, end).replace(/\}\)\(\);\s*$/, '');
    await ref.addScriptTag({ content: '(()=>{' + body + '})();' });
    await page.setContent(
        `<style>${globals}${readFileSync(`${base}/guide.css`, 'utf8')}</style>${markup()}`,
    );
    const collect = (n: Element) => ({
        text: n.textContent,
        tokens: Array.from(n.querySelectorAll('span[class^="tk-"]'), (s) => ({
            className: s.className,
            text: s.textContent,
            color: getComputedStyle(s).color,
            fontStyle: getComputedStyle(s).fontStyle,
        })),
    });
    expect(await page.locator('pre code.language-python').count()).toBe(3);
    for (let i = 0; i < 3; i++) {
        expect(await page.locator('pre code.language-python').nth(i).evaluate(collect)).toEqual(
            await ref.locator('pre code.language-python').nth(i).evaluate(collect),
        );
    }
    await ref.close();
});
