import { AlertTriangle } from 'lucide-react';

/**
 * Label + input (or select/textarea) + hint + error, wired together for
 * screen readers. Pass `as="textarea"` or `as="select"` (with option children).
 */
export default function Field({ id, label, hint, error, as: Tag = 'input', children, ...rest }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="hd-field">
      <label htmlFor={id} className="hd-field-label">
        {label}
      </label>
      <Tag
        id={id}
        className="hd-input"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        {...rest}
      >
        {children}
      </Tag>
      {hint && !error && (
        <p id={hintId} className="hd-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="hd-field-error">
          <AlertTriangle size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
