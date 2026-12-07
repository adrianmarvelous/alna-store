import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
    {
        variants: {
            variant: {
                default: 'bg-brand-50 text-brand-700 ring-brand-200',
                secondary: 'bg-slate-100 text-slate-600 ring-slate-200',
                success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
                warning: 'bg-amber-50 text-amber-700 ring-amber-200',
                danger: 'bg-red-50 text-red-700 ring-red-200',
                info: 'bg-sky-50 text-sky-700 ring-sky-200',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

export function Badge({
    className,
    variant,
    ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
    return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
