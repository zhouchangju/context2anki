import { readFileSync } from 'node:fs';

const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
const packageLock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const changelog = readFileSync('CHANGELOG.md', 'utf8');
const version = packageJson.version;
const errors = [];

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  errors.push(`package.json version must use X.Y.Z format; received "${version}".`);
}

if (packageLock.version !== version || packageLock.packages?.['']?.version !== version) {
  errors.push('package-lock.json root versions do not match package.json.');
}

const escapedVersion = version.replaceAll('.', '\\.');
const changelogHeading = new RegExp(
  `^## ${escapedVersion}(?: - \\d{4}-\\d{2}-\\d{2})?\\s*$`,
  'm'
);

if (!changelogHeading.test(changelog)) {
  errors.push(`CHANGELOG.md does not contain a "## ${version}" release heading.`);
}

const tagArgument = process.argv.find((argument) => argument.startsWith('--tag='));
const tag = tagArgument?.slice('--tag='.length)
  ?? (process.env.GITHUB_REF_TYPE === 'tag' ? process.env.GITHUB_REF_NAME : undefined);

if (tag && tag !== `v${version}`) {
  errors.push(`Git tag "${tag}" does not match package version "v${version}".`);
}

if (errors.length > 0) {
  console.error('Version metadata validation failed:');
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(`Version metadata is consistent for v${version}${tag ? ` (${tag})` : ''}.`);
