'use client';

import React, { useState } from 'react';
import Mermaid from '../../components/Mermaid';
import { DIAGRAMS, DIAGRAM_IDS, DESCRIPTIONS } from './diagrams';

/** Render a Mermaid diagram from the original guide with accessible labeling and failure fallback. */
export default function Diagram({ index }: { index: number }) {
    const [failed, setFailed] = useState(false);
    const id = DIAGRAM_IDS[index]!;
    const description = DESCRIPTIONS[index]!;

    return (
        <>
            <div
                className="diagram"
                id={id}
                tabIndex={0}
                role="img"
                aria-label={description}
            >
                <Mermaid chart={DIAGRAMS[index]!} onRenderError={() => setFailed(true)} />
            </div>
            {failed && <p role="alert">図表の描画に失敗しました。{description}</p>}
        </>
    );
}
