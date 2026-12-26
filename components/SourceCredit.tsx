'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { findSyllabusCredit, type SourceDocument } from '../lib/istqb-credits';
import './source-credit.css';

/** 出典への外部リンク。 */
function SourceLink({ source, children }: { source: SourceDocument; children?: ReactNode }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer">
      {children ?? source.title}
    </a>
  );
}

/**
 * シラバスを土台にしたガイドの末尾に、出典と著作権者を表示する。
 *
 * ルートレイアウトに 1 か所だけ置き、現在のパスから出典を引く。シラバスを土台にしていない
 * ページと 404 ページでは何も描画しない。
 */
export function SourceCredit() {
  const credit = findSyllabusCredit(usePathname());
  if (!credit) return null;

  return (
    <aside className="source-credit" aria-label="出典と著作権">
      <div>
        <h2>出典と著作権</h2>
        <p>
          このページは、次のシラバスを土台にした非公式の学習用解説です。シラバスの著作権は、著者および
          International Software Testing Qualifications Board（ISTQB®）に帰属します。
        </p>
        <ul>
          {credit.syllabi.map((syllabus) => (
            <li key={syllabus.title}>
              <SourceLink source={syllabus} />
              {' — 著者: '}
              {syllabus.authors.join('、')}
              {syllabus.hasEarlierAuthors && ' ほか旧版の著者（全員の氏名は原文の Copyright Notice を参照）'}
              {syllabus.japaneseEdition && (
                <>
                  {'。日本語版: '}
                  <SourceLink source={syllabus.japaneseEdition} />
                </>
              )}
            </li>
          ))}
        </ul>
        {credit.sampleExam && (
          <p>
            {'一部の設問と解説は、公式サンプル試験 '}
            <SourceLink source={credit.sampleExam} />
            {'（著作権者は同じ）をもとにしています。'}
          </p>
        )}
        <p>ISTQB® は International Software Testing Qualifications Board の登録商標です。</p>
      </div>
    </aside>
  );
}
