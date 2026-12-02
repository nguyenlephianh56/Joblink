import { useState } from 'react';
import { languageNames } from './i18n/messages.js';

const signInStyle = 'min-h-11 items-center rounded-xl bg-brand-blue px-4 font-semibold text-brand-navy hover:bg-brand-blue-hover';

function SiteNavigation({ pages, page, text, open, onNavigate }) {
  return (
    <nav
      id="site-navigation"
      aria-label={text.navigation}
      className={`${open ? 'flex' : 'hidden'} order-last w-full flex-wrap items-stretch gap-1 pb-3 lg:order-none lg:flex lg:w-auto lg:gap-5 lg:self-stretch lg:pb-0`}
    >
      {pages.map((target) => (
        <a
          key={target}
          href={`#/${target}`}
          aria-current={page === target ? 'page' : undefined}
          onClick={onNavigate}
          className={target === 'login'
            ? `${signInStyle} inline-flex lg:hidden`
            : 'flex min-h-11 items-center rounded-lg px-3 font-medium text-brand-muted hover:text-brand-navy aria-[current=page]:bg-brand-tint aria-[current=page]:text-brand-navy lg:rounded-none lg:border-b-2 lg:border-transparent lg:px-0 lg:aria-[current=page]:border-brand-blue lg:aria-[current=page]:bg-transparent'}
        >
          {text[target]}
        </a>
      ))}
    </nav>
  );
}

function AccountStatus({ canSignIn, user, page, text }) {
  if (user) {
    return (
      <div className="hidden max-w-40 min-w-0 leading-tight sm:block">
        <p className="truncate font-semibold" title={user.username}>{user.username}</p>
        <p className="mt-1 text-xs text-brand-muted">{text[user.role]}</p>
      </div>
    );
  }
  if (!canSignIn) return null;

  return (
    <a href="#/login" aria-current={page === 'login' ? 'page' : undefined} className={`${signInStyle} hidden lg:inline-flex`}>
      {text.login}
    </a>
  );
}

export default function AppHeader({ page, pages, user, language, changeLanguage, text }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-10 border-b border-brand-line bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-19 max-w-[1288px] flex-wrap items-center gap-x-4 px-4 text-sm sm:px-6 lg:gap-x-10">
        <a href="#/jobs" className="flex min-h-11 items-center font-serif text-3xl font-bold tracking-tight" onClick={() => setOpen(false)}>
          JobLink<span className="text-brand-blue" aria-hidden="true">.</span>
        </a>
        <SiteNavigation page={page} pages={pages} text={text} open={open} onNavigate={() => setOpen(false)} />
        <div className="ml-auto flex items-center gap-2 lg:gap-4">
          <select
            aria-label={text.language}
            className="min-h-11 cursor-pointer rounded-lg border border-brand-line bg-white px-2 font-medium lg:border-transparent"
            value={language}
            onChange={(event) => changeLanguage(event.target.value)}
          >
            {Object.entries(languageNames).map(([code, label]) => (
              <option key={code} value={code} lang={code}>{code.toUpperCase()} · {label}</option>
            ))}
          </select>
          <AccountStatus canSignIn={pages.includes('login')} user={user} page={page} text={text} />
          <button
            type="button"
            aria-controls="site-navigation"
            aria-expanded={open}
            className="min-h-11 cursor-pointer rounded-lg px-2 font-semibold hover:bg-brand-tint lg:hidden"
            onClick={() => setOpen((current) => !current)}
          >
            {text.menu}
          </button>
        </div>
      </div>
    </header>
  );
}
