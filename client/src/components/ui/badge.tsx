import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-[0.13em]',
  {
    variants: {
      variant: {
        default: 'border-ink/20 bg-ink/5 text-ink-soft',
        accent: 'border-accent/30 bg-accent/10 text-accent-deep',
        moss: 'border-moss/20 bg-moss-soft text-moss',
        saffron: 'border-saffron/50 bg-saffron/15 text-ink-soft',
        outline: 'border-ink/25 bg-transparent text-muted',
        confirmed: 'border-moss/20 bg-moss-soft text-moss',
        cancelled: 'border-danger/25 bg-danger/10 text-danger-deep',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
