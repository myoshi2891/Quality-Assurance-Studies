'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import './header.css';
import { usePathname } from 'next/navigation';
import { NAV_ITEMS, groupByCategory, matchesQuery, type NavCategory } from '../lib/navigation';
import { acquireBodyScrollLock } from '../lib/bodyScrollLock';
import { claimModal } from '../lib/modalOwner';

interface HeaderProps {
  className?: string;
}

/**
 * ドロワーを開いた時点で自動展開すべきカテゴリ（＝現在表示中のページが属するカテゴリ）を求める。
 *
 * @param pathname - The current route path
 * @returns A set containing the matching category, or an empty set when the path is not registered
 */
function initialOpenCategories(pathname: string): Set<NavCategory> {
  const current = NAV_ITEMS.find((item) => item.href === pathname);
  return current && current.category !== 'home' ? new Set([current.category]) : new Set();
}

/**
 * グローバルヘッダー。ブランド・検索の入口と、説明付きガイドメニューを表示する。
 *
 * ドロワーはガイド数の増加に耐えるよう、先頭にインクリメンタル検索を置き、
 * カテゴリを `<details>` で折りたたむ。既定では現在ページのカテゴリのみ展開し、
 * 検索中は残ったカテゴリをすべて展開する。これによりドロワーの高さは
 * 項目数ではなくカテゴリ数に比例する。
 */
export default function Header({ className }: HeaderProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [openCategories, setOpenCategories] = useState<Set<NavCategory>>(() => new Set());
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  // ドロワーを閉じた後にハンバーガーへフォーカスを戻すか。
  // 画面遷移を伴う閉じ方（リンククリック）では遷移先のフォーカスを奪わないよう false にする。
  const restoreFocusRef = useRef(true);

  const close = useCallback(() => setIsOpen(false), []);

  /**
   * リンク経由でドロワーを閉じる。フォーカスは遷移先に委ねる。
   *
   * 修飾キー付き・主ボタン以外のクリックはブラウザが別タブ／別ウィンドウで開き、
   * Next.js のクライアント遷移が起きない。この場合ドロワーは開いたままが正しいので、
   * 開閉状態もフォーカス復帰フラグも変更しない。
   */
  const closeForNavigation = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented) return;
    if (e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    restoreFocusRef.current = false;
    setIsOpen(false);
  }, []);

  const open = useCallback(() => {
    setQuery('');
    setOpenCategories(initialOpenCategories(pathname));
    setIsOpen(true);
  }, [pathname]);

  const toggleCategory = useCallback((category: NavCategory) => {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  }, []);

  const homeItem = NAV_ITEMS.find((item) => item.category === 'home');

  const groups = useMemo(
    () =>
      groupByCategory(
        NAV_ITEMS.filter((item) => item.category !== 'home' && matchesQuery(item, query)),
      ),
    [query],
  );

  const isFiltering = query.trim().length > 0;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab' || !panelRef.current) return;
      const controls = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button, input, summary, a[href]'))
        .filter(el => !el.closest('details:not([open])') || el.tagName === 'SUMMARY');
      const first = controls[0];
      const last = controls[controls.length - 1];
      // フォーカスがパネル外（ハンバーガーや body 等）にある場合は、方向に応じて端の操作要素へ引き戻す
      if (!panelRef.current.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, close]);

  useEffect(() => {
    if (!isOpen) return;
    const releaseScrollLock = acquireBodyScrollLock();
    // 目次など別のモーダルが開いたら閉じる。フォーカスは新しいモーダルに委ねる。
    const releaseModal = claimModal(() => {
      restoreFocusRef.current = false;
      setIsOpen(false);
    });
    searchRef.current?.focus();
    return () => {
      releaseModal();
      releaseScrollLock();
      // Escape / オーバーレイなど遷移を伴わない閉じ方では、
      // フォーカスを起点のハンバーガーへ戻す（キーボード操作の迷子を防ぐ）。
      if (restoreFocusRef.current) hamburgerRef.current?.focus();
      restoreFocusRef.current = true;
    };
  }, [isOpen]);

  return (
    <nav aria-label="グローバルナビゲーション" className={`nav-header ${className || ''}`}>
      <Link href="/" className="nav-logo hover:opacity-80 transition-opacity">
        <span className="nav-brand-mark" aria-hidden="true">Q<span>.</span></span>QA_STUDIES
      </Link>
      <span className="nav-context">学びを、品質につなげる。</span>
      <button
        ref={hamburgerRef}
        type="button"
        className="nav-hamburger"
        aria-expanded={isOpen}
        aria-controls="global-nav-panel"
        onClick={() => (isOpen ? close() : open())}
      >
        <span>ガイドを探す</span>
        {isOpen ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        )}
      </button>
      {isOpen && (
        <>
          <div
            className="nav-overlay"
            aria-hidden="true"
            onClick={close}
          />
          <div
            ref={panelRef}
            id="global-nav-panel"
            className="nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="ナビゲーションメニュー"
          >
            <div className="nav-drawer-top">
              <div>
                <span className="nav-drawer-eyebrow">QA_STUDIES / LIBRARY</span>
                <p>学びたいことを、見つけよう。</p>
              </div>
              <button type="button" className="nav-close" aria-label="ナビゲーションを閉じる" onClick={close}>
                ×
              </button>
            </div>
            {homeItem && (
              <ul className="nav-drawer-list nav-drawer-pinned">
                <li>
                  <Link
                    href={homeItem.href}
                    onClick={closeForNavigation}
                    aria-current={pathname === homeItem.href ? 'page' : undefined}
                  >
                    {homeItem.label}
                  </Link>
                </li>
              </ul>
            )}

            <div className="nav-drawer-search">
              <input
                ref={searchRef}
                type="search"
                className="nav-drawer-search-input"
                aria-label="ガイドを検索"
                placeholder="ガイドを検索..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="nav-search-feedback">
              <span role="status">
                {groups.reduce((sum, g) => sum + g.items.length, 0)} 件のガイド
                {isFiltering ? 'が見つかりました' : ' / カテゴリから探す'}
              </span>
              {isFiltering && (
                <button type="button" onClick={() => { setQuery(''); searchRef.current?.focus(); }}>
                  検索をクリア
                </button>
              )}
            </div>
            {groups.length === 0 ? (
              <p className="nav-drawer-empty">該当するガイドがありません</p>
            ) : (
              groups.map((g) => (
                <details
                  key={g.category}
                  className="nav-drawer-section"
                  data-category={g.category}
                  open={isFiltering || openCategories.has(g.category)}
                >
                  <summary
                    className="nav-drawer-heading"
                    data-count={g.items.length}
                    onClick={(e) => {
                      // ネイティブのトグルを止め、開閉状態を React state に一本化する。
                      // Enter / Space も click を発火するためキーボード操作は維持される。
                      e.preventDefault();
                      // 検索中は全カテゴリを強制展開しているため、クリックしても表示は変わらない。
                      // ここで state を反転させると検索解除後に意図しない開閉状態が残るので、何もしない。
                      if (isFiltering) return;
                      toggleCategory(g.category);
                    }}
                  >
                    <h2>{g.title}</h2>
                  </summary>
                  <ul className="nav-drawer-list">
                    {g.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-describedby={`nav-desc-${item.href.slice(1)}`}
                          onClick={closeForNavigation}
                          aria-current={pathname === item.href ? 'page' : undefined}
                        >
                          <span>{item.label}</span>
                          <span className="nav-guide-description" id={`nav-desc-${item.href.slice(1)}`} aria-hidden="true">{item.description}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))
            )}
          </div>
        </>
      )}
    </nav>
  );
}
