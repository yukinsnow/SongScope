const shapes = {
  open: 'M3 16V5a1 1 0 0 1 1-1h6l2 3h7a1 1 0 0 1 1 1v1 M3 19h16l3-9H6l-3 9Z',
  home: 'M3 11 12 3l9 8 M5 10v10h5v-6h4v6h5V10',
  info: 'M3 5h18v14H3z M8 5v14 M12 10h5 M12 14h3',
  arrange: 'M3 5h10v3H3z M9 11h12v3H9z M3 17h7v3H3z',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M9 9a3 3 0 1 1 5 2.3c-1.5 1.1-2 1.3-2 2.7 M12 17h.01',
  piano: 'M2 5h20v14H2z M7 5v8 M9 5v8 M15 5v8 M17 5v8 M8 13v6 M16 13v6',
  mixer: 'M5 3v4m0 4v10 M12 3v10m0 4v4 M19 3v5m0 4v9 M3 7h4v4H3z M10 13h4v4h-4z M17 8h4v4h-4z',
  lock: 'M6 10h12v10H6z M8 10V7a4 4 0 0 1 8 0v3 M12 14v2',
};

/** Decorative only; button text stays available to assistive technology. */
export default function Icon({ name }: { name: keyof typeof shapes }) {
  return <svg className="uiIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={shapes[name]}/>
  </svg>;
}
