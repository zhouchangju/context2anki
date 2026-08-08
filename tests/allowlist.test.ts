import { describe, expect, it } from 'vitest';
import {
  isAllowlisted,
  normalizeAllowlistDomains,
  toMatchPatterns,
  toRegistrableDomain
} from '../src/domain/allowlist';

describe('toRegistrableDomain', () => {
  it('collapses subdomains to the registrable domain', () => {
    expect(toRegistrableDomain('www.reddit.com')).toBe('reddit.com');
    expect(toRegistrableDomain('old.reddit.com')).toBe('reddit.com');
    expect(toRegistrableDomain('news.ycombinator.com')).toBe('ycombinator.com');
  });

  it('keeps multi-part suffixes intact', () => {
    expect(toRegistrableDomain('www.bbc.co.uk')).toBe('bbc.co.uk');
    expect(toRegistrableDomain('foo.example.co.jp')).toBe('example.co.jp');
  });

  it('lowercases input and trims whitespace', () => {
    expect(toRegistrableDomain('  WWW.Reddit.COM  ')).toBe('reddit.com');
  });

  it('extracts the host when a full URL is passed', () => {
    expect(toRegistrableDomain('https://old.reddit.com/r/programming')).toBe('reddit.com');
  });

  it('rejects empty, non-string, and IP-like inputs', () => {
    expect(toRegistrableDomain('')).toBeNull();
    expect(toRegistrableDomain('   ')).toBeNull();
    expect(toRegistrableDomain('localhost')).toBeNull();
    expect(toRegistrableDomain('192.168.1.1')).toBeNull();
  });

  it('rejects single-label and invalid hostnames', () => {
    expect(toRegistrableDomain('notadomain')).toBeNull();
    expect(toRegistrableDomain('has space.com')).toBeNull();
  });
});

describe('toMatchPatterns', () => {
  it('produces all-subdomain http(s) match patterns', () => {
    expect(toMatchPatterns(['reddit.com'])).toEqual(['*://*.reddit.com/*']);
  });

  it('normalizes and drops invalid entries', () => {
    expect(toMatchPatterns(['www.bbc.co.uk', 'notadomain', 'old.reddit.com'])).toEqual([
      '*://*.bbc.co.uk/*',
      '*://*.reddit.com/*'
    ]);
  });

  it('returns an empty list when no domains resolve', () => {
    expect(toMatchPatterns([])).toEqual([]);
    expect(toMatchPatterns(['localhost', '192.168.1.1'])).toEqual([]);
  });
});

describe('isAllowlisted', () => {
  const domains = ['reddit.com', 'bbc.co.uk'];

  it('matches the registrable domain and its subdomains', () => {
    expect(isAllowlisted('reddit.com', domains)).toBe(true);
    expect(isAllowlisted('www.reddit.com', domains)).toBe(true);
    expect(isAllowlisted('old.reddit.com', domains)).toBe(true);
    expect(isAllowlisted('www.bbc.co.uk', domains)).toBe(true);
  });

  it('does not match unrelated hosts', () => {
    expect(isAllowlisted('twitter.com', domains)).toBe(false);
    expect(isAllowlisted('evilreddit.com', domains)).toBe(false);
    expect(isAllowlisted('', domains)).toBe(false);
  });

  it('matches even when stored entries carry subdomains', () => {
    expect(isAllowlisted('old.reddit.com', ['www.reddit.com'])).toBe(true);
  });
});

describe('normalizeAllowlistDomains', () => {
  it('dedupes and lowercases entries', () => {
    expect(normalizeAllowlistDomains(['Reddit.com', 'reddit.com', 'WWW.bbc.co.uk']))
      .toEqual(['reddit.com', 'bbc.co.uk']);
  });

  it('drops invalid entries while keeping valid ones', () => {
    expect(normalizeAllowlistDomains(['reddit.com', 'notadomain', '', 123, null]))
      .toEqual(['reddit.com']);
  });

  it('returns an empty array for non-array input', () => {
    expect(normalizeAllowlistDomains(undefined)).toEqual([]);
    expect(normalizeAllowlistDomains('reddit.com')).toEqual([]);
    expect(normalizeAllowlistDomains({})).toEqual([]);
  });
});
