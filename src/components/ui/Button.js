import Link from 'next/link';
import { Loader2 } from 'lucide-react';

/**
 * Shared button. `variant`: primary | secondary | danger | ghost.
 * `size`: sm | md | lg. Pass `href` to render a link that looks like a button.
 * `loading` shows a spinner and disables the button.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  href,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}) {
  const classes = `hd-btn hd-btn-${size} hd-btn-${variant} ${className}`.trim();
  const content = (
    <>
      {loading ? (
        <Loader2 size={16} className="hd-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon size={16} aria-hidden="true" />
      ) : null}
      {children}
    </>
  );

  if (href && !disabled && !loading) {
    return (
      <Link href={href} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}
