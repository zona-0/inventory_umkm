const P = {
  dashboard: <><path d="M3 3h7.5v7.5H3z"/><path d="M13.5 3H21v4.5h-7.5z"/><path d="M13.5 10.5H21V21h-7.5z"/><path d="M3 13.5h7.5V21H3z"/></>,
  box: <><path d="M20.5 7.3 12 2.8 3.5 7.3v9.4l8.5 4.5 8.5-4.5z"/><path d="M3.5 7.3 12 11.8l8.5-4.5"/><path d="M12 11.8v9.4"/><path d="m7.8 5 8.4 4.5"/></>,
  swap: <><path d="M7 7h13l-3.5-3.5M20 7l-3.5 3.5"/><path d="M17 17H4l3.5 3.5M4 17l3.5-3.5"/></>,
  stockin: <><path d="M12 3v12"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M4.5 19.5h15"/></>,
  stockout: <><path d="M12 21V9"/><path d="m7.5 13 4.5-4.5 4.5 4.5"/><path d="M4.5 4.5h15"/></>,
  truck: <><path d="M2.5 6.5h10V16h-10z"/><path d="M12.5 9.5h4l3 3V16h-7z"/><path d="M6 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/><path d="M16.5 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/><path d="M8 16h6.5"/></>,
  users: <><path d="M15.5 19.5c0-2.8-2-4.8-4.8-4.8h-1.4c-2.8 0-4.8 2-4.8 4.8"/><circle cx="10" cy="8.2" r="3.2"/><path d="M19.5 19.5c0-2.2-1.4-3.9-3.5-4.5"/><path d="M14.2 5.3a3 3 0 0 1 0 5.8"/></>,
  user: <><circle cx="12" cy="8" r="3.5"/><path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5"/></>,
  shield: <path d="M12 3l7 3v5c0 4.8-3 8.5-7 10-4-1.5-7-5.2-7-10V6l7-3Z"/>,
  logout: <><path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/></>,
  collapse: <><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4.5v15"/><path d="m15.5 9-3 3 3 3"/></>,
  expand: <><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4.5v15"/><path d="m13.5 9 3 3-3 3"/></>,
  chevdown: <path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  filter: <><path d="M3.5 6h17"/><path d="M6.5 12h11"/><path d="M9.5 18h5"/></>,
  download: <><path d="M12 3.5v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/></>,
  bell: <><path d="M12 4.2a4 4 0 0 0-4 4v2.2c0 .8-.3 1.6-.8 2.2L6 14h12l-1.2-1.4c-.5-.6-.8-1.4-.8-2.2V8.2a4 4 0 0 0-4-4Z"/><path d="M9.5 17a2.7 2.7 0 0 0 5 0"/><path d="M10 4.2V3"/></>,
  search: <><circle cx="11" cy="11" r="6.5"/><path d="m16.2 16.2 3.8 3.8"/></>,
  eye: <><path d="M2.5 12s3.6-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.6 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></>,
  eyeoff: <><path d="M3 3l18 18"/><path d="M10.7 5.7A11 11 0 0 1 12 5.5c5.9 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3.8 4.3"/><path d="M6.6 6.7C3.5 8.6 2 12 2 12s3.6 6.5 10 6.5c1.8 0 3.4-.5 4.8-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>,
  pencil: <><path d="M4 20h4l9.8-9.8a1.8 1.8 0 0 0 0-2.5L16.3 6.2a1.8 1.8 0 0 0-2.5 0L4 16v4Z"/><path d="m12.8 7.2 4 4"/></>,
  trash: <><path d="M4.5 7h15"/><path d="M9 7V4.5h6V7"/><path d="M7 7l1 12.5h8L17 7"/><path d="M10 10.5v5.5M14 10.5v5.5"/></>,
  archive: <><path d="M3.5 5.5h17v3h-17z"/><path d="M5.5 8.5V19h13V8.5"/><path d="M10 12h4"/></>,
  layers: <><path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3Z"/><path d="m3.5 12 8.5 4.5 8.5-4.5"/><path d="m3.5 16.5 8.5 4.5 8.5-4.5"/></>,
  cash: <><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.7"/><path d="M6.5 9h.01M17.5 15h.01"/></>,
  warn: <><path d="M10.4 4.3 2.7 18a1.8 1.8 0 0 0 1.6 2.7h15.4a1.8 1.8 0 0 0 1.6-2.7l-7.7-13.7a1.8 1.8 0 0 0-3.2 0Z"/><path d="M12 9v4.2"/><circle cx="12" cy="16.2" r=".8" fill="currentColor" stroke="none"/></>,
  xcircle: <><circle cx="12" cy="12" r="8.8"/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"/></>,
  check: <><circle cx="12" cy="12" r="8.8"/><path d="m8.2 12.2 2.6 2.6 5-5.6"/></>,
  trend: <><path d="M3.5 17.5 9 12l3.5 3.5L20 8"/><path d="M14 8h6v6"/></>,
  arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
};
export default function Icon({ name, size = 20, className }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>;
}
export function Logo({ size = 30 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 3l11 6.2L16 15.4 5 9.2z" fill="#fff" />
      <path d="M5 9.2l11 6.2v13.2L5 22.4z" fill="#4a90e2" />
      <path d="M27 9.2l-11 6.2v13.2l11-6.2z" fill="#f4a340" />
    </svg>
  );
}
