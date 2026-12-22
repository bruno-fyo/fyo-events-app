/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sin prefijo NEXT_PUBLIC_, Next no manda estas variables al navegador; el
  // login con Microsoft las necesita ahí. La anon key es pública por diseño.
  env: {
    // Acepta la URL con o sin "/rest/v1/" al final; el cliente necesita la base.
    SUPABASE_URL: process.env.SUPABASE_URL?.trim()
      .replace(/\/+$/, "")
      .replace(/\/rest\/v1$/, ""),
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Pedido de SDI: includeSubDomains solo cubre *.eventos.fyo.com; el
          // preload se maneja a nivel fyo.com, no desde esta app.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ]
  },
}

export default nextConfig
