/** Grey shimmering placeholder shown while content loads. */
export default function Skeleton({ width = '100%', height = 16, style }) {
  return <span className="hd-skeleton" aria-hidden="true" style={{ width, height, ...style }} />;
}
