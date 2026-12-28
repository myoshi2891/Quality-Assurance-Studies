import { afterEach, expect, it } from 'bun:test';
import React, { act } from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { sourceModule } from '../helpers/source-module';
import inventory from '../../docs/migration-inventory/iso-29119-4-test-techniques-guide.json';

const base = 'app/iso-29119-4-test-techniques-guide';
afterEach(cleanup);

function component(file: string) {
    return sourceModule(`${base}/${file}.tsx`).default as React.ComponentType;
}

it('mobile drawer handles toggle, backdrop, Escape, focus, modified links, inert, Tab and unmount', () => {
    const original = window.matchMedia;
    window.matchMedia = (() => ({
        matches: true,
        addEventListener() {},
        removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
    try {
        const NavBar = component('NavBar');
        const r = render(
            <div className="iso29119-4-page">
                <NavBar />
                <main className="main" />
            </div>,
        );
        const nav = r.container.querySelector('nav')!;
        const button = r.getByRole('button');
        const main = r.container.querySelector('main')!;
        expect(nav.hasAttribute('inert')).toBe(true);
        expect(button.getAttribute('aria-controls')).toBe(nav.id);

        for (const dismiss of ['escape', 'link', 'scrim', 'toggle']) {
            fireEvent.click(button);
            expect(button.getAttribute('aria-expanded')).toBe('true');
            expect(main.hasAttribute('inert')).toBe(true);
            expect(document.body.style.overflow).toBe('hidden');
            const a = nav.querySelector('a')!;
            expect(document.activeElement).toBe(a);
            fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
            expect(document.activeElement).toBe(button);
            fireEvent.keyDown(document, { key: 'Tab' });
            expect(document.activeElement).toBe(a);
            for (const key of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
                fireEvent.click(a, { [key]: true });
                expect(button.getAttribute('aria-expanded')).toBe('true');
            }
            if (dismiss === 'escape') fireEvent.keyDown(document, { key: 'Escape' });
            else if (dismiss === 'link') fireEvent.click(a);
            // ボタンをクリックしてもフォーカスが移らないブラウザーがあるため、focus() は呼ばない
            else if (dismiss === 'toggle') fireEvent.click(button);
            else fireEvent.click(r.container.querySelector('.scrim')!);
            expect(button.getAttribute('aria-expanded')).toBe('false');
            expect(main.hasAttribute('inert')).toBe(false);
            // 要素同士を toBe で比べると、失敗時の差分表示が終わらないため真偽値で比べる
            expect(document.activeElement === button, `${dismiss} で閉じた後のフォーカス`).toBe(true);
        }

        const header = document.createElement('header');
        const globalButton = document.createElement('button');
        header.append(globalButton);
        document.body.append(header);
        const preserved = document.createElement('div');
        preserved.setAttribute('inert', '');
        document.body.append(preserved);
        try {
            fireEvent.click(button);
            const dialog = r.getByRole('dialog', { name: '目次' });
            expect(dialog.getAttribute('aria-modal')).toBe('true');
            expect(dialog.contains(nav)).toBe(true);
            expect(dialog.contains(button)).toBe(true);
            expect(header.hasAttribute('inert')).toBe(true);
            expect(dialog.closest('[inert]')).toBeNull();
            fireEvent.keyDown(document, { key: 'Escape' });
            expect(r.queryByRole('dialog')).toBeNull();
            expect(header.hasAttribute('inert')).toBe(false);
            expect(preserved.hasAttribute('inert')).toBe(true);
            expect(document.activeElement).toBe(button);
        } finally {
            header.remove();
            preserved.remove();
        }

        fireEvent.click(button);
        r.unmount();
        expect(document.body.style.overflow).toBe('');
        expect(main.hasAttribute('inert')).toBe(false);
    } finally {
        window.matchMedia = original;
    }
});

it('TOC observes all 13 headings, follows each fragment and disconnects on unmount', () => {
    const saved = globalThis.IntersectionObserver;
    const observed: Element[] = [];
    let disconnected = false;
    globalThis.IntersectionObserver = class {
        observe(n: Element) {
            observed.push(n);
        }
        disconnect() {
            disconnected = true;
        }
    } as unknown as typeof IntersectionObserver;

    const heads = document.createElement('div');
    heads.innerHTML = inventory.groups.toc.items
        .map((html) => {
            const href = html.match(/href="([^"]+)/)![1]!;
            return `<h2 id="${href.slice(1)}">heading</h2>`;
        })
        .join('');
    document.body.append(heads);

    try {
        const NavBar = component('NavBar');
        const r = render(
            <div className="iso29119-4-page">
                <NavBar />
                <main className="main" />
            </div>,
        );
        expect(observed.map((n) => n.id)).toEqual([...heads.children].map((n) => n.id));
        for (const h of heads.children) {
            history.replaceState(null, '', '#' + h.id);
            fireEvent(window, new Event('hashchange'));
            const links = r.container.querySelectorAll('a[aria-current="location"]');
            expect(links).toHaveLength(1);
            expect(links[0]!.getAttribute('href')).toBe('#' + h.id);
        }
        r.unmount();
        expect(disconnected).toBe(true);
    } finally {
        globalThis.IntersectionObserver = saved;
        heads.remove();
        history.replaceState(null, '', '/');
    }
});

for (const [index, d] of inventory.diagrams.entries()) {
    it(`diagram ${index} (${d.id}): accessible failure fallback`, async () => {
        let onError: (() => void) | undefined;
        const Diagram = sourceModule(`${base}/Diagram.tsx`, {
            onMermaidChart: (_, cb) => {
                onError = cb;
            },
        }).default as React.ComponentType<{ index: number }>;
        const r = render(<Diagram index={index} />);
        expect(r.getByRole('img').getAttribute('aria-label')).toBe(d.description);
        await act(async () => onError?.());
        const alert = r.getByRole('alert');
        expect(alert.textContent).toContain(d.description);
        expect(alert.closest('[role="img"]')).toBeNull();
        expect(alert.previousElementSibling).toBe(r.getByRole('img'));
    });
}

it('keeps the active TOC entry inside the sidebar viewport', () => {
    const NavBar = component('NavBar');
    const r = render(<NavBar />);
    const sidebar = r.container.querySelector('nav')!;
    const link = sidebar.querySelectorAll<HTMLAnchorElement>('a')[12]!;
    sidebar.getBoundingClientRect = () => ({ top: 100, bottom: 700, height: 600 }) as DOMRect;
    link.getBoundingClientRect = () => ({ top: 900, bottom: 930, height: 30 }) as DOMRect;
    history.replaceState(null, '', link.getAttribute('href')!);
    fireEvent(window, new Event('hashchange'));
    expect(sidebar.scrollTop).toBe(600);
    history.replaceState(null, '', '/');
});

it('keeps the desktop sidebar non-modal and the background interactive', () => {
    const original = window.matchMedia;
    window.matchMedia = (() => ({
        matches: false,
        addEventListener() {},
        removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
    try {
        const NavBar = component('NavBar');
        const r = render(
            <div className="iso29119-4-page">
                <NavBar />
                <main className="main" />
            </div>,
        );
        expect(r.queryByRole('dialog')).toBeNull();
        expect(r.container.querySelector('nav')!.hasAttribute('inert')).toBe(false);
        expect(r.container.querySelector('main')!.hasAttribute('inert')).toBe(false);
    } finally {
        window.matchMedia = original;
    }
});

it('moves focus from mobile toggle to desktop TOC link on resize, preserving other focus', () => {
    const original = window.matchMedia;
    let matches = true;
    const listeners = new Set<() => void>();
    window.matchMedia = (() => ({
        get matches() {
            return matches;
        },
        addEventListener(_: string, fn: () => void) {
            listeners.add(fn);
        },
        removeEventListener(_: string, fn: () => void) {
            listeners.delete(fn);
        },
    })) as unknown as typeof window.matchMedia;
    try {
        const NavBar = component('NavBar');
        const r = render(
            <div className="iso29119-4-page">
                <NavBar />
                <main className="main">
                    <a href="#body-link">body</a>
                </main>
            </div>,
        );
        const nav = r.container.querySelector('nav')!;
        const button = r.getByRole('button');
        const firstLink = nav.querySelector<HTMLAnchorElement>('a[href]')!;
        const bodyLink = r.container.querySelector<HTMLAnchorElement>('main a')!;

        button.focus();
        expect(document.activeElement).toBe(button);
        expect(nav.hasAttribute('inert')).toBe(true);
        act(() => {
            matches = false;
            listeners.forEach((fn) => fn());
        });
        expect(nav.hasAttribute('inert')).toBe(false);
        expect(document.activeElement).toBe(firstLink);

        act(() => {
            matches = true;
            listeners.forEach((fn) => fn());
        });
        bodyLink.focus();
        expect(document.activeElement).toBe(bodyLink);
        act(() => {
            matches = false;
            listeners.forEach((fn) => fn());
        });
        expect(document.activeElement).toBe(bodyLink);
    } finally {
        window.matchMedia = original;
    }
});

it('server-rendered full page hydrates without warnings or mismatches', async () => {
    const Page = component('page');
    const container = document.createElement('div');
    document.body.append(container);
    container.innerHTML = renderToString(<Page />);
    const errors: unknown[] = [];
    const previous = console.error;
    console.error = (...args) => errors.push(args);
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        await act(async () => {
            root = hydrateRoot(container, <Page />, {
                onRecoverableError: (e) => errors.push(e),
            });
        });
        expect(errors).toEqual([]);
        expect(container.querySelectorAll('#src')).toHaveLength(1);
    } finally {
        await act(async () => root?.unmount());
        console.error = previous;
        container.remove();
    }
});
