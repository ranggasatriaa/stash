import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { cn } from "@/lib/utils"

// shadcn/ui Button mapped onto the Stash master CSS (ranggasatria-ui/style.css (../ui)).
const buttonVariants = cva("", {
  variants: {
    variant: {
      default: "nb-btn nb-btn--primary",
      destructive: "nb-btn nb-btn--danger",
      outline: "nb-btn nb-btn--secondary",
      secondary: "nb-btn nb-btn--secondary",
      selected: "nb-btn nb-btn--selected",
      ghost: "nb-btn nb-btn--ghost",
      link: "nb-link inline-flex items-center gap-1 bg-transparent p-0",
    },
    size: {
      default: "",
      sm: "nb-btn--sm",
      lg: "nb-btn--lg",
      icon: "nb-btn--icon",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
})

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
