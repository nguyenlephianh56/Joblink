const paths = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  star: <path d="m12 3 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 3Z" />,
  shield: <><path d="m12 22 1-.5c4-2 7-5 7-9.5V5l-8-3-8 3v7c0 4.5 3 7.5 7 9.5l1 .5Z" /><path d="m9 12 2 2 4-4" /></>,
  flag: <path d="M4 22V4c3-2 5-2 8 0s5 2 8 0v11c-3 2-5 2-8 0s-5-2-8 0" />,
  logout: <><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" /><path d="M9 12h12m-4-4 4 4-4 4" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" /></>,
  moon: <path d="M20.9 13.3A9 9 0 1 1 10.7 3.1a7 7 0 0 0 10.2 10.2Z" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  file: <><path d="M6 2h9l5 5v15H6Z" /><path d="M14 2v6h6M9 13h6M9 17h6" /></>,
  upload: <><path d="M12 3v12M7 8l5-5 5 5" /><path d="M5 21h14a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2" /></>,
  chat: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" /><path d="M8 10h.01M12 10h.01M16 10h.01" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12 4 4L19 6" />,
  send: <><path d="m22 2-7 20-4-9-9-4L22 2Z" /><path d="m22 2-11 11" /></>,
  trend: <path d="m3 17 6-6 4 4 7-8m-5 0h5v5" />,
  code: <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" />,
  chart: <path d="M3 3v18h18M8 16v-4m5 4V9m5 7V5" />,
  design: <><path d="M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 1.5-3.3 1.8 1.8 0 0 1 1.4-2.9H19c1.2 0 2-1 2-2.2A9 9 0 0 0 12 3Z" /><path d="M7.5 12h.1m1.6-4h.1m4.7-1h.1m3 3h.1" /></>,
  megaphone: <><path d="m3 10 6-1 10-5v16l-10-5-6-1v-4Zm6 5 2 5H7l-2-6m4-5v6" /><path d="M22 9v6" /></>,
  people: <><circle cx="9" cy="7" r="3" /><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2" /></>,
};

export default function HomeIcon({ name, size = 20, filled = false }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      {paths[name]}
    </svg>
  );
}
