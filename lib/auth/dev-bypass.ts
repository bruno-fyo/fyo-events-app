// Bypass del login corporativo SOLO en desarrollo (preview de v0 / `next dev`).
// En cualquier build de producción (deploys de Vercel, incluidos los Preview
// Deployments) NODE_ENV es "production" y el login sigue siendo obligatorio.
// Para probar el login real en desarrollo: AUTH_DEV_BYPASS=false.
export const DEV_AUTH_BYPASS =
  process.env.NODE_ENV !== "production" &&
  process.env.AUTH_DEV_BYPASS !== "false"
