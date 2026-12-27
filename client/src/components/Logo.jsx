// Two text carets side by side: two people typing in the same file.
function Logo({ size = 20, isAnimated = false }) {
  return (
    <svg
      className={`logo ${isAnimated ? 'is-animated' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path className="logo__caret-one" d="M5 3h6M8 3v14M5 17h6" />
      <path className="logo__caret-two" d="M13 7h6M16 7v14M13 21h6" />
    </svg>
  );
}

export default Logo;
