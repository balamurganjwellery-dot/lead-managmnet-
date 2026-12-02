import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#264653] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary: "bg-[#264653] text-white hover:bg-[#1e3742] shadow-sm",
        secondary: "bg-[#FB8500] text-white hover:bg-[#e07600] shadow-sm",
        outline:
          "border border-[#264653]/25 bg-white text-[#1D2930] hover:bg-[#FEFAE0]/60",
        ghost: "text-[#264653] hover:bg-[#264653]/10",
        danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
        success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
      },
      size: {
        default: "min-h-[44px] px-4 py-2.5",
        sm: "min-h-[38px] px-3 py-1.5 text-xs rounded-lg",
        lg: "min-h-[50px] px-5 py-3 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
