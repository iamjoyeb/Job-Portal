import { cn } from '../../utils/cn.js';

export function EmptyState({
  icon: Icon,
  eyebrow,
  title,
  description,
  action,
  titleAs: TitleTag = 'h2',
  className,
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-2xl rounded-card border border-line bg-surface px-6 py-10 text-center shadow-card sm:px-10 sm:py-12',
        className,
      )}
    >
      {Icon ? (
        <div
          aria-hidden="true"
          className="mx-auto mb-5 flex size-12 items-center justify-center rounded-card border border-line bg-surface-subtle text-accent"
        >
          <Icon className="size-5" />
        </div>
      ) : null}

      {eyebrow ? (
        <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
          {eyebrow}
        </p>
      ) : null}

      <TitleTag className="text-balance text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-3xl">
        {title}
      </TitleTag>

      {description ? (
        <p className="mx-auto mt-3 max-w-xl text-pretty text-base leading-7 text-ink-muted">
          {description}
        </p>
      ) : null}

      {action ? (
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">{action}</div>
      ) : null}
    </div>
  );
}
