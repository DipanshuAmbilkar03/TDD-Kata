import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-11 w-full rounded-[4px] border border-line-strong bg-paper-2 px-3.5 text-sm text-ink shadow-[inset_0_1px_0_rgba(21,19,15,0.04)] outline-none transition-colors placeholder:text-muted/85 focus:border-ink focus:ring-2 focus:ring-accent/35 disabled:cursor-not-allowed disabled:opacity-50',
        type === 'datetime-local' && 'font-mono text-[0.78rem]',
        type === 'date' && 'font-mono text-[0.78rem]',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
