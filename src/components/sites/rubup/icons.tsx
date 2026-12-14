import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

const base = (size: number, sw: number): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: sw,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
});

export const ChevronDown = ({ size = 16, ...p }: P) => (
  <svg className="ico" {...base(size, 2)} {...p}><path d="M6 9.5l6 6 6-6" /></svg>
);
export const ChevronRight = ({ size = 18, ...p }: P) => (
  <svg className="ico" {...base(size, 1.85)} {...p}><path d="M9.5 6l6 6-6 6" /></svg>
);
export const ChevronLeft = ({ size = 20, ...p }: P) => (
  <svg className="ico" {...base(size, 1.85)} {...p}><path d="M14.5 6l-6 6 6 6" /></svg>
);
export const Support = ({ size = 18, ...p }: P) => (
  <svg className="ico" {...base(size, 1.85)} {...p}>
    <path d="M4.5 17v-5a7.5 7.5 0 0 1 15 0v5M19.5 17.5a3 3 0 0 1-3 3h-2.5M4.5 13.5h1.8a1.2 1.2 0 0 1 1.2 1.2v2.6a1.2 1.2 0 0 1-1.2 1.2h-.6a1.2 1.2 0 0 1-1.2-1.2zM19.5 13.5h-1.8a1.2 1.2 0 0 0-1.2 1.2v2.6a1.2 1.2 0 0 0 1.2 1.2h.6a1.2 1.2 0 0 0 1.2-1.2z" />
  </svg>
);
export const Pause = ({ size = 14, ...p }: P) => (
  <svg className="ico" {...base(size, 2.1)} {...p}>
    <g fill="currentColor" stroke="none"><rect x="6.3" y="5" width="4" height="14" rx="1.4" /><rect x="13.7" y="5" width="4" height="14" rx="1.4" /></g>
  </svg>
);
export const Play = ({ size = 14, ...p }: P) => (
  <svg className="ico" {...base(size, 2.1)} {...p}>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />
  </svg>
);
export const Lock = ({ size = 20, ...p }: P) => (
  <svg className="ico" {...base(size, 1.85)} {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="2.6" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.6v2" />
  </svg>
);
export const Check = ({ size = 14, ...p }: P) => (
  <svg className="ico" {...base(size, 2.6)} {...p}><path d="M5 12.5l4.2 4.2L19 7" /></svg>
);
export const Shield = ({ size = 16, ...p }: P) => (
  <svg className="ico" {...base(size, 1.85)} {...p}>
    <path d="M12 3l7.5 3v5.4c0 4.6-3.1 8.2-7.5 9.6-4.4-1.4-7.5-5-7.5-9.6V6z" /><path d="M8.8 12.2l2.2 2.2 4.3-4.3" />
  </svg>
);
export const Telegram = ({ size = 20, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false} {...p}>
    <path fill="currentColor" d="M20.7 3.9 2.9 10.8c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.7 5.3c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.5zM8.3 13.6l9.8-6.2c.5-.3.9-.1.5.2l-8.4 7.6-.3 3.5z" />
  </svg>
);
export const Steam = ({ size = 20, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false} {...p}>
    <path fill="currentColor" d="M12 2a10 10 0 0 0-9.96 9.2l5.36 2.22a2.83 2.83 0 0 1 1.6-.5h.16l2.39-3.46v-.05a3.78 3.78 0 1 1 3.78 3.78h-.09l-3.4 2.43v.13a2.84 2.84 0 0 1-5.62.56L2.4 15.08A10 10 0 1 0 12 2zM8.28 17.17l-1.23-.51a2.13 2.13 0 1 0 1.16-2.9l1.27.53a1.57 1.57 0 1 1-1.2 2.88zm9.25-7.77a2.52 2.52 0 1 0-2.52 2.52 2.52 2.52 0 0 0 2.52-2.52zm-4.4 0a1.89 1.89 0 1 1 1.88 1.89 1.89 1.89 0 0 1-1.88-1.89z" />
  </svg>
);

/** Gold star used next to amounts (RubUP shows prizes in stars) */
export const Star = ({ className = "star", ...p }: SVGProps<SVGSVGElement>) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden focusable={false} {...p}>
    <path fill="currentColor" d="M12 2.6l2.82 5.9 6.48.8-4.77 4.47 1.24 6.43L12 17.07 6.23 20.2l1.24-6.43L2.7 9.3l6.48-.8z" />
  </svg>
);

export const Cookie = ({ size = 40 }: { size?: number }) => (
  <svg className="rbck__cookie" width={size} height={size} viewBox="0 0 40 40" aria-hidden focusable={false}>
    <defs>
      <radialGradient id="rbck-g" cx="38%" cy="32%" r="75%">
        <stop offset="0" stopColor="#f6c27a" />
        <stop offset=".6" stopColor="#d9924a" />
        <stop offset="1" stopColor="#b06a2c" />
      </radialGradient>
    </defs>
    <path fill="url(#rbck-g)" d="M20 3.5a16.5 16.5 0 1 0 16.4 14.6 4.4 4.4 0 0 1-5.2-4.6 4.4 4.4 0 0 1-5.6-5.4A4.4 4.4 0 0 1 20 3.5z" />
    <path fill="#f0b46c" opacity=".7" d="M9.6 9.4a3 3 0 1 0 .1 0z" />
    <g fill="#5a3216">
      <ellipse cx="11.5" cy="18" rx="2.4" ry="2" />
      <ellipse cx="19.5" cy="14.5" rx="1.6" ry="1.4" />
      <ellipse cx="16" cy="25" rx="2.4" ry="2" />
      <ellipse cx="26" cy="24" rx="2" ry="1.6" />
      <ellipse cx="10.5" cy="27.5" rx="1.5" ry="1.3" />
      <ellipse cx="23.5" cy="31" rx="1.6" ry="1.2" />
    </g>
  </svg>
);
