interface LogoHidroCampoProps {
  tamanho?: number;
}

export function LogoHidroCampo({ tamanho = 36 }: LogoHidroCampoProps) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="hc-logo-grad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        fill="url(#hc-logo-grad)"
        fillOpacity="0.14"
        stroke="url(#hc-logo-grad)"
        strokeWidth="1.5"
      />
      {/* Gota d'água */}
      <path
        d="M20 7.5C20 7.5 11.5 17.1 11.5 23.2C11.5 27.9 15.3 31.7 20 31.7C24.7 31.7 28.5 27.9 28.5 23.2C28.5 17.1 20 7.5 20 7.5Z"
        stroke="url(#hc-logo-grad)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Linha de onda / pulso */}
      <path
        d="M14.2 23.6H16.8L18.4 20.6L21.1 26.2L22.8 23.6H25.8"
        stroke="#2DD4BF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
