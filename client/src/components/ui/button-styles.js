import { cn } from '../../utils/cn.js';

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold tracking-[-0.01em] transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-out-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 motion-reduce:transform-none motion-reduce:transition-none';

const variants = {
  primary:
    'border border-transparent bg-accent text-accent-contrast shadow-[0_1px_2px_rgb(23_33_43_/_0.12)] hover:bg-accent-hover',
  secondary:
    'border border-line-strong bg-surface text-ink hover:border-ink-subtle hover:bg-surface-subtle',
  ghost: 'border border-transparent bg-transparent text-ink hover:bg-surface-subtle',
  destructive:
    'border border-transparent bg-danger text-white shadow-[0_1px_2px_rgb(23_33_43_/_0.12)] hover:bg-danger-hover',
};

const sizes = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-12 px-5 text-base',
};

export function buttonVariants({ variant = 'primary', size = 'md', className } = {}) {
  return cn(base, variants[variant] ?? variants.primary, sizes[size] ?? sizes.md, className);
}
