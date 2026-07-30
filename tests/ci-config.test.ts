import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');

describe('CI verification gate', () => {
  it('runs for pushes and pull requests', () => {
    expect(workflow).toMatch(/^\s*push:\s*$/m);
    expect(workflow).toMatch(/^\s*pull_request:\s*$/m);
  });

  it('installs the lockfile exactly and fails closed on the repository gate', () => {
    expect(workflow).toContain('run: npm ci');
    expect(workflow).toContain('run: npm run verify');
    expect(workflow).not.toMatch(/continue-on-error:\s*true/);
  });
});
