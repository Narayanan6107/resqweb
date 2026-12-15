import './Cityscape.css';

// Each tower is positioned along the same baseline in the illustration.
const buildings = [
  [0, 62, 65], [58, 84, 47], [102, 56, 51], [148, 100, 54],
  [202, 72, 40], [240, 128, 55], [290, 88, 48], [334, 115, 36],
  [366, 163, 62], [422, 102, 51], [470, 72, 34], [500, 119, 55],
  [550, 96, 49], [595, 146, 52], [641, 79, 47], [684, 115, 46],
];

function Building({ bounds, index }) {
  const [x, height, width] = bounds;
  const columns = Math.floor((width - 10) / 9);
  const rows = Math.floor((height - 15) / 11);

  return (
    <g transform={`translate(${x} ${360 - height})`}>
      <rect width={width} height={height} fill={index % 2 ? '#102750' : '#183766'} />
      <path d={`M0 0h${width}v3H0z`} fill="#729fe0" opacity=".6" />
      <rect x={width - 8} width="8" height={height} fill="#0b1d41" />
      {index % 3 !== 0 && <rect x="6" y="-7" width="17" height="7" fill="#142f59" />}
      {Array.from({ length: rows * columns }, (_, i) => {
        const light = (i * 37 + index * 13 + i * i) % 19;
        return (
          <rect key={i} x={5 + (i % columns) * 9} y={9 + Math.floor(i / columns) * 11}
            width="5" height="6" rx=".6"
            fill={light < 4 ? '#ffd48b' : light < 8 ? '#83cafa' : '#295080'}
            className={light === 2 ? 'window-light' : undefined} />
        );
      })}
    </g>
  );
}

export default function Cityscape() {
  return (
    <div className="cityscape" aria-hidden="true">
      <div className="moon" />
      <svg viewBox="0 0 720 360" preserveAspectRatio="none">
        <path fill="#496aba" d="M0 190L98 128 146 142 182 127 266 173 321 157 380 168 465 127 506 138 580 110 627 129 720 84V360H0Z" />
        <path fill="#345597" d="M0 216L114 174 176 194 251 165 294 180 356 160 474 203 559 169 622 180 720 140V360H0Z" />
        <path fill="#234580" d="M0 245L115 207 219 233 314 194 407 226 505 201 598 217 720 180V360H0Z" />
        <g fill="none" stroke="#102750" strokeWidth="2" strokeLinejoin="round">
          <path d="M142 306L182 82 222 306M152 251L208 207 166 169 194 139 176 113M212 251L156 207 198 169 170 139 188 113" />
          <path d="M148 114H216L182 94ZM136 144H228L182 123ZM125 176H239L182 153Z" />
          <g strokeWidth="1.3">
            <path d="M-40 55Q60 159 148 114M-40 87Q60 185 136 144M-40 121Q60 210 125 176" />
            <path d="M216 114Q462 246 750 24M228 144Q475 267 750 57M239 176Q500 290 750 91" />
          </g>
        </g>
        {buildings.map((bounds, index) => <Building key={bounds[0]} bounds={bounds} index={index} />)}
        <path fill="#091a39" d="M0 300H72V284H115V320H188V292H222V308H275V281H316V315H410V291H447V303H495V275H545V315H607V289H667V312H720V360H0Z" />
        <g fill="#ffce83">
          {Array.from({ length: 44 }, (_, i) => (
            <rect key={i} x={i * 17} y={328 + (i % 3) * 6} width="6" height="3" opacity={i % 4 ? .85 : .25} />
          ))}
        </g>
      </svg>
      {Array.from({ length: 24 }, (_, i) => (
        <span key={i} className="firefly" style={{
          left: `${(i * 37 + 7) % 98}%`,
          top: `${8 + (i * 23) % 83}%`,
          animationDelay: `-${i * 1.7}s`,
          animationDuration: `${6 + i % 6}s`,
        }} />
      ))}
    </div>
  );
}
