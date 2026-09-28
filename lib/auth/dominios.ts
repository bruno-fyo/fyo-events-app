// Dominios corporativos habilitados para ingresar con Microsoft.
export const DOMINIOS_PERMITIDOS = ["@fyo.com", "@amauta.ag"] as const

export function esEmailPermitido(email: string | null | undefined): boolean {
  const normalizado = email?.trim().toLowerCase() ?? ""
  return DOMINIOS_PERMITIDOS.some((dominio) => normalizado.endsWith(dominio))
}

const PATRON_EMAIL_CORPORATIVO = /^[a-z0-9._%+-]+@(fyo\.com|amauta\.ag)$/

export function esEmailCorporativoValido(email: string): boolean {
  return PATRON_EMAIL_CORPORATIVO.test(email)
}
