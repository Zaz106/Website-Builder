/** A page made of blocks. Uses the current text colour, so it follows the editor theme. */
export function BrandIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="2" y="2" width="20" height="9" rx="2.5" />
      <rect x="2" y="13" width="9" height="9" rx="2.5" />
      <rect x="13" y="13" width="9" height="9" rx="2.5" opacity="0.45" />
    </svg>
  );
}
