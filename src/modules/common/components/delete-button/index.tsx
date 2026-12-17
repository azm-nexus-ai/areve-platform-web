import { useText } from "@lib/language"
import { deleteLineItem } from "@lib/data/cart"
import { Spinner, Trash } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { useState, useTransition } from "react"

const DeleteButton = ({
  id,
  children,
  className,
  label,
  disabled = false,
  onDeletingChange,
  "data-testid": dataTestId,
}: {
  id: string
  children?: React.ReactNode
  className?: string
  label?: string
  disabled?: boolean
  onDeletingChange?: (deleting: boolean) => void
  "data-testid"?: string
}) => {
  const t = useText()
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const handleDelete = async (id: string) => {
    if (disabled || isDeleting || pending) return
    onDeletingChange?.(true)
    setIsDeleting(true)
    setError(null)
    try {
      await deleteLineItem(id)
    } catch {
      setError(t("Unable to remove this item. Please try again.", "Der Artikel konnte nicht entfernt werden. Versuche es erneut."))
    } finally {
      setIsDeleting(false)
      onDeletingChange?.(false)
    }
  }

  return (
    <div
      className={clx(
        "flex flex-col items-start text-small-regular",
        className
      )}
    >
      <button
        type="button"
        aria-label={label ?? t("Remove item from cart", "Artikel aus dem Warenkorb entfernen")}
        aria-busy={isDeleting || pending}
        disabled={disabled || isDeleting || pending}
        data-testid={dataTestId}
        className="inline-flex items-center justify-center gap-x-1 text-areve-walnut hover:text-areve-ink cursor-pointer min-w-11 min-h-11 disabled:cursor-wait focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        onClick={() => startTransition(() => handleDelete(id))}
      >
        {isDeleting ? <Spinner className="animate-spin" /> : <Trash />}
        {children && <span>{children}</span>}
      </button>
      {error && <p role="alert" className="text-sm text-semantic-text-error">{error}</p>}
    </div>
  )
}

export default DeleteButton
