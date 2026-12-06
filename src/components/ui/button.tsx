"use client";

import { CircleNotch } from "@phosphor-icons/react/ssr";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import {
  type ButtonHTMLAttributes,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-01 to C-04)
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-button font-semibold disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-active",
        ghost:
          "border border-text bg-transparent text-text hover:bg-surface-muted active:bg-border",
        "ghost-destructive":
          "border border-danger bg-transparent text-danger hover:bg-danger-tint active:bg-danger-tint",
        destructive:
          "bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover",
        "ghost-on-navy":
          "bg-transparent text-text-on-navy hover:bg-nav-hover active:bg-nav-hover",
      },
      size: {
        sm: "h-(--control-h-sm) px-4",
        md: "h-(--control-h) px-4",
        lg: "h-(--control-h-lg) px-4 text-[15px]",
        icon: "size-(--control-h) p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
    loadingLabel?: string;
    ref?: Ref<HTMLButtonElement>;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  loadingLabel,
  children,
  disabled,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  const inner = useRef<HTMLButtonElement | null>(null);
  const [lockedWidth, setLockedWidth] = useState<number | undefined>();

  useLayoutEffect(() => {
    if (loading && inner.current && lockedWidth === undefined) {
      setLockedWidth(inner.current.offsetWidth);
    }
    if (!loading && lockedWidth !== undefined) setLockedWidth(undefined);
  }, [loading, lockedWidth]);

  const setRef = (node: HTMLButtonElement | null) => {
    inner.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const classes = cn(buttonVariants({ variant, size }), className);

  if (asChild) {
    return (
      <Slot className={classes} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <button
      ref={setRef}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      style={lockedWidth ? { minWidth: lockedWidth } : undefined}
      {...props}
    >
      {loading ? (
        <>
          <CircleNotch size={20} aria-hidden className="ui-spinner" />
          {loadingLabel ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
