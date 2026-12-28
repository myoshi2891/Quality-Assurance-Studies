'use client';

import React, { useEffect, useRef, useState } from 'react';
import { TOC_ITEMS } from './toc';
import { acquireBodyScrollLock } from '../../lib/bodyScrollLock';
import { claimModal } from '../../lib/modalOwner';

/** Render the fixed sidebar TOC and responsive mobile drawer with keyboard and scroll-spy support. */
export default function NavBar() {
    const [mobile, setMobile] = useState(false);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState('');
    const nav = useRef<HTMLElement>(null);
    const boundary = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const restoreDesktopFocus = useRef(false);
    const restoreMobileFocus = useRef(false);

    useEffect(() => {
        const query = window.matchMedia('(max-width: 900px)');
        const update = () => {
            const buttonFocused = document.activeElement === button.current;
            if (query.matches && nav.current?.contains(document.activeElement)) {
                restoreMobileFocus.current = true;
            }
            setMobile(query.matches);
            if (!query.matches) {
                if (buttonFocused) restoreDesktopFocus.current = true;
                setOpen(false);
            }
        };
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (!mobile || !restoreMobileFocus.current) return;
        restoreMobileFocus.current = false;
        button.current?.focus();
    }, [mobile]);

    useEffect(() => {
        if (mobile || !restoreDesktopFocus.current) return;
        restoreDesktopFocus.current = false;
        const sidebar = nav.current;
        if (!sidebar || sidebar.inert) return;
        sidebar.querySelector<HTMLAnchorElement>('a[href]')?.focus();
    }, [mobile]);

    useEffect(() => {
        if (!mobile || !open) return;
        const app = nav.current?.closest('.iso29119-4-page');
        const background: Element[] = [];
        let current: Element | null = boundary.current;
        while (current?.parentElement) {
            for (const sibling of current.parentElement.children) {
                if (sibling !== current && !sibling.hasAttribute('inert')) {
                    sibling.setAttribute('inert', '');
                    background.push(sibling);
                }
            }
            if (current.parentElement === document.body) break;
            current = current.parentElement;
        }
        const releaseScrollLock = acquireBodyScrollLock();
        const releaseModal = claimModal(() => setOpen(false));
        app?.classList.add('nav-open');
        nav.current?.querySelector<HTMLAnchorElement>('a')?.focus();
        return () => {
            app?.classList.remove('nav-open');
            background.forEach((element) => element.removeAttribute('inert'));
            releaseModal();
            releaseScrollLock();
        };
    }, [mobile, open]);

    function close(restoreFocus = true) {
        if (restoreFocus) button.current?.focus();
        setOpen(false);
    }

    useEffect(() => {
        if (!mobile || !open) return;
        const keydown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                close();
                return;
            }
            if (event.key !== 'Tab') return;
            const items: HTMLElement[] = [
                ...(nav.current?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []),
                ...(button.current ? [button.current] : []),
            ];
            const index = items.indexOf(document.activeElement as HTMLElement);
            const next =
                index < 0 ? 0 : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
            event.preventDefault();
            items[next]?.focus();
        };
        document.addEventListener('keydown', keydown);
        return () => document.removeEventListener('keydown', keydown);
    }, [mobile, open]);

    useEffect(() => {
        const headings = TOC_ITEMS.map((i) => document.getElementById(i.id)).filter(
            (h): h is HTMLElement => !!h,
        );
        let frame = 0;

        function update() {
            frame = 0;
            if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
                setActive(TOC_ITEMS.at(-1)!.href);
                return;
            }
            let current = '';
            for (const h of headings) {
                if (
                    h.getBoundingClientRect().top <=
                    (Number.parseFloat(getComputedStyle(h).scrollMarginTop) || 80) + 2
                ) {
                    current = '#' + h.id;
                }
            }
            setActive(current);
        }

        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        const fragment = () => {
            try {
                return decodeURIComponent(location.hash);
            } catch {
                return '';
            }
        };
        const hash = () => {
            const href = fragment();
            if (TOC_ITEMS.some((i) => i.href === href)) setActive(href);
        };

        const observer =
            typeof IntersectionObserver === 'undefined'
                ? null
                : new IntersectionObserver(schedule, { rootMargin: '-15% 0px -75% 0px' });
        headings.forEach((h) => observer?.observe(h));
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        window.addEventListener('hashchange', hash);
        if (TOC_ITEMS.some((i) => i.href === fragment())) hash();
        else schedule();

        return () => {
            observer?.disconnect();
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            window.removeEventListener('hashchange', hash);
        };
    }, []);

    useEffect(() => {
        const sidebar = nav.current;
        const link = sidebar?.querySelector<HTMLAnchorElement>('a[aria-current="location"]');
        if (!sidebar || !link || sidebar.contains(document.activeElement)) return;
        const entry = link.getBoundingClientRect();
        const bounds = sidebar.getBoundingClientRect();
        if (entry.top < bounds.top + 40 || entry.bottom > bounds.bottom - 40) {
            sidebar.scrollTop += entry.top - bounds.top - bounds.height / 3;
        }
    }, [active]);

    return (
        <div
            ref={boundary}
            role={mobile && open ? 'dialog' : undefined}
            aria-modal={mobile && open ? true : undefined}
            aria-label={mobile && open ? '目次' : undefined}
        >
            <button
                className="toggle"
                id="tg"
                type="button"
                ref={button}
                aria-label="目次"
                aria-expanded={open}
                aria-controls="sb"
                onClick={() => (open ? close() : setOpen(true))}
            >
                目次
            </button>
            <nav
                className={open ? 'sidebar open' : 'sidebar'}
                id="sb"
                aria-label="目次"
                ref={nav}
                inert={mobile && !open}
            >
                <h2>Contents</h2>
                {TOC_ITEMS.map((item) => (
                    <a
                        key={item.id}
                        href={item.href}
                        className={active === item.href ? 'active' : undefined}
                        aria-current={active === item.href ? 'location' : undefined}
                        onClick={(event) => {
                            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
                                return;
                            }
                            close(mobile && open);
                        }}
                    >
                        {item.text}
                    </a>
                ))}
            </nav>
            <div className="scrim" onClick={() => close()} />
        </div>
    );
}
