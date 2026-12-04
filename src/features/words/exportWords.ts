import { ALLOWED_WORD_LENGTHS } from './parseWords';

export function serializeWordsTxt(words: string[]): string {
  return words.join('\n') + (words.length > 0 ? '\n' : '');
}

export function serializeWordsMd(title: string, words: string[]): string {
  const lines: string[] = [`# ${title.trim() || 'Словарь'}`];

  for (const len of ALLOWED_WORD_LENGTHS) {
    const group = words.filter((w) => w.length === len);
    if (group.length === 0) continue;
    lines.push('', `## ${len} ${len === 4 ? 'буквы' : 'букв'}`);
    for (const word of group) {
      lines.push(`- ${word}`);
    }
  }

  return lines.join('\n') + '\n';
}

export function downloadTextFile(content: string, fileName: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
