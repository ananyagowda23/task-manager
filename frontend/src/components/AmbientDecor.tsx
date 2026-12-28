/**
 * Subtle ambient floating stars and blossoms along outer corners.
 * Paused cleanly when tab is hidden or prefers-reduced-motion is enabled.
 */
export function AmbientDecor() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      <svg
        width={18}
        height={18}
        viewBox="0 0 24 24"
        className="ambient-drift-a absolute top-[14%] left-[44%] opacity-45"
      >
        <path
          d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"
          fill="#F5D867"
        />
      </svg>
      <svg
        width={16}
        height={16}
        viewBox="0 0 24 24"
        className="ambient-drift-b absolute bottom-[18%] left-[19%] opacity-40"
      >
        <circle cx={12} cy={7} r={3.5} fill="#F5B8DA" />
        <circle cx={17} cy={11} r={3.5} fill="#F5B8DA" />
        <circle cx={15} cy={17} r={3.5} fill="#F5B8DA" />
        <circle cx={9} cy={17} r={3.5} fill="#F5B8DA" />
        <circle cx={7} cy={11} r={3.5} fill="#F5B8DA" />
        <circle cx={12} cy={12} r={2.8} fill="#F5D867" />
      </svg>
      <svg
        width={15}
        height={15}
        viewBox="0 0 24 24"
        className="ambient-drift-c absolute top-[62%] right-[3%] opacity-45"
      >
        <path
          d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"
          fill="#B6CBEA"
        />
      </svg>
    </div>
  );
}
