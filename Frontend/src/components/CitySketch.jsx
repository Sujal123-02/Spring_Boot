import React from 'react';

// The hills, sea link and waterfront share the same ink line as the home ticket.
export function CitySketch() {
  return (
    <svg className="wc-sketch" viewBox="0 0 540 155" fill="none" aria-hidden="true">
      <circle className="wc-sun" cx="361" cy="79" r="55" fill="var(--wc-aqua)" />
      <path fill="var(--wc-cream)" d="M180 127 290 90 324 105 368 91 408 104 444 89 492 130H180Z" />
      <g stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="m10 127 42-11 30-14 21-1 39-35 27 13 6-1 40 31 22 7m-165 1 56-19 38 13m-37 13 63-26m-16 29 77-19 40-20 40 21m-22-9 12-5 20 7 25-11 31 13" />
        <path d="M121 84v-9h6v4l13-12 11 5v-9h5v12M141 65V49l13 4-13 3" />
        <path d="M249 119h271m-260 8h244m-237-8v8m22-8v8m82-8v8m58-8v8m77-8v8M314 119l9-70 9 70m-13-35h9M393 119l8-83 9 83m-12-43h6" />
        <path strokeWidth="1.5" d="m266 119 57-68 50 68m-92 0 42-57 34 57m-60 0 26-46 22 46m-2 0 58-81 58 81m-102 0 44-70 43 70m-69 0 26-59 26 59" />
        <path d="M443 119V83h14v36m6 0V66h12v53m-6-53V54m11 65V96h16v23M22 127h217" />
        <path className="wc-ripple" d="M62 136h75m17 0h35m14 0h114m20 0h80m24 0h45" />
        <path className="wc-ripple wc-ripple-near" d="M262 145h36m17 0h57m15 0h13m-308-1h21" />
        <path className="wc-birds" d="M217 44q10-2 18 7 5-12 18-14m10-18q7 0 12 5 5-9 13-9m-25 45q6 0 10 4 3-7 11-8" />
      </g>
    </svg>
  );
}
