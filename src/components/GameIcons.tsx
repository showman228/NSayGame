export function IconWordle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="116" height="80" rx="10" fill="#0f0f10" />
      <g transform="translate(27, 9)">
        <rect x="0" y="0" width="66" height="66" rx="9" fill="#000000" />
        {/* Row 1: white, white, white */}
        <rect x="4" y="4" width="17" height="17" rx="3" fill="#ffffff" />
        <rect x="24.5" y="4" width="17" height="17" rx="1.5" fill="#ffffff" />
        <rect x="45" y="4" width="17" height="17" rx="3" fill="#ffffff" />
        {/* Row 2: white, yellow, green */}
        <rect x="4" y="24.5" width="17" height="17" rx="1.5" fill="#ffffff" />
        <rect x="24.5" y="24.5" width="17" height="17" rx="1.5" fill="#c9b458" />
        <rect x="45" y="24.5" width="17" height="17" rx="1.5" fill="#6aaa64" />
        {/* Row 3: green, green, green */}
        <rect x="4" y="45" width="17" height="17" rx="3" fill="#6aaa64" />
        <rect x="24.5" y="45" width="17" height="17" rx="1.5" fill="#6aaa64" />
        <rect x="45" y="45" width="17" height="17" rx="3" fill="#6aaa64" />
      </g>
    </svg>
  );
}

export function IconTier({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="116" height="80" rx="10" fill="#0f0f10" />
      {/* Column headers */}
      <rect x="26" y="7" width="42" height="11" rx="2" fill="#2d2d2b" />
      <rect x="38" y="11.5" width="18" height="2" rx="1" fill="#8b95a5" />
      <rect x="70" y="7" width="42" height="11" rx="2" fill="#2d2d2b" />
      <rect x="82" y="11.5" width="18" height="2" rx="1" fill="#8b95a5" />

      {/* Grid rows background */}
      <rect x="26" y="20" width="42" height="13" fill="#18181a" />
      <rect x="70" y="20" width="42" height="13" fill="#18181a" />

      <rect x="26" y="35" width="42" height="13" fill="#18181a" />
      <rect x="70" y="35" width="42" height="13" fill="#18181a" />

      <rect x="26" y="50" width="42" height="13" fill="#18181a" />
      <rect x="70" y="50" width="42" height="13" fill="#18181a" />

      <rect x="26" y="65" width="42" height="13" fill="#18181a" />
      <rect x="70" y="65" width="42" height="13" fill="#18181a" />

      {/* Tier color badges */}
      <rect x="8" y="20" width="16" height="13" rx="1.5" fill="#ff7f7f" />
      <rect x="8" y="35" width="16" height="13" rx="1.5" fill="#ffbf7f" />
      <rect x="8" y="50" width="16" height="13" rx="1.5" fill="#ffdf7f" />
      <rect x="8" y="65" width="16" height="13" rx="1.5" fill="#ffff7f" />

      {/* Items in cells */}
      {/* Row 1 */}
      <rect x="28" y="21.5" width="11" height="10" rx="1" fill="#5e6472" />
      <rect x="41" y="21.5" width="11" height="10" rx="1" fill="#707787" />
      <rect x="72" y="21.5" width="11" height="10" rx="1" fill="#707787" />

      {/* Row 2 */}
      <rect x="28" y="36.5" width="11" height="10" rx="1" fill="#5e6472" />
      <rect x="41" y="36.5" width="11" height="10" rx="1" fill="#707787" />
      <rect x="72" y="36.5" width="11" height="10" rx="1" fill="#707787" />
      <rect x="85" y="36.5" width="11" height="10" rx="1" fill="#5e6472" />

      {/* Row 3 */}
      <rect x="28" y="51.5" width="11" height="10" rx="1" fill="#5e6472" />
      <rect x="72" y="51.5" width="11" height="10" rx="1" fill="#707787" />
      <rect x="85" y="51.5" width="11" height="10" rx="1" fill="#5e6472" />
      <rect x="98" y="51.5" width="11" height="10" rx="1" fill="#ffffff" />

      {/* Row 4 */}
      <rect x="28" y="66.5" width="11" height="10" rx="1" fill="#5e6472" />
      <rect x="41" y="66.5" width="11" height="10" rx="1" fill="#707787" />
    </svg>
  );
}

export function IconBracket({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="116" height="80" rx="10" fill="#0f0f10" />

      {/* Connector lines */}
      <path
        d="M28 14 H34 V28 H28 M34 21 H38 M28 52 H34 V66 H28 M34 59 H38 M56 21 H62 V59 H56 M62 40 H66"
        stroke="#9aa2b1"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Round 1 left (4 slots) */}
      <rect x="10" y="10" width="18" height="8" rx="1.5" fill="#636976" />
      <rect x="10" y="24" width="18" height="8" rx="1.5" fill="#636976" />
      <rect x="10" y="48" width="18" height="8" rx="1.5" fill="#636976" />
      <rect x="10" y="62" width="18" height="8" rx="1.5" fill="#636976" />

      {/* Round 2 (2 slots) */}
      <rect x="38" y="17" width="18" height="8" rx="1.5" fill="#636976" />
      <rect x="38" y="55" width="18" height="8" rx="1.5" fill="#636976" />

      {/* Winner gold slot */}
      <rect x="66" y="36" width="20" height="8" rx="1.5" fill="#f5c518" />

      {/* Right muted slots */}
      <rect x="92" y="21" width="16" height="7" rx="1.5" fill="#3b3e47" />
      <rect x="92" y="34" width="16" height="7" rx="1.5" fill="#3b3e47" />
      <rect x="92" y="49" width="16" height="7" rx="1.5" fill="#3b3e47" />
      <rect x="92" y="62" width="16" height="7" rx="1.5" fill="#3b3e47" />
    </svg>
  );
}
