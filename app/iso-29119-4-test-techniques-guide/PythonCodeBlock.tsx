import React from 'react';

const KW =
    'def|return|if|elif|else|for|while|import|from|as|in|and|or|not|is|class|with|try|except|finally|raise|lambda|pass|break|continue|yield|assert|del|global|nonlocal';
const BI =
    'True|False|None|bool|int|str|float|list|dict|set|tuple|len|range|print|zip|all|any|sum|min|max|abs|sorted|enumerate|Counter';

const TOKEN_RE = new RegExp(
    [
        `(${/#[^\n]*/.source})`,
        `(${/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/.source})`,
        `(${/@[A-Za-z_][\w.]*/.source})`,
        /\b(def)(\s+)([A-Za-z_]\w*)/.source,
        `\\b(${KW})\\b`,
        `\\b(${BI})\\b`,
        /\b(\d+(?:\.\d+)?)\b/.source,
    ].join('|'),
    'g',
);

function tokenizeLine(line: string, lineIndex: number, isLast: boolean): React.ReactNode[] {
    const nodes: React.ReactNode[] = [];
    let last = 0;
    let key = 0;
    TOKEN_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = TOKEN_RE.exec(line)) !== null) {
        if (m.index > last) {
            nodes.push(line.slice(last, m.index));
        }
        if (m[1]) {
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-c">
                    {m[1]}
                </span>,
            );
        } else if (m[2]) {
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-s">
                    {m[2]}
                </span>,
            );
        } else if (m[3]) {
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-d">
                    {m[3]}
                </span>,
            );
        } else if (m[4]) {
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-k">
                    def
                </span>,
            );
            nodes.push(m[5]);
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-f">
                    {m[6]}
                </span>,
            );
        } else if (m[7]) {
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-k">
                    {m[7]}
                </span>,
            );
        } else if (m[8]) {
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-b">
                    {m[8]}
                </span>,
            );
        } else if (m[9]) {
            nodes.push(
                <span key={`${lineIndex}-${key++}`} className="tk-n">
                    {m[9]}
                </span>,
            );
        }
        last = TOKEN_RE.lastIndex;
    }
    const tail = line.slice(last) + (isLast ? '' : '\n');
    if (tail) nodes.push(tail);
    return nodes;
}

/** Render a Python code block with the exact syntax token classes from the source HTML. */
export default function PythonCodeBlock({ code, label }: { code: string; label: string }) {
    const lines = code.split('\n');
    return (
        <pre tabIndex={0} role="region" aria-label={label}>
            <code className="language-python">
                {lines.map((line, i) => (
                    <div key={i} className="code-line">
                        {tokenizeLine(line, i, i === lines.length - 1)}
                    </div>
                ))}
            </code>
        </pre>
    );
}
