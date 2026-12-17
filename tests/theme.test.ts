import { describe, it, expect } from 'vitest';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';

describe('theme styles', () => {
  const css = compile(fileURLToPath(new URL('../src/styles/theme.scss', import.meta.url)), {
    loadPaths: [fileURLToPath(new URL('../node_modules', import.meta.url))],
    quietDeps: true,
  }).css;
  const htmlRule = css.match(/(?:^|\n)html\s*\{[^}]*\}/)?.[0] ?? '';

  it('sets the root font size to the browser default, so rem follows the reader text size', () => {
    expect(htmlRule).toContain('font-size: 100%;');
  });

  it('types no px root font size', () => {
    expect(htmlRule).not.toMatch(/font-size:\s*[\d.]+px/);
  });

  it('sizes body text in rem, so it overrides the 14px body of Bootstrap 3 and still scales', () => {
    const bodyRule = css.match(/(?:^|\n)body\s*\{[^}]*\}/)?.[0] ?? '';
    expect(bodyRule).toContain('font-size: 0.875rem;');
  });
});
