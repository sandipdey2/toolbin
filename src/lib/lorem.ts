const WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum'.split(' ');

export function lorem(opts: { paragraphs?: number; sentences?: number; startWithLorem?: boolean } = {}): string {
  const paragraphs = Math.max(1, Math.min(50, opts.paragraphs ?? 2));
  const sentences = Math.max(1, Math.min(20, opts.sentences ?? 5));
  const out: string[] = [];
  let i = 0;
  for (let p = 0; p < paragraphs; p++) {
    const sents: string[] = [];
    for (let s = 0; s < sentences; s++) {
      const n = 6 + ((p * 7 + s * 3) % 8);
      const words: string[] = [];
      for (let w = 0; w < n; w++) {
        let word = WORDS[i++ % WORDS.length];
        if (w === 0) word = word[0].toUpperCase() + word.slice(1);
        words.push(word);
      }
      sents.push(words.join(' ') + '.');
    }
    out.push(sents.join(' '));
  }
  let text = out.join('\n\n');
  if (opts.startWithLorem !== false) text = text.replace(/^[A-Z][a-z]+ [a-z]+/, 'Lorem ipsum');
  return text;
}
