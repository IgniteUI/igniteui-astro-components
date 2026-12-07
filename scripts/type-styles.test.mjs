// Compiles the stylesheets and checks that type and code type come from ig-design-system roles.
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
const md = '.igd-main-content__markdown';

test('no stylesheet declares a type margin custom property, which Ignite UI components would inherit', () => {
  for (const [file, css] of compiled) {
    assert.doesNotMatch(css, /--ig-[\w-]+-margin-(top|bottom):/, file);
  }
});

test('no stylesheet reads an engine type slot', () => {
  const slot =
    /var\(--ig-(font-family|h[1-6]|body-[12]|subtitle|caption|overline|button|detail|code)\b/;
  for (const [file, css] of compiled) {
    assert.doesNotMatch(css, slot, file);
  }
});

test('Markdown headings and paragraphs take a design system type role', () => {
  assert.match(
    rule(theme, `${md} h1, ${md} .igd-h1`),
    /font-size: var\(--igd-type-display-lg-font-size\)/,
  );
  assert.match(
    rule(theme, `${md} h6, ${md} .igd-h6`),
    /font-size: var\(--igd-type-title-sm-font-size\)/,
  );
  assert.match(
    rule(theme, `${md} p, ${md} .igd-p`),
    /font-size: var\(--igd-type-body-lg-font-size\)/,
  );
});

test('Markdown headings and paragraphs keep their margin, from the stack spacing roles', () => {
  assert.match(
    rule(theme, `${md} h1, ${md} .igd-h1`),
    /margin-block: 0 var\(--igd-space-stack-xl\)/,
  );
  assert.match(
    rule(theme, `${md} h2, ${md} .igd-h2`),
    /margin-block: 0 var\(--igd-space-stack-md\)/,
  );
  assert.match(
    rule(theme, `${md} h5, ${md} .igd-h5`),
    /margin-block: 0 var\(--igd-space-stack-sm\)/,
  );
  assert.match(rule(theme, `${md} p, ${md} .igd-p`), /margin-block: 0 var\(--igd-space-stack-md\)/);
});

test('code takes the design system code role', () => {
  assert.doesNotMatch(theme, /--font-mono/);
  assert.match(
    theme,
    /--igd-code-font-family: var\(--igd-type-code-font-family, var\(--igd-font-mono\)\);/,
  );
  assert.match(theme, /--igd-code-font-size: var\(--igd-type-code-font-size, 0\.875rem\);/);
  assert.match(theme, /--igd-code-line-height: var\(--igd-type-code-line-height, 1\.7143\);/);
  assert.match(
    rule(theme, `${md} code:not(pre code)`),
    /font-size: var\(--igd-type-code-font-size\)/,
  );
});

test('a type role is upright, so code inside em or an italic quote is not slanted', () => {
  assert.match(rule(theme, `${md} code:not(pre code)`), /font-style: normal/);
});

test('an italic set in the role content wins over the upright default', () => {
  const quote = rule(theme, `${md} blockquote p:only-child`);
  assert.ok(quote.lastIndexOf('font-style: italic') > quote.indexOf('font-style: normal'), quote);
});

test('DocsLayout loads fonts from the design system only', () => {
  const layout = readFileSync(`${root}src/layouts/DocsLayout/DocsLayout.astro`, 'utf8');
  assert.doesNotMatch(layout, /@fontsource/);
  assert.match(layout, /import 'ig-design-system\/fonts\.css';/);
});
