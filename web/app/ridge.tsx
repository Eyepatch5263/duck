/* Deterministic relief drawing. Each silhouette has a separate contour and treeline. */
function draw() {
  let n = 217;
  function random() {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  }
  function pine(x: number, y: number, h: number) {
    let d = "M" + x + " " + (y - h);
    for (let s of [1, -1]) {
      for (let i = 1; i <= 7; i++) {
        const v = s === 1 ? i : 8 - i;
        const dx = h * (0.023 * v + 0.02 * random()) * s;
        const b = y - h + v * h * 0.13;
        d +=
          s === 1
            ? "L" + (x + dx) + " " + b + "l" + -dx * 0.55 + " " + -0.025 * h
            : "L" +
              (x + dx * 0.45) +
              " " +
              (b - 0.025 * h) +
              "L" +
              (x + dx) +
              " " +
              b;
      }
      if (s === 1)
        d +=
          "L" +
          (x + 1) +
          " " +
          (y - h * 0.12) +
          "V" +
          (y + 3) +
          "h-2V" +
          (y - h * 0.12);
    }
    return d + "Z";
  }
  return [
    [68, 21, 75, 59, 115, 148, 125, 172, 157, 105, 118, 78, 110, 44, 69],
    [82, 92, 131, 108, 144, 195, 168, 188, 142, 165, 131, 153, 105, 122, 78],
    [123, 114, 156, 178, 166, 198, 220, 186, 202, 173, 181, 119, 151, 108, 110],
    [155, 183, 161, 200, 222, 207, 231, 216, 238, 197, 162, 165, 180, 134, 119],
    [182, 199, 222, 206, 246, 263, 255, 268, 242, 248, 213, 189, 201, 183, 146],
    [246, 229, 250, 267, 280, 298, 310, 310, 296, 277, 252, 227, 205, 215, 180],
  ].map((pts, k) => {
    function height(x: number) {
      let j = Math.min(13, Math.floor(x / 100));
      return (
        pts[j] +
        (x / 100 - j) * (pts[j + 1] - pts[j]) +
        3 * Math.sin(x * 0.09 + k) +
        2 * Math.sin(x * 0.21) +
        5 * Math.sin(x * 0.037 + k)
      );
    }
    let d = "M0 320";
    for (let i = 0; i <= 1400; i += 2)
      d += "L" + i + " " + (height(i) + random() * 4);
    d += "V320Z";
    if (k >= 2)
      for (let x = 0; x < 1400; x += 2 + random() * k)
        d += pine(
          x,
          height(x) + 4,
          (k - 1) ** 2 * (0.5 + random() ** 3 * 2.3) + 6,
        );
    if (k === 5)
      for (const x of [8, 32, 83, 108, 207, 1188, 1250, 1325, 1385])
        d += pine(x, height(x) + 5, 60 + random() * 109);
    return d.replace(/\.\d+/g, (m) => m.slice(0, 2));
  });
}
const layers = draw();
export default function Ridge() {
  return (
    <svg
      aria-hidden="true"
      className="ridge"
      viewBox="0 0 1400 320"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="haze" x2="0" y2="1">
          <stop stopColor="#fffaf0" stopOpacity="0" />
          <stop offset=".72" stopColor="#ffdbb6" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".55"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#haze)" d="M0 0H1400V320H0Z" />
      <circle cx="272" cy="84" r="64" fill="#ff632b" />
      <g stroke="#473e36" strokeWidth="1.7" fill="none" className="birds">
        {[
          [335, 32],
          [365, 45],
          [392, 25],
          [410, 59],
          [960, 88],
          [979, 76],
        ].map(([x, y]) => (
          <path
            key={x}
            transform={"translate(" + x + " " + y + ")"}
            d="M-8 -3Q-2 -3 0 1Q2 -3 8 -4"
          />
        ))}
      </g>
      {layers.map((d, i) => (
        <g
          key={i}
          fill={
            ["#f4b583", "#e99061", "#d56238", "#a94225", "#66291e", "#291e1a"][
              i
            ]
          }
        >
          <path d={d} />
          {i === 4 && (
            <g
              transform="translate(1120 69)"
              stroke="#49251b"
              strokeWidth="4"
              fill="#49251b"
            >
              <path
                d="M-25 124L-16 30H16L28 130M-19 75H21M-16 31L21 75L-25 124M16 31L-19 75L27 126"
                fill="none"
              />
              <path d="M-27 29H27M-18 28V7H18V28ZM-25 6L0 -5L25 6ZM-12 -1V-29" />
              <path
                strokeWidth="1.5"
                fill="none"
                d="M-27 30V20H27V30M-4 0L-12 -21L-19 3"
              />
              <path
                stroke="#ffd58d"
                strokeWidth="8"
                strokeDasharray="6 3"
                d="M-15 15H16"
              />
            </g>
          )}
        </g>
      ))}
      <rect
        width="100%"
        height="100%"
        filter="url(#grain)"
        opacity=".155"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
}
