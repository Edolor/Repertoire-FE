import { forwardRef } from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";
import { RollText } from "@/components/primitives/RollText";

// One button system: square-ish, 1px border in currentColor, 12px mono caps
// label that rolls on hover, and a fill that rises from the bottom (the
// ::before). Colour and border ease over 150ms, the fill over 300ms.
const button = cva(
  "roll-host relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-[2px] border border-current font-mono text-[12px] font-medium uppercase leading-none tracking-[0.08em] transition-[color,border-color] duration-150 ease-[cubic-bezier(.4,0,.2,1)] active:opacity-80 disabled:pointer-events-none disabled:opacity-50 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:origin-bottom before:scale-y-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(.4,0,.2,1)] hover:before:scale-y-100 focus-visible:before:scale-y-100 motion-reduce:transition-none motion-reduce:before:transition-none",
  {
    variants: {
      variant: {
        // Deep orange fill (white label at 4.98:1); an ink fill wipes up over
        // it on hover. The focus ring goes ink so it reads against the fill.
        primary:
          "border-accent-strong bg-accent-strong text-accent-fg [--focus:var(--text)] before:bg-text hover:border-text hover:text-bg focus-visible:border-text focus-visible:text-bg",
        // Ink outline; an ink fill wipes up and the label inverts.
        secondary:
          "bg-transparent text-text before:bg-text hover:text-bg focus-visible:text-bg",
        outline:
          "bg-transparent text-text before:bg-text hover:text-bg focus-visible:text-bg",
        // For dark bands (the footer): paper outline that fills with paper.
        inverse:
          "bg-transparent text-bg before:bg-bg hover:text-text focus-visible:text-text dark:text-text dark:before:bg-text dark:hover:text-bg dark:focus-visible:text-bg",
        // Text only. After another button it tucks 8px into the row gap, so
        // its label sits 16px from that button's border rather than 24px.
        ghost:
          "border-transparent bg-transparent text-text before:bg-surface",
      },
      size: {
        sm: "h-9 px-3",
        md: "h-11 px-5",
        lg: "h-12 px-6",
      },
    },
    compoundVariants: [
      { variant: "ghost", size: ["sm", "md", "lg"], className: "px-3 [&:not(:first-child)]:-ml-2" },
    ],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

// Plain text labels get the roll; anything richer renders as given.
function label(children: React.ReactNode) {
  return typeof children === "string" || typeof children === "number" ? (
    <RollText>{children}</RollText>
  ) : (
    children
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof button>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, children, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(button({ variant, size }), className)}
      {...props}
    >
      {label(children)}
    </button>
  ),
);
Button.displayName = "Button";

type ButtonLinkProps = React.ComponentProps<typeof Link> &
  VariantProps<typeof button>;

export function ButtonLink({
  className,
  variant,
  size,
  children,
  ...props
}: ButtonLinkProps) {
  // Make the safe path the default: any link opening a new tab gets
  // noopener/noreferrer unless the caller deliberately overrides it. Closes
  // the reverse-tabnabbing / referrer-leak footgun at the component boundary
  // instead of relying on every call site to remember it.
  const rel =
    props.target === "_blank" ? props.rel ?? "noopener noreferrer" : props.rel;
  // A new tab loads the page itself, so prefetching for it is wasted. For a
  // file such as the resume PDF the prefetch is also a 404 in the console.
  const prefetch = props.target === "_blank" ? props.prefetch ?? false : props.prefetch;
  return (
    <Link
      className={cn(button({ variant, size }), className)}
      {...props}
      prefetch={prefetch}
      rel={rel}
    >
      {label(children)}
    </Link>
  );
}
