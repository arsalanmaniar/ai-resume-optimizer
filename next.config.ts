import type { NextConfig } from "next";

// Pragmatic Content-Security-Policy. 'unsafe-inline' is required because Next's
// hydration bootstrap and Recharts/Framer inline styles are not nonce-tagged.
// connect-src allows Supabase + OpenRouter; form-action allows Stripe Checkout.
//
// 'unsafe-eval' is added in DEVELOPMENT ONLY: Next/Turbopack HMR and React's dev
// tooling use eval(). React never uses eval() in production, so prod stays strict.
const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co https://openrouter.ai https://api.stripe.com",
  "frame-src https://js.stripe.com https://hooks.stripe.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // pdf-parse / pdfjs-dist resolve their PDF worker at runtime; keep them
  // external so Next doesn't bundle (and break) the worker resolution.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
