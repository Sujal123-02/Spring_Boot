import React from 'react';

// The two edges share a waterline, leaving the middle open for the physics scene.
export function WeekendHorizon() {
  return (
    <svg className="we-horizon" viewBox="0 0 1600 230" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <g id="we-palm" fill="currentColor">
          <path d="M0 1Q14-60-10-112L-7-115Q18-77 10 1Z"/>
          <path d="M-8-111Q-40-147-66-104L-51-112L-54-105L-38-114L-42-108Q-22-116-8-111M-8-111Q-47-119-44-69L-36-86L-35-81L-28-97L-28-90Z"/>
          <path d="M-9-112Q21-154 55-112L39-119L45-111L27-119L31-113Q12-120-9-112M-9-112Q37-120 36-74L26-90L25-83L16-99L17-93ZM-9-111Q-30-139-5-155L-8-140L-2-146Z"/>
        </g>
        <g id="we-birds" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M0 8Q11 5 17 15Q20 3 34 0M44 21Q51 19 56 25Q59 17 66 17"/>
        </g>
        <g id="we-pylon">
          <path d="M-57 0L0-84L57 0M-46 0L0-74L46 0M-35 0L0-64L35 0M-24 0L0-54L24 0M-13 0L0-44L13 0" fill="none" stroke="#327d80" strokeWidth="1.4"/>
          <path d="M-11 16L-2-94H2L11 16H5L0-57L-5 16Z" fill="#155963"/>
        </g>
      </defs>
      <g className="we-shore">
        <circle cx="231" cy="117" r="56" fill="#ffaf61"/>
        <path fill="#ffc988" d="M0 75L81 94L135 91L220 130L300 113L349 125L408 123L537 168H0ZM936 168L1088 119L1138 124L1252 82L1340 105L1438 42L1600 68V169Z"/>
        <path fill="#a3cbc0" d="M0 99L50 98L123 134L228 144L291 138L318 120L360 122L389 136L432 132L576 171H0ZM890 165L1072 152L1137 130L1184 135L1263 97L1309 113L1367 103L1477 82L1600 37V172Z"/>
        <path fill="#55a9a9" d="M0 166V90H30V62H59V119H71V103H81V82H99V124H119V112H138V93H157V141H175V124H189V151H262V143H288V117H298V108H307V139H322V125H350V134H362V147H403V141H417V155H505V166ZM1064 171L1132 156L1222 129L1258 134L1290 118L1342 125L1400 86L1431 83L1459 62L1500 65L1600 44V176Z"/>
        <use href="#we-birds" x="358" y="80" color="#236268"/>
        <use href="#we-birds" x="1113" y="97" color="#236268"/>
        <path fill="#267d80" d="M1165 174L1274 151L1350 135L1391 109L1465 103L1510 65L1514 43L1587 37L1600 22V176Z"/>
        <path fill="#134d54" d="M1511 47V32H1518V25H1527V31H1536V10H1544V16H1552V10H1560V31H1578V22H1585V29H1598V47Z"/>
        <path d="M1545 13V-1L1565 3L1545 7" fill="#dc6d37" stroke="#c75f2d"/>
        <path fill="#91ded5" d="M0 163H1600V230H0Z"/>
        <path fill="#38acb5" d="M0 174Q170 169 362 184T672 187Q920 174 1255 184T1600 169V230H0Z"/>
        <path fill="#107e8c" d="M0 192Q226 220 488 203T979 211T1600 186V230H0Z"/>
        <path className="we-ripples" stroke="#fff5df" strokeWidth="3" strokeLinecap="round" d="M165 168h130m-86 6h63m-89 6h52m14 6h35m-79 7h31m94-22h50m26 9h74m-117 22h21m-252-13h34m948-19h99m31 7h62m-137 12h50m95 11h76m58-22h76m-84 32h35M513 215h98m382-23h78"/>
      </g>
      <g>
        <use href="#we-pylon" x="116" y="153"/>
        <use href="#we-pylon" x="230" y="153"/>
        <path d="M0 153H308L402 162M56 153V173M171 153V171M287 153V170M338 157V167" stroke="#154f58" strokeWidth="5" fill="none"/>
        <path fill="#083e47" d="M0 143L37 160L53 157L81 178L124 180L151 195L241 219L359 230H0ZM1250 230L1387 209L1440 185L1509 164L1567 114L1600 116V230Z"/>
        <use href="#we-palm" transform="translate(33 175) rotate(10) scale(.96)" color="#083e47"/>
        <use href="#we-palm" transform="translate(82 192) rotate(28) scale(.53)" color="#083e47"/>
        <g className="we-sail">
          <path d="M406 194H465L455 202H415Z" fill="#133e49"/>
          <path d="M439 144V190H410Z" fill="#fff9e6"/>
          <path d="M443 157L460 190H443Z" fill="#ffac61"/>
        </g>
      </g>
    </svg>
  );
}
