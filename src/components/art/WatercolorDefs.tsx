/**
 * Two shared SVG filters that give UI borders a hand-painted wobble.
 * Rendered once at the app root. (Must NOT be display:none, or url(#id)
 * references stop resolving.) All pictures come from painted art, not from here.
 */
export function WatercolorDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="wc-edge" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" />
        </filter>
        <filter id="wc-bleed" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="9" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="7" result="d" />
          <feGaussianBlur in="d" stdDeviation="0.8" />
        </filter>
      </defs>
    </svg>
  );
}
