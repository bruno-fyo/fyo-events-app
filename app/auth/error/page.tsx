import Image from "next/image"
import Link from "next/link"
import { AlertCircle } from "lucide-react"

export default function AuthErrorPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-fyo-darkbg px-4 py-10">
      <div className="w-full max-w-[420px] rounded-3xl bg-white p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.15)] sm:p-12">
        <Image
          src="/fyo-logo-color.png"
          alt="Logo fyo"
          width={120}
          height={64}
          priority
          className="mx-auto mb-6 h-auto w-24 sm:w-[120px]"
        />
        <div className="mb-4 flex items-center justify-center gap-2 text-fyo-error">
          <AlertCircle className="size-5" aria-hidden="true" />
          <h1 className="font-sans text-base font-semibold">
            No pudimos completar el ingreso
          </h1>
        </div>
        <p className="mb-6 font-sans text-[14px] font-normal text-fyo-muted">
          Hubo un problema al validar tu sesión. Probá de nuevo o contactá a
          sistemas si el problema persiste.
        </p>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-fyo font-sans text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-fyo-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fyo"
        >
          Volver a intentar
        </Link>
      </div>
    </main>
  )
}
