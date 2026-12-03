import { useEffect, useRef } from 'react';
import { PortraitFrame } from '../../shared/PortraitEditor.jsx';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { companyInitials } from '../jobs/JobMedia.jsx';
import { AuthNotice } from './AuthControls.jsx';
import { useAuthRequest } from './useAuthRequest.js';

const accountLinks = [['favorites', 'heart'], ['messages', 'chat'], ['profile', 'people']];
const itemStyle = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold';

function AccountIdentity({ name, role, className }) {
  return (
    <span className={`min-w-0 text-left leading-tight ${className}`}>
      <span className="block truncate font-semibold" title={name}>{name}</span>
      <span className="mt-0.5 block truncate text-xs text-brand-muted">{role}</span>
    </span>
  );
}

export default function AccountMenu({ user, pages, page, avatar, text, open, setOpen, onSignedOut }) {
  const menu = useRef(null);
  const trigger = useRef(null);
  const request = useAuthRequest();
  const fullName = user.full_name?.trim();
  const displayName = fullName || text.accountLinks;
  const role = text[user.role];
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!menu.current?.contains(event.target)) setOpen(false);
    }
    function onHashChange() { setOpen(false); }
    document.addEventListener('pointerdown', outside);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [open, setOpen]);

  function handleEscape(event) {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    close();
    trigger.current?.focus();
  }

  function signedOut() {
    close();
    onSignedOut();
  }

  return (
    <div ref={menu} className="relative min-w-0 shrink-0" onKeyDown={handleEscape}
      onBlur={(event) => { if (open && !event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <button type="button" ref={trigger} aria-label={fullName ? `${text.accountLinks} · ${fullName}` : text.accountLinks} aria-expanded={open} aria-controls="account-dropdown"
        onClick={() => setOpen(!open)}
        className="group flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-2xl border border-brand-line bg-white px-1.5 py-1.5 text-brand-navy shadow-[0_3px_12px_rgba(11,37,64,0.09)] transition-[background-color,border-color,box-shadow] duration-200 hover:border-brand-blue/70 hover:bg-brand-tint/45 hover:shadow-[0_6px_18px_rgba(11,37,64,0.13)] aria-expanded:border-brand-blue aria-expanded:bg-brand-tint/45 min-[448px]:gap-2.5 min-[448px]:px-2.5 sm:pr-3">
        {avatar ? <PortraitFrame photo={avatar} className="size-8 sm:size-9" /> : (
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-tint font-serif text-xs font-bold text-brand-link sm:size-9">{companyInitials(displayName)}</span>
        )}
        <AccountIdentity name={displayName} role={role} className="hidden w-20 min-[448px]:block sm:w-28 xl:w-32" />
        <span className="hidden text-brand-link motion-safe:transition-transform group-aria-expanded:rotate-180 min-[360px]:block"><HomeIcon name="chevron" size={14} /></span>
      </button>
      <div id="account-dropdown" hidden={!open} className="absolute top-full -right-3 z-20 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-brand-line bg-white p-1.5 shadow-[0_14px_32px_rgba(11,37,64,0.17)] sm:right-0">
        <AccountIdentity name={displayName} role={role} className="block border-b border-brand-line px-3 py-2 min-[448px]:hidden" />
        <ul className="grid gap-0.5">
          {accountLinks.filter(([target]) => pages.includes(target)).map(([target, icon]) => (
            <li key={target}>
              <a href={`#/${target}`} aria-current={page === target ? 'page' : undefined} onClick={close}
                className={`${itemStyle} text-brand-muted transition-colors hover:bg-brand-tint hover:text-brand-link aria-[current=page]:bg-brand-tint/60 aria-[current=page]:text-brand-link`}>
                <HomeIcon name={icon} size={18} />{text[target]}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-1.5 border-t border-brand-line pt-1.5">
          <button type="button" disabled={request.pending} onClick={() => request.submit('logout', {}, signedOut, signedOut)}
            className={`${itemStyle} cursor-pointer text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-wait disabled:opacity-65`}>
            <HomeIcon name="logout" size={18} />{request.pending ? text.accountWorking : text.logout}
          </button>
          {request.error && <AuthNotice error={request.error} text={text} />}
        </div>
      </div>
    </div>
  );
}
