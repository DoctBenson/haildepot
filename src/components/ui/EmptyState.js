/** Friendly placeholder for lists with nothing in them yet. */
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="hd-empty">
      {Icon && (
        <span className="hd-empty-icon" aria-hidden="true">
          <Icon size={24} />
        </span>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="hd-empty-action">{action}</div>}
    </div>
  );
}
