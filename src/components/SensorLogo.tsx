interface SensorLogoProps {
  size?: number;
  className?: string;
}

export function SensorLogo({size = 28, className = ''}: SensorLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <polygon
        points="20,2.5 32.4,7.6 37.5,20 32.4,32.4 20,37.5 7.6,32.4 2.5,20 7.6,7.6"
        stroke="#00E676"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="#06281A"
        fillOpacity="0.45"
      />
      <polygon
        points="20,9 27.8,12.2 31,20 27.8,27.8 20,31 12.2,27.8 9,20 12.2,12.2"
        stroke="#00E676"
        strokeOpacity="0.55"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <line x1="20" y1="20" x2="32.4" y2="7.6" stroke="#00E676" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="20" cy="20" r="3" fill="#00E676" />
    </svg>
  );
}
