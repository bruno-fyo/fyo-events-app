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
}

export default nextConfig
