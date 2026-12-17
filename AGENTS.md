# AGENTS.md

Instructions for AI agents working in this repository. People: see `CONTRIBUTING.md`.
Using the package from another repo? Read `llms.txt` instead.

## What this is

`igniteui-astro-components`: the Astro components, layout, plugins and styles behind the
Infragistics docs sites (igniteui-documentation, api-docs, the blog). No build step: `src/`
is published as-is and consumers compile it. Node >= 22.12, npm only.

## Commands

```sh
npm ci                      # install (husky hooks via `prepare`)
npm test                    # test:scripts (node --test scripts/**/*.test.mjs) + test:components (vitest, tests/**/*.test.ts)
npm run lint                # oxlint, then stylelint (lint:css) over src/ and playground/
npm run format:check        # prettier
npm run playground          # dev site on http://localhost:4567 rendering every component
npm run playground:check    # astro check over src/ and playground/
npm run build:llms          # write llms-full.txt locally (generated at prepack, not committed)
```

Before opening a PR run what CI runs: `npm run format:check`, `npm test`, `npm run lint`, `npm run playground:check` and `npm run playground:build`.

## Layout

- `src/components/<Name>/` — `<Name>.astro`, `<Name>.scss`, `README.md`; MDX content components in `src/components/mdx/<Name>/`.
- `src/layouts/DocsLayout/` — the page shell. `src/lib/` — shared types and helpers. `src/plugins/` — remark/rehype plugins. `src/scripts/` — client scripts. `src/chrome/` — marketing header/footer snapshot integration. `src/styles/theme.scss` — the only stylesheet; tokens in `src/styles/global/_variables.scss`. The design system (palette, semantic tokens, type) is the `ig-design-system` dependency, which `DocsLayout` imports.
- `package.json#exports` is the public surface. A file not listed there is private.
- `playground/` — in-repo Astro site; `playground/src/middleware.ts` and `playground/astro.config.mjs` show what a host must provide.
- `tests/` — Vitest component tests (`tests/components/**/*.test.ts`, one file per component, rendered with the Astro container API).
- `scripts/` — `node --test` tests for script-level modules (`*.test.mjs`) and `build-llms.mjs`.

## Conventions

- A component you add or change gets `interface Props` at the top of its `.astro` file with a JSDoc line per prop, and its README lists the same props. Leave other files as they are (6 of 28 have it today).
- Colours, spacing and fonts come from `--igd-*` custom properties; never hard-code them. A colour is a semantic design system token (`--igd-color-foreground-default`, `--igd-color-border-default`), not a raw palette step (`--ig-gray-700`) and not a `light-dark()` pair of steps.
- The root element of a component carries `data-ig-scope`, so a design system dial (`--ig-size`, `--ig-spacing`, `--ig-radius-factor`, `--ig-elevation-factor`) set on any ancestor reaches it. `tests/components/design-system-scope.test.ts` checks every component and lists the exceptions with the reason for each.
- Formatting is Prettier's; the pre-commit hook formats staged files, so do not reformat files you did not change.
- Commits: Conventional Commits with a scope, e.g. `feat(sample): …`, `fix(styles): …`, `docs: …`, `chore(github): …`. Branches: `<user>/<topic>`. Base branch: `master`.
- Do not add dependencies without saying so in the PR; peer dependencies change what every consumer must install.

## Working with the design system

Colours, type, spacing, radii and shadows come from the shared Infragistics design system. It is the `ig-design-system` npm package, a dependency of this one; `DocsLayout` imports its `fonts.css`, `tokens.css` and `theme.css`.

Before writing or changing a style, read `node_modules/ig-design-system/llms.txt`: the rules, and one component written to them. Every token with its value and use is in `llms-full.txt` next to it. The rules that matter most here:

