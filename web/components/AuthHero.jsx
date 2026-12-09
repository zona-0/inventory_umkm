import { Logo } from "./Icons.jsx";

const ROWS = [
  { y: 150, boxes: [[40, 130, 90], [140, 100, 70], [250, 150, 110], [410, 90, 60], [510, 140, 100]] },
  { y: 330, boxes: [[30, 110, 80], [150, 150, 100], [310, 100, 70], [420, 130, 90], [560, 80, 60]] },
  { y: 500, boxes: [[50, 140, 90], [200, 90, 60], [300, 150, 100], [460, 110, 80]] },
];
const TONES = ["#8f8678", "#a39a8a", "#7d7568", "#b0a797"];

export default function AuthHero({ title, accent, text, logoSrc, bgSrc }) {
  return (
    <aside className="hero">
      {bgSrc ? (
        <img className="scene" src={bgSrc} alt="" aria-hidden="true" />
      ) : (
        <svg className="scene" viewBox="0 0 640 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="640" height="760" fill="#1b3558" />
          {[24, 330, 616].map((x) => <rect key={x} x={x} y="60" width="8" height="600" fill="#5b7192" />)}
          {ROWS.map((r, i) => (
            <g key={i}>
              <rect x="20" y={r.y} width="604" height="9" fill="#6f86a6" />
              {r.boxes.map(([x, w, h], j) => (
                <g key={j}>
                  <rect x={x} y={r.y - h} width={w} height={h} fill={TONES[(i + j) % 4]} />
                  <rect x={x} y={r.y - h} width={w} height="6" fill="#ffffff" opacity=".12" />
                  <rect x={x + w / 2 - 12} y={r.y - h / 2 - 5} width="24" height="10" fill="#e9e4d8" opacity=".75" />
                </g>
              ))}
            </g>
          ))}
          <rect x="20" y="590" width="604" height="9" fill="#6f86a6" />
        </svg>
      )}
      <div className="hero-text">
        <div className="hero-brand">
          {logoSrc ? (
            <div className="hero-logo-frame">
              <img src={logoSrc} alt="stokUMKM logo" className="hero-logo" />
            </div>
          ) : (
            <Logo size={44} />
          )}
          <span>stok<span className="brand-accent">UMKM</span></span>
        </div>
        <h2>{title} <em>{accent}</em></h2>
        <p>{text}</p>
      </div>
    </aside>
  );
}

