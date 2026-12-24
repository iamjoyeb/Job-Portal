import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const variantStyles = {
  info: {
    icon: Info,
    container: 'border-line-strong bg-surface text-ink',
    iconWrap: 'bg-accent-soft text-accent',
  },
  success: {
    icon: CheckCircle2,
    container: 'border-success/30 bg-surface text-ink',
    iconWrap: 'bg-success-soft text-success',
  },
  error: {
    icon: AlertCircle,
    container: 'border-danger/35 bg-surface text-ink',
    iconWrap: 'bg-danger-soft text-danger',
  },
};

function ToastItem({ toast, onDismiss, reduceMotion }) {
  const { id, title, description, variant = 'info', duration } = toast;
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(duration);
  const styles = variantStyles[variant] ?? variantStyles.info;
  const Icon = styles.icon;

  useEffect(() => {
    if (duration === null || duration === undefined || paused) return undefined;

    const startedAt = Date.now();
    const timer = window.setTimeout(
      () => {
        onDismiss(id);
      },
      Math.max(0, remainingRef.current ?? 0),
    );

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAt;
      remainingRef.current = Math.max(0, (remainingRef.current ?? 0) - elapsed);
    };
  }, [duration, id, onDismiss, paused]);

  return (
    <motion.li
      layout={!reduceMotion}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        reduceMotion
          ? { opacity: 0, transition: { duration: 0.01 } }
          : { opacity: 0, y: 8, transition: { duration: 0.15, ease: 'easeIn' } }
      }
      transition={reduceMotion ? { duration: 0.01 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-card border p-4 shadow-toast',
        styles.container,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-control',
          styles.iconWrap,
        )}
      >
        <Icon className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-5 text-ink">{title}</p>
        {description ? (
          <p className="mt-1 text-sm leading-5 text-ink-muted">{description}</p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
        className="-mr-1 -mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </motion.li>
  );
}

export function ToastRegion({ toasts, onDismiss }) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-3 px-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:top-auto sm:items-end sm:px-0"
    >
      <ul className="flex w-full flex-col items-center gap-3 sm:items-end">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <ToastItem
              key={toast.id}
              toast={toast}
              onDismiss={onDismiss}
              reduceMotion={Boolean(reduceMotion)}
            />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
