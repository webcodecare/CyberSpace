/** Table-row thumbnail; shows an image glyph placeholder when there is no image. */
export default function DashThumb({ src, alt }: { src?: string | null; alt: string }) {
  if (src) return <img src={src} alt={alt} className="dash-thumb" />;
  return (
    <div className="dash-thumb-placeholder">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
    </div>
  );
}
