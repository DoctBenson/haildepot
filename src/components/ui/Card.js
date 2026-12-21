/** Shared white surface with a border and soft shadow. */
export default function Card({ as: Tag = 'div', flat = false, className = '', style, children, ...rest }) {
  return (
    <Tag className={`hd-card${flat ? ' hd-card-flat' : ''} ${className}`.trim()} style={style} {...rest}>
      {children}
    </Tag>
  );
}
