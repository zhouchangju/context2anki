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

export async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}
