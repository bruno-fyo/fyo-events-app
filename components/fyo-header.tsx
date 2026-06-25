export function FyoHeader() {
  return (
    <header className="bg-fyo text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold leading-none tracking-tight lowercase">
            fyo
          </span>
          <span className="h-6 w-px bg-white/30" aria-hidden="true" />
          <span className="text-sm font-medium text-white/85">
            Panel interno
          </span>
        </div>
        <p className="text-sm font-light text-white/85 sm:text-base">
          Eventos de terceros 2025·2026
        </p>
      </div>
    </header>
  )
}
