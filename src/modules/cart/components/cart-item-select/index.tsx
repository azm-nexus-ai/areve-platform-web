import type { SelectHTMLAttributes } from "react"
import ChevronDown from "@modules/common/icons/chevron-down"

export default function CartItemSelect({
  children,
  ...props
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "size" | "className" | "multiple">) {
  return (
    <div className="relative flex shrink-0 items-center">
      <select
        {...props}
        className="h-11 w-[76px] appearance-none rounded-none border border-areve-walnut bg-transparent pl-3 pr-8 text-base tabular-nums text-areve-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
      >
        {children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2" />
    </div>
  )
}
