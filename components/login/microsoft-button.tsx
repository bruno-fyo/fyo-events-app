"use client"

import { Loader2 } from "lucide-react"

function MicrosoftIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 21 21"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  )
}

export function MicrosoftButton({
  onClick,
  loading = false,
}: {
  onClick: () => void
  loading?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading}
      className={[
        "flex h-12 w-full items-center justify-center gap-3 rounded-xl",
        "bg-fyo font-sans text-[15px] font-semibold text-white",
        "transition-colors duration-150 ease-out",
        "hover:bg-fyo-hover",
        "active:bg-fyo-active active:scale-[0.98]",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fyo",
        "disabled:cursor-not-allowed disabled:opacity-60",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
      ].join(" ")}
    >
      {loading ? (
        <>
          <Loader2 className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Redirigiendo...
        </>
      ) : (
        <>
          <MicrosoftIcon />
          Ingresar con cuenta corporativa
        </>
      )}
    </button>
  )
}
