// Compiles the stylesheets and checks the type margins and the code font.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = fileURLToPath(new URL('..', import.meta.url));
// Whitespace collapsed, so a selector list reads on one line.
const compile = (file) =>
  sass
    .compile(`${root}${file}`, { loadPaths: [`${root}node_modules`], logger: sass.Logger.silent })
    .css.replace(/\s+/g, ' ');

const compiled = globSync('src/**/[!_]*.scss', { cwd: root }).map((file) => [file, compile(file)]);
const theme = compile('src/styles/theme.scss');
const rule = (css, selector) => {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `${selector} is in the compiled CSS`);
  return css.slice(start, css.indexOf('}', start));
};

test('no stylesheet declares a type margin custom property, which Ignite UI components would inherit', () => {
  for (const [file, css] of compiled) {
    assert.doesNotMatch(css, /--ig-[\w-]+-margin-(top|bottom):/, file);
  }
});

test('no stylesheet reads a type margin custom property', () => {
  for (const [file, css] of compiled) {
    assert.doesNotMatch(css, /var\(--ig-[\w-]+-margin-(top|bottom)\)/, file);
  }
});

test('Markdown text keeps the margin below each type style', () => {
  const md = '.igd-main-content__markdown';
  assert.match(rule(theme, `${md} h1, ${md} .igd-h1`), /margin-top: 0;\s*margin-bottom: 1.5rem;/);
  assert.match(rule(theme, `${md} h2, ${md} .igd-h2`), /margin-bottom: 1rem;/);
  assert.match(rule(theme, `${md} h5, ${md} .igd-h5`), /margin-bottom: 0.75rem;/);
  assert.match(rule(theme, `${md} p, ${md} .igd-p`), /margin-bottom: 1rem;/);
});

test('a type style with no margin of its own gets none', () => {
  assert.match(rule(theme, '.icon-card__name'), /margin-top: 0;\s*margin-bottom: 0;/);
});

test('code reads the design system mono font', () => {
  assert.doesNotMatch(theme, /--font-mono/);
  assert.match(theme, /--igd-code-font-family: var\(--igd-font-mono\);/);
  assert.match(
    rule(theme, '.igd-main-content__markdown code'),
    /font-family: var\(--igd-font-mono\) !important;/,
  );
});

test('DocsLayout loads fonts from the design system only', () => {
  const layout = readFileSync(`${root}src/layouts/DocsLayout/DocsLayout.astro`, 'utf8');
  assert.doesNotMatch(layout, /@fontsource/);
  assert.match(layout, /import 'ig-design-system\/fonts\.css';/);
});
