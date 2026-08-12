export function normalizeSelectedText(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/\u00a0/g, ' ')
    .replace(/[\t\r\n ]+/g, ' ')
    .replace(/^[\s“”"'‘’]+|[\s“”"'‘’]+$/g, '')
    .trim();
}

export function isEnglishWord(text: string): boolean {
  return /^[A-Za-z]+(?:['’][A-Za-z]+|-[A-Za-z]+)*$/.test(text);
}

export function normalizeForKey(text: string): string {
  return normalizeSelectedText(text).toLocaleLowerCase('en-US');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toAnkiHtml(value: string): string {
  return escapeHtml(value).replace(/\n/g, '<br>');
}

const richTextColors = {
  red: '#b42318',
  amber: '#b54708',
  blue: '#175cd3'
} as const;

const richTextSizes = {
  small: '0.85em',
  large: '1.2em'
} as const;

export function toAnkiRichHtml(runs: RichTextRun[]): string {
  return runs.map(run => {
    let html = toAnkiHtml(run.text);
    const styles = [
      run.color ? `color:${richTextColors[run.color]}` : '',
      run.size ? `font-size:${richTextSizes[run.size]}` : ''
    ].filter(Boolean);
    if (styles.length > 0) html = `<span style="${styles.join(';')}">${html}</span>`;
    return run.bold ? `<strong>${html}</strong>` : html;
  }).join('');
}

export async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}
import type { RichTextRun } from './types';
