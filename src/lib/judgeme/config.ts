export type JudgemeConfig =
  | { mode: "mock" }
  | { mode: "unavailable"; reason: string }
  | { mode: "live"; shopDomain: string; privateToken: string };

type Environment = Record<string, string | undefined>;

const SHOP_DOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.myshopify\.com$/i;

/**
 * JUDGEME_MODE=mock uses fixtures. Live needs the shop domain and the private
 * token (server-side only). With no mode set, credentials mean live and no
 * credentials mean mock outside production. Live failures never fall back to mock.
 */
export function resolveJudgemeConfig(env: Environment): JudgemeConfig {
  const requested = env.JUDGEME_MODE?.trim().toLowerCase();
  if (requested === "mock") return { mode: "mock" };
  if (requested && requested !== "live") return { mode: "unavailable", reason: "JUDGEME_MODE must be live or mock." };

  const shopDomain = env.JUDGEME_SHOP_DOMAIN?.trim().toLowerCase() ?? "";
  const privateToken = env.JUDGEME_PRIVATE_TOKEN?.trim() ?? "";
  const hasCredentials = Boolean(shopDomain || privateToken);

  if (!requested && !hasCredentials) {
    return env.NODE_ENV === "production" ? { mode: "unavailable", reason: "Judge.me is not configured." } : { mode: "mock" };
  }
  if (!SHOP_DOMAIN_PATTERN.test(shopDomain) || privateToken.length < 8) {
    return { mode: "unavailable", reason: "Judge.me configuration is incomplete." };
  }
  return { mode: "live", shopDomain, privateToken };
}

export function getJudgemeConfig(): JudgemeConfig {
  return resolveJudgemeConfig(process.env);
}
