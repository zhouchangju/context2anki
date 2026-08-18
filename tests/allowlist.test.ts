import { describe, expect, it } from 'vitest';
import {
  isAllowlisted,
  normalizeAllowlistDomains,
  toMatchPatterns,
  toAllowlistHost
} from '../src/domain/allowlist';

describe('toAllowlistHost', () => {
  it('collapses subdomains to the registrable domain', () => {
    expect(toAllowlistHost('www.reddit.com')).toBe('reddit.com');
    expect(toAllowlistHost('old.reddit.com')).toBe('reddit.com');
    expect(toAllowlistHost('news.ycombinator.com')).toBe('ycombinator.com');
  });

  it('keeps multi-part suffixes intact', () => {
    expect(toAllowlistHost('www.bbc.co.uk')).toBe('bbc.co.uk');
    expect(toAllowlistHost('foo.example.co.jp')).toBe('example.co.jp');
  });

  it('lowercases input and trims whitespace', () => {
    expect(toAllowlistHost('  WWW.Reddit.COM  ')).toBe('reddit.com');
  });

  it('extracts the host when a full URL is passed', () => {
    expect(toAllowlistHost('https://old.reddit.com/r/programming')).toBe('reddit.com');
  });

  it('keeps loopback hosts verbatim', () => {
    expect(toAllowlistHost('localhost')).toBe('localhost');
    expect(toAllowlistHost('  LOCALHOST  ')).toBe('localhost');
    expect(toAllowlistHost('127.0.0.1')).toBe('127.0.0.1');
    expect(toAllowlistHost('http://127.0.0.1:3080')).toBe('127.0.0.1');
  });

  it('rejects empty, non-string, and non-loopback IP inputs', () => {
    expect(toAllowlistHost('')).toBeNull();
    expect(toAllowlistHost('   ')).toBeNull();
    expect(toAllowlistHost('192.168.1.1')).toBeNull();
    expect(toAllowlistHost('::1')).toBeNull();
  });

  it('rejects single-label and invalid hostnames', () => {
    expect(toAllowlistHost('notadomain')).toBeNull();
    expect(toAllowlistHost('has space.com')).toBeNull();
  });
});

describe('toMatchPatterns', () => {
  it('produces all-subdomain http(s) match patterns', () => {
    expect(toMatchPatterns(['reddit.com'])).toEqual(['*://*.reddit.com/*']);
  });

  it('matches loopback hosts exactly', () => {
    expect(toMatchPatterns(['localhost'])).toEqual(['*://localhost/*']);
    expect(toMatchPatterns(['127.0.0.1'])).toEqual(['*://127.0.0.1/*']);
  });

  it('normalizes and drops invalid entries', () => {
    expect(toMatchPatterns(['www.bbc.co.uk', 'notadomain', 'old.reddit.com'])).toEqual([
      '*://*.bbc.co.uk/*',
      '*://*.reddit.com/*'
    ]);
  });

  it('returns an empty list when no domains resolve', () => {
    expect(toMatchPatterns([])).toEqual([]);
    expect(toMatchPatterns(['192.168.1.1', 'notadomain'])).toEqual([]);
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

  it('matches loopback entries exactly', () => {
    expect(isAllowlisted('localhost', ['localhost'])).toBe(true);
    expect(isAllowlisted('127.0.0.1', ['127.0.0.1'])).toBe(true);
    expect(isAllowlisted('localhost', ['127.0.0.1'])).toBe(false);
    expect(isAllowlisted('127.0.0.2', ['127.0.0.1'])).toBe(false);
    expect(isAllowlisted('example.com', ['localhost'])).toBe(false);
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

  it('keeps loopback entries', () => {
    expect(normalizeAllowlistDomains(['LocalHost', 'localhost', '127.0.0.1']))
      .toEqual(['localhost', '127.0.0.1']);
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
