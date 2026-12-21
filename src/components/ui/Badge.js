/** Small status pill. `tone`: neutral | primary | success | warning | danger | info. */
export default function Badge({ tone = 'neutral', icon: Icon, children }) {
  return (
    <span className={`hd-badge hd-badge-${tone}`}>
      {Icon && <Icon size={13} aria-hidden="true" />}
      {children}
    </span>
  );
}
