import { load } from 'cheerio';

/** Reviewed comparison correction; archived sources and fixed inventory remain unchanged.
 * Replaces the invalid one-line Python snippet in Section05's statement-coverage callout
 * with a runnable multiline `def f(x):` function whose `f(1)` call achieves 100% statement
 * coverage and 50% branch coverage.
 */
export const REVIEWED_STATEMENT_COVERAGE_PYTHON = [
    'def f(x):',
    '    y = 0',
    '    if x > 0:',
    '        y = 1',
    '    return y',
].join('\n');

const ORIGINAL_SNIPPET = '<code>y=0; if x&gt;0: y=1; return y</code> を';
const REVIEWED_SNIPPET =
    '<pre><code class="language-python">def f(x):\n    y = 0\n    if x &gt; 0:\n        y = 1\n    return y</code></pre>この関数を';

export function applyReviewCorrections(html: string): string {
    return html.replace(ORIGINAL_SNIPPET, REVIEWED_SNIPPET);
}

export function reviewedGroupItems(
    group: string,
    selector: string,
    items: readonly string[],
    originalBody: string,
): string[] {
    if (group !== 'codeBlocks' && group !== 'inlineCode') {
        return [...items];
    }
    const $ = load(applyReviewCorrections(originalBody));
    return $(selector)
        .map((_, el) => $.html(el))
        .get();
}
