import * as React from 'react';
import { cn } from '@/lib/utils';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-24 w-full resize-y rounded-[4px] border border-line-strong bg-paper-2 px-3.5 py-3 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-muted/85 focus:border-ink focus:ring-2 focus:ring-accent/35 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';
