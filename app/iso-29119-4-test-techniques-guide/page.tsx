import React from 'react';
import type { Metadata } from 'next';
import './guide.css';
import NavBar from './NavBar';
import Section00 from './Section00';
import Section01 from './Section01';
import Section02 from './Section02';
import Section03 from './Section03';
import Section04 from './Section04';
import Section05 from './Section05';
import Section06 from './Section06';
import Section07 from './Section07';
import Section08 from './Section08';
import Section09 from './Section09';
import Section10 from './Section10';
import Section11 from './Section11';
import Section12 from './Section12';
import Section13 from './Section13';

export const metadata: Metadata = {
    title: 'ISO/IEC/IEEE 29119-4:2021 テスト技法 ― 初学者向けステップバイステップ解説',
    description:
        'テスト設計技法の「道具箱」であるISO/IEC/IEEE 29119-4:2021を、仕様・構造・経験ベースの例題と図解で一歩ずつ理解する学習ガイド。',
};

/** ISO/IEC/IEEE 29119-4:2021 Test Techniques beginner guide page. */
export default function Page() {
    return (
        <div className="iso29119-4-page">
            <NavBar />
            <main className="main">
                <Section00 />
                <Section01 />
                <Section02 />
                <Section03 />
                <Section04 />
                <Section05 />
                <Section06 />
                <Section07 />
                <Section08 />
                <Section09 />
                <Section10 />
                <Section11 />
                <Section12 />
                <Section13 />
            </main>
        </div>
    );
}
