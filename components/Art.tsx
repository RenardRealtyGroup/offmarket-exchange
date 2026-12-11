import { TYPE_COLOR } from "@/lib/config";

// Drawn stand-in shown when a listing has no photos yet.
export function Art({ type, seed = 0, v = 0 }: { type: string; seed?: number; v?: number }) {
  const skies = [["#bfe3f0", "#eaf6fa"], ["#f6c89f", "#fde8d4"], ["#cfd6dd", "#eef1f4"], ["#c9c3ea", "#eeecfa"]];
  const [s1, s2] = skies[(seed + v) % 4];
  const c = TYPE_COLOR[type] || "#888";
  const id = `g${seed}_${v}`;
  const W = (x: number, y: number, w: number, h: number, k?: string) => <rect key={k ?? `${x}-${y}`} x={x} y={y} width={w} height={h} fill="#fff8e6" opacity={0.9} />;
  let b: React.ReactNode;
  const grid = (n: number, m: number, f: (r: number, k: number) => React.ReactNode) => Array.from({ length: n * m }, (_, i) => f(Math.floor(i / m), i % m));
  switch (type) {
    case "Single-family":
      b = (<><rect x="110" y="95" width="180" height="95" fill={c} /><path d="M95 98 200 40 305 98z" fill="#2a2a2a" /><rect x="185" y="140" width="30" height="50" fill="#2a2a2a" />{W(128, 115, 36, 28)}{W(236, 115, 36, 28)}</>);
      break;
    case "Multifamily":
      b = (<><rect x="120" y="40" width="160" height="150" fill={c} />{grid(4, 4, (r, k) => W(134 + k * 36, 52 + r * 34, 22, 22))}</>);
      break;
    case "Retail":
      b = (<><rect x="50" y="100" width="300" height="90" fill={c} /><rect x="50" y="92" width="300" height="14" fill="#2a2a2a" />{grid(1, 6, (_, k) => <rect key={k} x={58 + k * 49} y={118} width={40} height={72} fill="#d9eef5" />)}</>);
      break;
    case "Office":
      b = (<><rect x="150" y="20" width="100" height="170" fill={c} />{grid(8, 1, (r) => <rect key={r} x={158} y={28 + r * 20} width={84} height={12} fill="#cfe8f5" />)}</>);
      break;
    case "Industrial":
      b = (<><path d="M60 190V90l45-25v25l45-25v25l45-25v25l45-25v25l45-25V190z" fill={c} />{grid(1, 4, (_, k) => <rect key={k} x={78 + k * 62} y={140} width={40} height={50} fill="#2b3236" />)}</>);
      break;
    case "Land":
      b = (<><path d="M0 150 Q100 110 200 140 T400 130 V225H0z" fill="#6aa86e" /><path d="M0 175 Q120 150 230 170 T400 165 V225H0z" fill={c} /></>);
      break;
    case "Hospitality":
      b = (<><rect x="40" y="110" width="320" height="80" fill={c} /><rect x="40" y="102" width="320" height="10" fill="#2a2a2a" />{grid(1, 9, (_, k) => W(50 + k * 34, 125, 20, 40, String(k)))}<rect x="300" y="40" width="50" height="34" rx="4" fill="#ff4f00" /><rect x="322" y="74" width="6" height="36" fill="#2a2a2a" /></>);
      break;
    case "Mixed-use":
      b = (<><rect x="110" y="35" width="180" height="155" fill={c} /><rect x="110" y="140" width="180" height="50" fill="#2a2a2a" /><rect x="120" y="148" width="160" height="42" fill="#d9eef5" />{grid(2, 4, (r, k) => W(124 + k * 42, 48 + r * 44, 26, 30))}</>);
      break;
    default:
      b = (<><rect x="90" y="85" width="220" height="105" fill={c} /><rect x="90" y="70" width="220" height="24" fill="#2a2a2a" /><rect x="120" y="74" width="160" height="16" fill="#fff8e6" /><rect x="185" y="140" width="32" height="50" fill="#2a2a2a" />{W(110, 110, 60, 30)}{W(230, 110, 60, 30)}</>);
  }
  return (
    <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Drawing of a ${type} property`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s1} /><stop offset="1" stopColor={s2} /></linearGradient></defs>
      <rect width="400" height="225" fill={`url(#${id})`} />
      {v === 2 && <circle cx="330" cy="50" r="22" fill="#fff3b0" />}
      <rect y="190" width="400" height="35" fill="#8fa68f" />
      {b}
      {v === 1 && (<><circle cx="40" cy="170" r="24" fill="#4f8a5b" /><circle cx="365" cy="168" r="22" fill="#4f8a5b" /></>)}
    </svg>
  );
}
