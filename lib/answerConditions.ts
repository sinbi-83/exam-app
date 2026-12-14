// Space-separated English words; standalone punctuation does not count as a word.
export function englishWordCount(text: string) {
  return text
    .trim()
    .split(/\s+/)
    .filter((part) => /[A-Za-z0-9]/.test(part)).length;
}
