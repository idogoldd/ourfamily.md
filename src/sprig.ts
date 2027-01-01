// Shared vector mark for the website, editor and embedded views.
export const sprig = `<svg xmlns="http://www.w3.org/2000/svg" class="sprig" viewBox="0 0 60 66" aria-hidden="true">
  <g
    fill="none"
    stroke="#39614b"
    stroke-width="1.7"
    stroke-linecap="round"
  >
    <path
      d="M7 60Q36 39 44 14M16 52Q23 43 18 28M29 40Q41 35 50 36M34 33Q31 26 31 16M23 47Q35 46 41 50"
    />
  </g>
  <g fill="#356448">
    <path
      d="M42 20Q37 6 54 2Q54 15 42 20M20 39Q8 38 8 18Q21 23 20 39M31 25Q20 18 25 4Q36 11 31 25M36 38Q45 26 59 32Q52 42 36 38M27 47Q38 44 49 56Q34 58 27 47"
    />
  </g>
  <g fill="#b7793e">
    <ellipse
      cx="46"
      cy="24"
      rx="4"
      ry="5"
      transform="rotate(32 46 24)"
    />
    <ellipse cx="26" cy="33" rx="3.6" ry="4.4" />
    <ellipse
      cx="13"
      cy="45"
      rx="4.3"
      ry="5.1"
      transform="rotate(-35 13 45)"
    />
  </g>
</svg>`;
export const sprigUrl = "data:image/svg+xml," + encodeURIComponent(sprig);
