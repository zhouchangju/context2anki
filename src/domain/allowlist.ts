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

/**
 * Normalize an arbitrary hostname (or raw input) to its registrable domain.
 * `www.reddit.com` / `old.reddit.com` → `reddit.com`; `example.co.uk` → `example.co.uk`.
 * Returns `null` when the input is not a usable public hostname.
 */
export function toRegistrableDomain(hostname: string): string | null {
  if (typeof hostname !== 'string') return null;
  const trimmed = hostname.trim().toLowerCase();
  if (!trimmed) return null;
  // Accept full URLs handed in by mistake by extracting the host first.
  const host = trimmed.includes('://') ? safeHostname(trimmed) : trimmed;
  if (!host) return null;
  if (!hostnamePattern.test(host)) return null;
  // localhost / single-label hosts are rejected by hostnamePattern; getDomain
  // would also return null for them, but the regex keeps IP literals out too.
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
 * Convert registrable domains into Chrome match patterns covering http(s)
 * and all subdomains, e.g. `['reddit.com']` → `['*://*.reddit.com/*']`.
 */
export function toMatchPatterns(domains: string[]): string[] {
  return domains
    .map(domain => toRegistrableDomain(domain))
    .filter((domain): domain is string => Boolean(domain))
    .map(domain => `*://*.${domain}/*`);
}

/**
 * True when `hostname` belongs to any of the allowlisted registrable domains
 * (or one of their subdomains).
 */
export function isAllowlisted(hostname: string, domains: string[]): boolean {
  const target = toRegistrableDomain(hostname);
  if (!target) return false;
  return domains.some(domain => {
    const normalized = toRegistrableDomain(domain);
    return normalized !== null && normalized === target;
  });
}

/**
 * Validate and dedupe a candidate domain list coming from untrusted input.
 * Returns a normalized list of registrable domains (lowercase, unique).
 */
export function normalizeAllowlistDomains(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const domain = toRegistrableDomain(raw);
    if (!domain) continue;
    if (domain.length > MAX_DOMAIN_LENGTH) continue;
    seen.add(domain);
    if (seen.size > MAX_DOMAINS) break;
  }
  return [...seen];
}
