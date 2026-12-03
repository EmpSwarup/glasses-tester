function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercelHost) {
    const normalized = vercelHost.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    return `https://${normalized}`;
  }

  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = "Glasses Tester";
export const SITE_TITLE = "Glasses Tester: 3D eyewear virtual try-on";
export const SITE_DESCRIPTION =
  "Preview and try on 5 sculpted 3D eyewear silhouettes, 8 frame finishes, and 6 optical lens tints locally in your browser with real-time face tracking.";
export const GTM_ID = "GTM-PWZCF9VM";
