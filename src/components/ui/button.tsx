import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 font-body",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg",
        christmas: "christmas-button font-display font-bold active:scale-[0.98]",
        challengeHigher: "bg-[hsl(var(--challenge-higher))] border border-success/40 text-[hsl(var(--challenge-choice-foreground))] hover:brightness-110 active:scale-[0.98]",
        challengeLower: "bg-[hsl(var(--challenge-lower))] border border-destructive/40 text-[hsl(var(--challenge-choice-foreground))] hover:brightness-110 active:scale-[0.98]",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-primary/50 bg-transparent text-primary hover:bg-primary/10 hover:border-primary",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-muted hover:text-foreground",
        google: "border border-[hsl(var(--google-button-border))] bg-[hsl(var(--google-button-background))] text-[hsl(var(--google-button-foreground))] hover:brightness-125",
        link: "text-primary underline-offset-4 hover:underline",
        mystical: "bg-gradient-to-r from-accent to-secondary text-foreground border border-primary/30 hover:border-primary/60 hover:shadow-[0_0_20px_hsl(45_90%_55%_/_0.3)] transition-all duration-300",
        gold: "bg-gradient-to-r from-primary via-yellow-400 to-primary text-primary-foreground font-display tracking-wide hover:shadow-[0_0_30px_hsl(45_90%_55%_/_0.5)] transition-all duration-300",
        halloween: "bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 text-white font-display tracking-wide border border-orange-500/50 shadow-[0_0_18px_rgba(255,107,0,0.35)] hover:shadow-[0_0_32px_rgba(255,107,0,0.6)] transition-all duration-300",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-12 rounded-lg px-8 text-base",
        xl: "h-14 rounded-xl px-10 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
