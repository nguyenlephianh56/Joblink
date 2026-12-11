import { useEffect, useRef } from 'react';

export function WorkspaceTabs({ active, label, tabs }) {
  const bar = useRef(null);
  useEffect(() => {
    const nav = bar.current;
    function revealActiveTab() {
      const current = nav.querySelector('[aria-current="page"]');
      if (!current) return;
      const left = current.offsetLeft;
      const right = left + current.offsetWidth;
      if (left < nav.scrollLeft) nav.scrollLeft = left;
      else if (right > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = right - nav.clientWidth;
    }

    revealActiveTab();
    const observer = new ResizeObserver(revealActiveTab);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [active, label]);

  return (
    <nav ref={bar} aria-label={label} className="relative flex overflow-x-auto border-b border-brand-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map(([key, title, href]) => (
        <a key={key} href={href} aria-current={active === key ? 'page' : undefined}
          className="inline-flex min-h-13 shrink-0 items-center gap-1.5 border-b-2 border-transparent px-2.5 text-sm font-medium whitespace-nowrap text-brand-muted hover:text-brand-link focus-visible:outline-offset-[-3px] aria-[current=page]:border-brand-blue aria-[current=page]:font-semibold aria-[current=page]:text-brand-navy sm:px-5 sm:text-base">
          {title}
        </a>
      ))}
    </nav>
  );
}

export default function ProfileTabs({ active, text }) {
  const copy = text.profilePage;
  const tabs = [
    ['settings', text.personalDetails, '#/profile/settings'],
    ['cv', copy.cv, '#/profile/cv'],
    ['documents', copy.documents, '#/profile/documents'],
    ['favorites', text.favoritesPage.tab, '#/favorites'],
    ['applications', copy.applications, '#/profile/applications'],
  ];

  return <WorkspaceTabs active={active} label={text.profile} tabs={tabs} />;
}
