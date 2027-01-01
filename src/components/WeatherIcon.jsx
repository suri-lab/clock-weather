const Sun = () => (
  <g stroke="#E08A00" strokeWidth="4" strokeLinecap="round">
    <circle cx="32" cy="32" r="12" fill="#FFB81C" stroke="none" />
    <path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M13.6 50.4l5-5M45.4 18.6l5-5" />
  </g>
);
const Moon = () => <path d="M40 8a25 25 0 1 0 16 36A21 21 0 0 1 40 8z" fill="#5B6FB5" />;
const Cloud = ({ y = 0 }) => (
  <path
    transform={`translate(0 ${y})`}
    d="M18 48a12 12 0 0 1-1-24 16 16 0 0 1 30-2 13 13 0 0 1 1 26z"
    fill="#8A99AB"
  />
);
const Small = ({ children }) => <g transform="translate(26 0) scale(.58)">{children}</g>;
const Lines = ({ d, width = 4 }) => (
  <path d={d} stroke="#0B5CAD" strokeWidth={width} strokeLinecap="round" fill="none" />
);
const Flakes = ({ points }) =>
  points.map(([x, y]) => (
    <path
      key={x}
      transform={`translate(${x} ${y})`}
      d="M0-5v10M-4.3-2.5l8.6 5M-4.3 2.5l8.6-5"
      stroke="#2F7FC4"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  ));

const ICONS = {
  sun: <Sun />,
  moon: <Moon />,
  'partly-sunny': (
    <>
      <Small><Sun /></Small>
      <Cloud y={8} />
    </>
  ),
  'partly-night': (
    <>
      <Small><Moon /></Small>
      <Cloud y={8} />
    </>
  ),
  cloud: <Cloud />,
  fog: (
    <>
      <Cloud y={-10} />
      <path d="M10 46h44M16 55h32" stroke="#5F6F82" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  drizzle: (
    <>
      <Cloud y={-8} />
      <Lines d="M22 48v3M32 54v3M42 48v3" />
    </>
  ),
  rain: (
    <>
      <Cloud y={-8} />
      <Lines d="M22 46l-3 11M33 46l-3 11M44 46l-3 11" />
    </>
  ),
  shower: (
    <>
      <Cloud y={-8} />
      <Lines d="M18 45l-5 14M28 45l-5 14M38 45l-5 14M48 45l-5 14" width={5} />
    </>
  ),
  'freezing-rain': (
    <>
      <Cloud y={-8} />
      <Lines d="M21 46l-3 11M46 46l-3 11" />
      <Flakes points={[[32, 52]]} />
    </>
  ),
  snow: (
    <>
      <Cloud y={-8} />
      <Flakes points={[[19, 49], [32, 55], [45, 49]]} />
    </>
  ),
  thunder: (
    <>
      <Cloud y={-8} />
      <path d="M35 36L23 51h8l-3 11 14-16h-8l4-10z" fill="#E08A00" />
    </>
  ),
  unknown: (
    <>
      <circle cx="32" cy="32" r="25" fill="none" stroke="#56616F" strokeWidth="4" />
      <path
        d="M24 26a8 8 0 1 1 11 7q-3 1.5-3 5M32 46v.1"
        fill="none"
        stroke="#56616F"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
};

/** 상태 이름을 옆에 글자로 표시하므로 화면 낭독기에서는 숨긴다. */
export default function WeatherIcon({ name }) {
  return (
    <svg className="weather-icon" data-icon={name} viewBox="0 0 64 64" aria-hidden="true">
      {ICONS[name] ?? ICONS.unknown}
    </svg>
  );
}
