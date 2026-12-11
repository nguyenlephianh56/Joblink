import { useCallback, useState } from 'react';
import AccountMenu from '../features/auth/AccountMenu.jsx';
import HomeIcon from '../features/jobs/HomeIcon.jsx';
import { adminPages } from './navigation.js';

const signInStyle = 'min-h-11 items-center rounded-xl bg-brand-blue px-4 font-semibold text-brand-navy hover:bg-brand-blue-hover';
const navLinkStyle = 'group relative flex min-h-11 items-center rounded-lg font-medium text-brand-muted transition-colors hover:text-brand-link focus-visible:text-brand-link aria-[current=page]:text-brand-ink lg:rounded-none lg:after:absolute lg:after:inset-x-3 lg:after:bottom-0 lg:after:h-0.5 lg:after:scale-x-0 lg:after:rounded-full lg:after:bg-brand-blue lg:after:content-[""] lg:hover:after:scale-x-100 lg:focus-visible:after:scale-x-100 lg:aria-[current=page]:after:scale-x-100 motion-safe:lg:after:transition-transform';
const adminNavPages = new Set(['jobs', 'admin', 'messages']);

function SiteNavigation({ pages, page, text, open, onNavigate }) {
  return (
    <nav
      id="site-navigation"
      aria-label={text.navigation}
      className={`${open ? 'flex' : 'hidden'} order-last w-full flex-wrap items-stretch gap-1 pb-3 lg:order-none lg:flex lg:w-auto lg:self-stretch lg:pb-0`}
    >
      {pages.map((target) => (
        <a
          key={target}
          href={`#/${target}`}
          aria-current={page === target ? 'page' : undefined}
          onClick={onNavigate}
          className={target === 'login'
            ? `${signInStyle} inline-flex lg:hidden`
            : navLinkStyle}
        >
          {target === 'login' ? text[target] : (
            <span className="rounded-lg px-3 py-2 transition-colors group-hover:bg-brand-tint/75 group-focus-visible:bg-brand-tint/75 group-aria-[current=page]:bg-brand-tint/55 motion-safe:transition-[background-color,transform] motion-safe:group-hover:-translate-y-0.5">
              {target === 'admin' ? text.adminDashboard.nav : text[target]}
            </span>
          )}
        </a>
      ))}
    </nav>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');

  function toggle() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    try {
      localStorage.setItem('joblink.theme', next);
    } catch {
      // Đổi màu vẫn có hiệu lực cho đến khi tải lại trang.
    }
  }

  return (
    <button type="button" aria-label="Chế độ tối" aria-pressed={dark} title={dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'} onClick={toggle}
      className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-brand-line bg-brand-surface px-2.5 font-semibold text-brand-link transition-colors hover:bg-brand-tint sm:px-3">
      <HomeIcon name={dark ? 'sun' : 'moon'} size={18} />
      <span aria-hidden="true" className="hidden sm:inline">{dark ? 'Sáng' : 'Tối'}</span>
    </button>
  );
}

export default function AppHeader({ page, pages, user, avatar, text, onSignedOut }) {
  const [panel, setPanel] = useState(null);
  const navPages = user?.role === 'admin' ? pages.filter((target) => adminNavPages.has(target)) : pages;
  const navPage = adminPages.includes(page) ? 'admin' : page;
  const closePanels = () => setPanel(null);
  const setAccountOpen = useCallback((open) => {
    setPanel((current) => open ? 'account' : (current === 'account' ? null : current));
  }, []);

  return (
    <header className="sticky top-0 z-10 border-b border-brand-line bg-brand-surface/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-19 max-w-[1288px] flex-wrap items-center gap-x-2.5 px-4 text-sm sm:gap-x-4 sm:px-6 lg:gap-x-8">
        <a href="#/jobs" className="flex min-h-11 items-center font-serif text-[1.7rem] font-bold tracking-tight sm:text-3xl" onClick={closePanels}>
          JobLink<span className="text-brand-blue" aria-hidden="true">.</span>
        </a>
        <SiteNavigation page={navPage} pages={navPages} text={text} open={panel === 'navigation'} onNavigate={closePanels} />
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:gap-4">
          <ThemeToggle />
          {user && <AccountMenu key={user.id} user={user} pages={pages} page={page} avatar={avatar} text={text} open={panel === 'account'} setOpen={setAccountOpen} onSignedOut={onSignedOut} />}
          {!user && pages.includes('login') && (
            <a href="#/login" aria-current={page === 'login' ? 'page' : undefined} className={`${signInStyle} hidden lg:inline-flex`}>{text.login}</a>
          )}
          <button
            type="button"
            aria-label={text.menu}
            aria-controls="site-navigation"
            aria-expanded={panel === 'navigation'}
            className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-lg px-1.5 font-semibold transition-colors hover:bg-brand-tint sm:px-2 lg:hidden"
            onClick={() => setPanel((current) => current === 'navigation' ? null : 'navigation')}
          >
            <span aria-hidden="true" className="sm:hidden"><HomeIcon name="menu" size={20} /></span>
            <span aria-hidden="true" className="hidden sm:block">{text.menu}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
