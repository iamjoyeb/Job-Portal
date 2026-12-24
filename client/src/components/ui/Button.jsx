import { LoaderCircle } from 'lucide-react';
import { buttonVariants } from './button-styles.js';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  loading = false,
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <LoaderCircle
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
        />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
