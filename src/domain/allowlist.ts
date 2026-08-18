import { getDomain } from 'tldts';

const MAX_DOMAINS = 200;

/**
 * Origins declared in `optional_host_permissions` (wxt.config.ts).
 * Chrome matches permission strings literally, so callers must request exactly
 * these — a single wildcard scheme origin would be rejected as not present
 * in the manifest.
 */
export const allowlistOrigins = ['http://*/*', 'https://*/*'] as const;
const MAX_DOMAIN_LENGTH = 253;
const hostnamePattern = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
// Loopback hosts are allowlistable as exact matches: `localhost` and the IPv4
// loopback block (practically `127.0.0.1`), so local web apps such as a dev
// server on http://127.0.0.1:3080 can auto-enable page capture like public sites.
const loopbackHostPattern = /^(?:localhost|127(?:\.\d{1,3}){3})$/;

/**
 * Normalize an arbitrary hostname (or raw input) to an allowlist host: a public
 * hostname collapses to its registrable domain (`www.reddit.com` → `reddit.com`,
 * matched together with all subdomains), while a loopback host is kept verbatim
 * (`localhost`, `127.0.0.1`, matched exactly). Returns `null` when the input is
 * not a usable allowlist host.
 */
export function toAllowlistHost(hostname: string): string | null {
  if (typeof hostname !== 'string') return null;
  const trimmed = hostname.trim().toLowerCase();
  if (!trimmed) return null;
  // Accept full URLs handed in by mistake by extracting the host first.
  const host = trimmed.includes('://') ? safeHostname(trimmed) : trimmed;
  if (!host) return null;
  if (loopbackHostPattern.test(host)) return host;
  // Other single-label hosts are rejected by hostnamePattern; getDomain would
  // also return null for them, but the regex keeps non-loopback IP literals out.
  if (!hostnamePattern.test(host)) return null;
  const domain = getDomain(host, { validHosts: [] });
  return domain || null;
}

function safeHostname(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/**
 * Convert allowlist hosts into Chrome match patterns: registrable domains cover
 * http(s) and all subdomains (`['reddit.com']` → `['*://*.reddit.com/*']`),
 * while loopback hosts match exactly (`['localhost']` → `['*://localhost/*']`).
 */
export function toMatchPatterns(domains: string[]): string[] {
  return domains
    .map(domain => toAllowlistHost(domain))
    .filter((domain): domain is string => Boolean(domain))
    .map(domain => loopbackHostPattern.test(domain) ? `*://${domain}/*` : `*://*.${domain}/*`);
}

/**
 * True when `hostname` belongs to any allowlisted host: the registrable domain
 * or one of its subdomains for public entries, or the exact loopback host for
 * loopback entries.
 */
export function isAllowlisted(hostname: string, domains: string[]): boolean {
  const target = toAllowlistHost(hostname);
  if (!target) return false;
  return domains.some(domain => {
    const normalized = toAllowlistHost(domain);
    return normalized !== null && normalized === target;
  });
}

/**
 * Validate and dedupe a candidate host list coming from untrusted input.
 * Returns a normalized list of allowlist hosts (lowercase, unique).
 */
export function normalizeAllowlistDomains(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const domain = toAllowlistHost(raw);
    if (!domain) continue;
    if (domain.length > MAX_DOMAIN_LENGTH) continue;
    seen.add(domain);
    if (seen.size > MAX_DOMAINS) break;
  }
  return [...seen];
}
