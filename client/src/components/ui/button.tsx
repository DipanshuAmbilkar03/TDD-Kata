import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-sans font-semibold tracking-[0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary:
          'border border-ink bg-ink text-paper shadow-[3px_3px_0_0_var(--color-coral)] hover:-translate-y-0.5 hover:shadow-[4px_5px_0_0_var(--color-coral)] active:translate-y-0 active:shadow-none',
        accent:
          'border border-coral-deep bg-coral text-white hover:-translate-y-0.5 hover:bg-coral-deep hover:shadow-[3px_3px_0_0_var(--color-ink)] active:translate-y-0',
        outline:
          'border border-ink/25 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-paper',
        ghost: 'text-ink hover:bg-ink/5',
        danger: 'border border-coral-deep bg-coral-deep text-white hover:bg-ink',
        link: 'h-auto p-0 text-ink underline decoration-coral decoration-2 underline-offset-4 hover:text-coral-deep',
      },
      size: {
        sm: 'h-8 px-3 text-[0.7rem] uppercase tracking-[0.14em]',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-sm',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Component = asChild ? Slot : 'button';
    return (
      <Component
        ref={ref}
        type={asChild ? undefined : (type ?? 'button')}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
