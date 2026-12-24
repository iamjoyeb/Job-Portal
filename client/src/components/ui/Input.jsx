import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn.js';

export const Input = forwardRef(function Input(
  {
    id,
    label,
    hint,
    error,
    required = false,
    disabled = false,
    leadingIcon: LeadingIcon,
    className,
    containerClassName,
    'aria-describedby': describedByProp,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [describedByProp, hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('w-full space-y-1.5', containerClassName)}>
      <label htmlFor={inputId} className="block text-sm font-semibold text-ink">
        {label}
        {required ? <span className="ml-1 font-normal text-ink-muted">(required)</span> : null}
      </label>

      <div className="relative">
        {LeadingIcon ? (
          <LeadingIcon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          />
        ) : null}
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'block min-h-11 w-full rounded-control border bg-surface px-3.5 py-2.5 text-base text-ink shadow-[inset_0_1px_2px_rgb(23_33_43_/_0.04)] transition-colors duration-150 placeholder:text-ink-subtle hover:border-ink-subtle focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-subtle disabled:text-ink-muted disabled:opacity-100 sm:text-sm',
            LeadingIcon && 'pl-10',
            error && 'border-danger hover:border-danger',
            !error && 'border-line-strong',
            className,
          )}
          {...props}
        />
      </div>

      {hint ? (
        <p id={hintId} className="text-sm leading-5 text-ink-muted">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          className="flex items-start gap-1.5 text-sm leading-5 font-medium text-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
});