- Read a semantic token (`--igd-color-foreground-default`), never a palette step (`--ig-gray-700`).
- Text takes a type role: `@use '…/styles/global/type';` then `@include type.role('body-md');`. Never read an engine type slot (`--ig-body-2-font-size`) or call igniteui-theming's `type-style()`. A role carries no margin; set it with `--igd-space-stack-*`. A role sets `font-style: normal`; an italic goes in its `@content`. An element that keeps its inherited size and changes only the face sets `font-family: var(--igd-font-body)` (or `--igd-font-display`) instead of a role.
- Padding takes `--igd-space-inset-*`, vertical margins `--igd-space-stack-*`, gaps and inline margins `--igd-space-gap-*`.
- Text in the action colour is `--igd-color-foreground-action`; `--igd-color-background-action` is for fills, with `--igd-color-foreground-on-action` as the label.
- Widths, heights and offsets are not tokens. Type them.
- Sizes are rem, or em in a media query; never px. Divide px by 16. A hairline is `var(--igd-border-width-default)`. `npm run lint:css` runs stylelint with `ig-design-system/stylelint` and reports any px; a px that has to stay gives its reason: `/* stylelint-disable-next-line unit-disallowed-list -- <reason> */`. The demos `Sample` renders in an iframe come from other repos and keep their own units; the playground's `mock-demo*` pages stand in for them and are not linted.
- When no token fits, do not invent a value. Say which token is missing; it is added in the design system.
- The docs sites use the smaller type set: `DocsLayout` sets `data-igd-type="docs"` on `<html>`.

`npm run check:design-system` (`ig-design-system check src`) must pass; CI runs it.

## Adding or changing a component

1. `src/components/<Name>/<Name>.astro` + `<Name>.scss` + `README.md` (template in `CONTRIBUTING.md`). Put `data-ig-scope` on the root element.
2. Add the subpath to `package.json#exports`.
3. Add a row to the tables in `README.md` and a line to `llms.txt`.
4. Add or update a playground page under `playground/src/pages/components/` and the entry in `playground/src/site-config.ts`.
5. Add a test in `tests/components/<Name>.test.ts`; logic in a standalone `.ts` module gets a `scripts/*.test.mjs` test.

## Filing issues

- Search existing issues first. Docs _content_ problems go to IgniteUI/igniteui-documentation, not here.
- Prefer the web forms (Bug report, Feature request, Accessibility). `gh issue create` bypasses YAML forms, so reproduce them: title prefix `[Bug]: `, `[Feature]: ` or `[A11y]: `; label `:bug: bug`, `:screwdriver: enhancement` or `:wheelchair: a11y`; add `Component: <Name>` or `Area: <area>`; body headings `### What happened?`, `### Steps to reproduce`, `### Where did you see it?` (bug) or `### Problem`, `### Proposed solution` (feature).

## Opening PRs

The "PR template" check requires: text under `## Summary`; `Closes #N` / `Part of #N` or the words `No issue` under `## Related issue`; at least one `- [x]` under `## Type of change`; and `## Consumer impact` filled when "Breaking change" is ticked. `gh pr create` does not apply the template, so pass `--body-file` with this skeleton:

```md
## Summary

<what and why, two sentences>

## Related issue

No issue

## Type of change

- [x] Documentation or playground only

## Consumer impact

None.
```

## Changelog

A change a consumer site can see (what it renders or imports, a prop, a custom property, an env key, a dependency or peer dependency) adds a line under `## Unreleased` in `CHANGELOG.md`, in the same PR, under **Breaking**, **Added**, **Changed**, **Deprecated**, **Removed** or **Fixed**. One line per change: the behaviour after it, the component or prop, "Before, …" when it helps, and the PR link. Breaking also ticks "Breaking change" and fills **Consumer impact**. Tests, CI, tooling and the playground need no line. Do not rename `## Unreleased` to a version; the release PR does that.

## Do not

- Commit `llms-full.txt` (generated at `prepack`, gitignored), or replace the fixtures `playground/public/api-search-index/{data,manifest}.json` with a real regenerated index.
- Publish to npm or bump `package.json#version`: a GitHub Release with tag `X.Y.Z` (no `v`) runs the release workflow, which sets the version from the tag.
- Touch consumer repos from here; they pin a published version and upgrade on their own schedule.
