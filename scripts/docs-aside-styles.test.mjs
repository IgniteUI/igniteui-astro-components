// Compiles DocsAside.scss and checks the per-variant inline-code background.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = fileURLToPath(new URL('..', import.meta.url));
const { css } = sass.compile(`${root}src/components/mdx/DocsAside/DocsAside.scss`, {
  loadPaths: [`${root}node_modules`],
});

for (const type of ['info', 'warning', 'note']) {
  test(`inline code inside a ${type} aside reads --igd-aside-${type}-code-background`, () => {
    const rule = new RegExp(
      `\\.igd-aside--${type} \\.igd-aside__content code:not\\(pre code\\) \\{[^}]*` +
        `background: var\\(--igd-aside-${type}-code-background\\)`,
    );
    assert.match(css, rule);
  });
}

test('a code element that is a direct child of the aside body is tinted too', () => {
  // `code:not(pre code)` matches `.igd-aside__content > code`; `:not(pre) > code` did not.
  assert.doesNotMatch(css, /__content :not\(pre\) > code/);
  assert.match(css, /\.igd-aside__content code:not\(pre code\) \{/);
});

test('inline code in every aside sits on the page background, which sets it off the aside tint', () => {
  const variables = readFileSync(`${root}src/styles/global/_variables.scss`, 'utf8');
  const declarations = variables.match(/--igd-aside-\w+-code-background: .*;/g);
  assert.deepEqual(declarations, [
    '--igd-aside-info-code-background: var(--igd-color-background-page);',
    '--igd-aside-warning-code-background: var(--igd-color-background-page);',
    '--igd-aside-note-code-background: var(--igd-color-background-page);',
  ]);
});

test('fenced blocks inside an aside keep the code theme background', () => {
  assert.doesNotMatch(css, /pre(\s*>)?\s*code\s*\{[^}]*code-background/);
});
