/** The round sign of a landmark: its emoji, or a star when it has none. */
export function Marker({ emoji }: { emoji?: string }) {
  return (
    <span className="marker" aria-hidden="true">
      {emoji ?? (
        <svg viewBox="0 0 24 24">
          <path d="M12 2.2l2.9 6.4 7 .8-5.2 4.7 1.4 6.9L12 17.5 5.9 21l1.4-6.9L2.1 9.4l7-.8z" />
        </svg>
      )}
    </span>
  )
}
