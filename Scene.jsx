import React from "react";
const parts = [
  ["foot1", 34, 86, 12],
  ["foot2", 54, 86, 10],
  ["sprout", 44, 1, 48],
  ["body", 24, 22, 48],
  ["left", 19, 57, 12],
  ["right", 66, 56, 14],
  ["eye1", 33, 40, 3.7],
  ["eye2", 46, 40, 3.7],
  ["tail", 63, 49, 36],
  ["tie", 21, 49, 52],
];
export default function Scene({ onTap, label }) {
  return (
    <div className="scenery">
      <img className="sky" src="/sky.webp" alt="" />
      <img className="water" src="/water.webp" alt="" />
      <div className="ripples">
        {Array.from({ length: 16 }, (_, i) => (
          <b
            key={i}
            style={{
              left: ((i * 37) % 91) + "%",
              top: ((i * 23) % 89) + "%",
              animationDelay: -i / 3 + "s",
            }}
          />
        ))}
      </div>
      <img className="deck" src="/deck.webp" alt="" />
      <div className="shade" />
      <svg className="birds" viewBox="0 0 160 72" aria-hidden="true">
        {[
          [10, 37, 0.7],
          [55, 16, 1],
          [107, 44, 0.5],
        ].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path
              style={{ animationDelay: `-${x / 80}s` }}
              d="M0 2 Q16 0 25 11 Q32 -1 51 0 Q34 4 25 17 Q15 6 0 2"
              fill="#255964"
            />
          </g>
        ))}
      </svg>
      <img className="branch" src="/branch.webp" alt="" />
      <div className="breeze" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <svg
            key={i}
            viewBox="0 0 40 28"
            style={{
              right: `${i * 7}%`,
              animationDelay: `-${i * 1.8}s`,
              width: 18 + i * 3,
            }}
          >
            <path
              fill={i % 2 ? "#a8cf53" : "#ffd05b"}
              stroke="#617734"
              d="M2 23Q8 -6 38 5Q28 32 2 23Z"
            />
            <path
              fill="none"
              stroke="#6f7c30"
              strokeWidth="1.5"
              d="M0 26Q12 15 31 8"
            />
          </svg>
        ))}
      </div>
      <button className="guardian" aria-label={label} onClick={onTap}>
        <span className="glints" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="seed">
          {parts.map(([part, x, y, w]) => (
            <img
              alt=""
              key={part}
              className={part}
              src={`/${part}.webp`}
              style={{ left: x + "%", top: y + "%", width: w + "%" }}
            />
          ))}
        </span>
      </button>
      <svg
        className="wave"
        preserveAspectRatio="none"
        viewBox="0 0 1440 55"
        aria-hidden="true"
      >
        <path
          d="M0 28 Q200 -8 460 22 T930 26 Q1220 -8 1440 20 V56 H0Z"
          fill="var(--cream)"
        />
      </svg>
    </div>
  );
}
