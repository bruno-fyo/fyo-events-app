import { cookies } from "next/headers"
import { marcaDeEmail, veAmbasMarcas, type Marca } from "@/lib/auth/dominios"

export const MARCA_VISTA_COOKIE = "marca_vista"

// Marca con la que se muestra el sitio. Solo las cuentas de EMAILS_AMBAS_MARCAS
// pueden elegirla; el resto siempre ve la marca de su dominio.
export async function getMarcaVista(email: string | null | undefined): Promise<Marca> {
  const propia = marcaDeEmail(email)
  if (!veAmbasMarcas(email)) return propia
  const elegida = (await cookies()).get(MARCA_VISTA_COOKIE)?.value
  return elegida === "amauta" || elegida === "fyo" ? elegida : propia
}
