import type { ComponentProps } from 'react';
import { useId } from 'react';

type Props = {
  size?: number;
  title?: string;
} & Omit<ComponentProps<'svg'>, 'width' | 'height'>;

export default function Logo({ size = 32, title = 'ТМ-сервис', ...props }: Props) {
  const rid = useId().replace(/:/g, '');
  const idBg = `tm_bg_${rid}`;
  const idRibbon = `tm_ribbon_${rid}`;
  const idShadow = `tm_shadow_${rid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={title}
      {...props}
    >
      <defs>
        <linearGradient id={idBg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff2d2d" />
          <stop offset="1" stopColor="#b20000" />
        </linearGradient>
        <linearGradient id={idRibbon} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffdd57" />
          <stop offset="1" stopColor="#f5b700" />
        </linearGradient>
        <filter id={idShadow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="rgba(0,0,0,0.35)" />
        </filter>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="14" fill={`url(#${idBg})`} />

      {/* tools (stylized) */}
      <g filter={`url(#${idShadow})`} stroke="#e5e7eb" strokeWidth="4" strokeLinecap="round">
        <path d="M16 18 L34 36" />
        <path d="M48 18 L30 36" />
      </g>
      <g filter={`url(#${idShadow})`} stroke="#d1d5db" strokeWidth="4" strokeLinecap="round">
        <path d="M32 14 L32 40" />
      </g>

      {/* ribbon */}
      <g filter={`url(#${idShadow})`}>
        <path
          d="M14 30 C20 26, 26 26, 32 30 C38 26, 44 26, 50 30 L50 40 C44 44, 38 44, 32 40 C26 44, 20 44, 14 40 Z"
          fill={`url(#${idRibbon})`}
          stroke="#d39a00"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}

