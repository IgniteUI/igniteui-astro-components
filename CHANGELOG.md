# Changelog

Every release of `igniteui-astro-components` that a consumer site can see. A version is a GitHub Release with the tag `X.Y.Z`; the release workflow publishes it to npm. Versions before 1.0.0 are listed on [GitHub Releases](https://github.com/IgniteUI/igniteui-astro-components/releases) only.

From 2.0.0, a change that makes a consumer site change something to keep working or keep its look takes a major version: a removed export, prop or Sass member, a raised peer dependency, a renamed custom property. It is listed under **Breaking**.

## Unreleased

### Breaking

- Japanese builds (`navLang: 'jp'`) render the snapshot the site registers with `igChrome({ snapshot })`, as other builds do. Before, they ignored it and fetched `jp.infragistics.com/navigation`, which answers 404 since that site moved to Astro, so the pages had no header or footer. A site that registers one snapshot for every language now shows that one on its Japanese pages: register a snapshot of the Japanese site's own export (jp.infragistics.com) for Japanese builds instead, as igniteui-documentation does with `ig-chrome/staging-jp` and `production-jp`. api-docs registers its English snapshot for `LOCALE=ja` and adds the legacy navigation.css, footer.css and navigation.js by hand there: give it a Japanese snapshot and drop those.

### Fixed

- Japanese builds no longer fetch `jp.infragistics.com/navigation` or load the legacy chrome's CSS and scripts; without a snapshot, the build says that one is needed. `GlobalNavBar` and `GlobalFooter` with `lang="jp"` render nothing, as they did in practice since that page went away, and `fetchIgNav('jp')` returns no markup without a request.

## 2.0.2

### Fixed

- `Sample`: with `showThemePicker`, "Open in full screen" opens the demo with the theme and mode picked in the docs. The link carries them as the `igd-theme` and `igd-mode` query parameters (`…/grids/grid/overview?igd-theme=material&igd-mode=dark`) and follows every change; `system` is sent as the resolved `light` or `dark`. A sample browser that does not read the parameters ignores them. Before, the demo opened with its default theme ([#203](https://github.com/IgniteUI/igniteui-astro-components/pull/203)).

## 2.0.1

### Changed

- The package selector and search-scope tooltips, the code block border and copy button, and the logo's wordmark read design system tokens: `--igd-tooltip-*`, `--igd-code-block-*` and `--igd-logo-foreground`. `--igd-code-border`, `--igd-code-copy-*` and `--igd-logo-type` keep their names and point at them. The tooltip and code block colours move by a shade to the nearest palette step (the code border `#0c3050`, before `#002b5c`; the copy icon hover `#3971ff`, before `#0176ff`). Before, each was typed by hand. The `ig-design-system` dependency is `^1.3.0`, the first version with these tokens; a site that loads an older version gets the previous colours as fallbacks ([#215](https://github.com/IgniteUI/igniteui-astro-components/pull/215)).

### Fixed

- `DocsTree`: a badge on the current page's sidebar row takes the page background as its fill, so its label reads at 5.4:1 or more. Before, the translucent tint let the blue row show through and the label measured 1.3:1 ([#216](https://github.com/IgniteUI/igniteui-astro-components/pull/216)).
- `Sample`: a demo that keeps booting after its frame loads, such as a Blazor sample, can keep the widget's loading indicator until it renders (`igd-sample-pending`, then `igd-sample-ready`), so the reader sees one indicator. With no `igd-sample-ready` within 12 s of loading, the widget hides its indicator and posts `igd-sample-pending-release` so the demo shows its own. Before, the demo's own indicator showed on top of the widget's ([#192](https://github.com/IgniteUI/igniteui-astro-components/pull/192)).

## 2.0.0

### Breaking

- The package builds on the Infragistics design system, the `ig-design-system` dependency. `DocsLayout` loads its `fonts.css`, `tokens.css` and `theme.css` and sets `data-igd-type="docs"` on `<html>`, and every component reads its tokens. A site that upgrades sees these changes ([#195](https://github.com/IgniteUI/igniteui-astro-components/pull/195)):
  - Body text is DM Sans and headings are Plus Jakarta Sans. A site that wants another face sets `--igd-font-body` or `--igd-font-display`. `--igd-font-mono` is `'JetBrains Mono', ui-monospace, monospace`.
  - Secondary is violet. Before, it was orange. The FAQ indicator, one Markdown highlight, the search gradient and anything a host site styled with `--ig-secondary-*` change with it.
  - Palette steps change value. `--ig-primary-600` is `#2462ea`; before, it was the accent `#155dfc`, which is now `--igd-accent`. The high steps run darker: `--ig-success-900` is near-black.
  - Corners are 6px and block spacing is 24px. Before, they were 4px and 26px.
  - Muted backgrounds (sidebar and tree hover, theming widget hover, anatomy, Do and Don't) are `#f7f7f7` in the light variant and `#080f21` in the dark one. Before, `#f2f2f4`.
  - Link hover is primary 700 (`#164ecb`). Before, it was the info colour `#096db7`.
  - `styles/global` no longer forwards `$igd-type-scale`, and `$light-palette` and `$dark-palette` are removed.
  - The peer dependency `igniteui-theming` accepts `^29.0.0 || ^30.2.0`.
  - Only `DocsLayout` loads the design system CSS. A site that renders a component outside `DocsLayout` imports `ig-design-system/tokens.css` and `ig-design-system/theme.css` itself, or the component's colours do not resolve.
- `DocsSubHeader` drops `currentSlug`, `pageTitle`, `siteTitle`, `sidebarItems`, `productLinks`, `showThemeToggle` and `themeStorageKey`, and `DocsLayout` drops `showThemeToggle` and `themeStorageKey`. None of them rendered anything, so the page is unchanged; a site that passes one gets an `astro check` error, and deletes the attribute ([#187](https://github.com/IgniteUI/igniteui-astro-components/pull/187)).
- `Sample` drops `iframeOnly` and `hideCode`, deprecated in 1.8.0. Use `chrome="bare"` and `chrome="demo"`. A sample that still passes one stops the build with a message that names the replacement ([#210](https://github.com/IgniteUI/igniteui-astro-components/pull/210)).
- Text takes its type only from the design system roles (`--igd-type-<role>-*`), and Markdown margins come from the stack spacing roles (`--igd-space-stack-*`). `styles/theme.scss` no longer declares `--ig-<type style>-margin-top` and `-margin-bottom` on `:root`, which every Ignite UI component inherited, or the `--ig-detail-*` and `--ig-code-*` type variables. Before, `igc-card-content` and the body of `igc-tooltip` got 16px below them. An `h6` in Markdown has 24px below it; before, 26px. `--ig-font-family` is no longer set on `:root`; no Ignite UI component in the playground changes font. A site that set one of those properties styles the element instead ([#214](https://github.com/IgniteUI/igniteui-astro-components/pull/214)).
- Code takes the design system `code` role (`--igd-type-code-*`: 14px, line height 1.7143, `'JetBrains Mono', ui-monospace, monospace`), and `--igd-code-font-family`, `--igd-code-font-size` and `--igd-code-line-height` point at it. `styles/theme.scss` no longer declares `--font-mono`, `DocsLayout` no longer imports `@fontsource-variable/jetbrains-mono`, and the package drops `@fontsource-variable/jetbrains-mono`, `inter` and `instrument-sans`. A site that set `--font-mono` sets `--igd-font-mono`, or `--igd-code-font-family` for code blocks only. `DocsLayout` no longer loads the italic JetBrains Mono face, and code stays upright inside `<em>` or an italic quote. Before, code outside `DocsLayout` rendered in Times ([#214](https://github.com/IgniteUI/igniteui-astro-components/pull/214)).
- The `ig-design-system` dependency is `^1.2.0`, the first version with the `code` role ([#214](https://github.com/IgniteUI/igniteui-astro-components/pull/214)).

### Added

- `siteMetaIntegration()` and `createDocsSite()` take `packages` and `selectedPackage`, the package selector of `DocsSubHeader` ([#185](https://github.com/IgniteUI/igniteui-astro-components/pull/185)).

### Changed

- The root element of each component carries `data-ig-scope`, so a design system dial (`--ig-size`, `--ig-spacing`, `--ig-radius-factor`, `--ig-elevation-factor`) set on any ancestor reaches it. `DocsTree` and `DocsTreeItem` carry no mark: the tree sets `--ig-size: 1` itself, so an ancestor's size does not change it ([#195](https://github.com/IgniteUI/igniteui-astro-components/pull/195)).
- The callout and icon gallery tints are 8% of their text colour, so the text on them passes WCAG AA. Before, 12% ([#195](https://github.com/IgniteUI/igniteui-astro-components/pull/195)).
- `--igd-accent`, `--igd-link-color`, `--igd-app-bg`, `--igd-font-sans`, `--igd-padding-sm/md/lg` and the other `--igd-*` names the package declared keep their names and point at design system tokens ([#195](https://github.com/IgniteUI/igniteui-astro-components/pull/195)).
- `pagefind` is an optional peer dependency, and `gray-matter` is a dependency ([#188](https://github.com/IgniteUI/igniteui-astro-components/pull/188)).
- The `Sample` iframes no longer carry `frameborder="0"` and `seamless`; the stylesheet already drew no border ([#188](https://github.com/IgniteUI/igniteui-astro-components/pull/188)).
- Inline code inside `DocsAside` sits on the page background, `--igd-color-background-page`, so it stands off the info, warning and note tints, and the variant tokens `--igd-aside-{type}-code-background` take effect. Before, nothing read those tokens ([#184](https://github.com/IgniteUI/igniteui-astro-components/pull/184)).

### Fixed

- `MobileTocToggle` shows the heading the page's `DocsToc` marks active, and marks and expands it in the dropdown. Before, the trigger stayed empty ([#186](https://github.com/IgniteUI/igniteui-astro-components/pull/186)).
- `DocsToc` highlights an active heading that has children ([#186](https://github.com/IgniteUI/igniteui-astro-components/pull/186)).
- `DoDont` screenshots shrink to 290px before the panels stack, so on the docs layout the panels sit side by side from a 1360px viewport. Before, from 1502px ([#206](https://github.com/IgniteUI/igniteui-astro-components/pull/206)).
- `buildSidebarFromToc()` shows the New, Preview, Updated and Premium badges a TOC entry asks for, and Premium stays beside a status badge. Before, it set a badge `SidebarLabel` does not render ([#188](https://github.com/IgniteUI/igniteui-astro-components/pull/188)).
- `DocsLayout` declares `hasToc` in its props, so a site passes it without a spread ([#188](https://github.com/IgniteUI/igniteui-astro-components/pull/188)).
- The `site-meta` module `siteMetaIntegration()` generates exports every name `DocsSubHeader` imports. Before, a site that used it failed its build with `MISSING_EXPORT` for `packages` ([#185](https://github.com/IgniteUI/igniteui-astro-components/pull/185)).

## 1.8.1

### Fixed

- Code snippets have no italic; tokens differ by colour only ([#197](https://github.com/IgniteUI/igniteui-astro-components/pull/197)).
- A click on the empty part of a `Sample` area reaches a same-origin demo, so its open popups close ([#199](https://github.com/IgniteUI/igniteui-astro-components/pull/199)).

## 1.8.0

### Added

- `FigmaUiKits` MDX component: the "Check it out in our free Figma UI kits" banner, with the Material, Fluent, Bootstrap and Indigo kits by default and `kits` to pick others. The text follows the site language (en, jp, kr) ([#166](https://github.com/IgniteUI/igniteui-astro-components/pull/166)).
- `Sample` takes `chrome` (`widget`, `demo` or `bare`) to set what it draws around the demo ([#148](https://github.com/IgniteUI/igniteui-astro-components/pull/148)).
- The icon-only `Sample` buttons show a tooltip with their accessible name ([#149](https://github.com/IgniteUI/igniteui-astro-components/pull/149)).
- The package ships `llms.txt` and `llms-full.txt` for AI agents working in consumer repos ([#164](https://github.com/IgniteUI/igniteui-astro-components/pull/164)).

### Changed

- Code blocks and `Sample` code tabs use a branded dark theme, Rosé Pine Moon in brand colours. `createDocsSite()` applies it; a site with its own `markdown.shikiConfig` uses `igShikiConfig` from `igniteui-astro-components/code-theme`. `Sample` code tabs no longer load highlight.js from a CDN. Adds the `@shikijs/themes` dependency ([#154](https://github.com/IgniteUI/igniteui-astro-components/pull/154)).
- Copying code is announced to screen readers, the copy button stays visible on touch devices and has a focus ring, and `Sample` code tabs report a failed copy ([#173](https://github.com/IgniteUI/igniteui-astro-components/pull/173)).

### Deprecated

- `Sample` `iframeOnly` and `hideCode`: use `chrome="bare"` and `chrome="demo"`. Each logs a build warning once per build ([#148](https://github.com/IgniteUI/igniteui-astro-components/pull/148)).

### Fixed

- A same-origin `fitContent` demo that reports its own height is no longer cut off ([#194](https://github.com/IgniteUI/igniteui-astro-components/pull/194)).

## 1.7.0

### Changed

- `DocsSidebar` keeps one branch of the tree open: the groups that hold the current page on load, and the last group expanded. A filter still opens every group with a match. `singleBranchExpand={false}` keeps every group open ([#151](https://github.com/IgniteUI/igniteui-astro-components/pull/151)).

### Added

- A `DocsSubHeader` package entry takes `base`, the root URL of its docs site. Picking it opens the current page on that site, with the query and hash ([#132](https://github.com/IgniteUI/igniteui-astro-components/pull/132)).

## 1.6.0

### Added

- `DoDont` MDX component: two framed screenshots side by side, with Do and Don't labels and badges and an optional description under each ([#128](https://github.com/IgniteUI/igniteui-astro-components/pull/128), [#153](https://github.com/IgniteUI/igniteui-astro-components/pull/153)).
- WinUI and Uno branding, and XAML and C# source tabs in `Sample`. The platform `uno-platform` is read as `uno` ([#122](https://github.com/IgniteUI/igniteui-astro-components/pull/122)).

## 1.5.1

### Fixed

- The `Sample` full-screen button opens the demo URL without `nav=0`, the same URL as `iframeOnly fullscreenBtn` ([#145](https://github.com/IgniteUI/igniteui-astro-components/pull/145)).

## 1.5.0

### Added

- `Sample` takes `wc` for a sample every platform shares. It loads from the new env key `wcDemosBaseUrl` and falls back to `demosBaseUrl` with a warning ([#138](https://github.com/IgniteUI/igniteui-astro-components/pull/138)).
- `Sample` takes `hideCode` to show a demo without the code viewer ([#142](https://github.com/IgniteUI/igniteui-astro-components/pull/142)).

### Changed

- `<Sample iframeOnly fullscreenBtn>` is 66px taller: `height` is the iframe's height, and the full-screen bar sits above it ([#140](https://github.com/IgniteUI/igniteui-astro-components/pull/140)).
- `position` and `resizable` no longer add the `igd-sample-container--flex` class ([#140](https://github.com/IgniteUI/igniteui-astro-components/pull/140)).

## 1.4.0

### Added

- The header and footer can render from a synced snapshot of the marketing site's export instead of a build-time fetch ([#134](https://github.com/IgniteUI/igniteui-astro-components/pull/134)).

### Changed

- The sidebar tree has the expand chevron before the label and indents 16px per level. Its layout values are `--docs-tree-*` custom properties ([#130](https://github.com/IgniteUI/igniteui-astro-components/pull/130)).
- The peer dependencies are raised: `igniteui-theming` `^29.0.0` (before, `^26.0.1`), `igniteui-webcomponents` `^7.4.1` (before, `^7.3.0-beta.1`) and `astro` `^7.3.5` (before, `^7.3.4`) ([#129](https://github.com/IgniteUI/igniteui-astro-components/pull/129)).

## 1.3.0

### Changed

- `@astrojs/mdx` 8, `@astrojs/markdown-satteri` 0.4 and `satteri` 0.10. The `astro` peer dependency is `^7.3.4` ([#124](https://github.com/IgniteUI/igniteui-astro-components/pull/124)).

## 1.2.1

### Changed

- A dark `Sample` background matches the selected theme ([#126](https://github.com/IgniteUI/igniteui-astro-components/pull/126)).

## 1.2.0

### Changed

- The theming widget has a new design ([#123](https://github.com/IgniteUI/igniteui-astro-components/pull/123)).

## 1.1.0

### Added

- The theming widget ([#114](https://github.com/IgniteUI/igniteui-astro-components/pull/114)).

## 1.0.2

### Changed

- The peer dependency `igniteui-webcomponents` is `^7.3.0-beta.1`. Before, `^7.2.4`.

## 1.0.1

### Changed

- The `shiki` dependency is `^4.3.0`. Before, `^3.23.0` ([#121](https://github.com/IgniteUI/igniteui-astro-components/pull/121)).

## 1.0.0

### Breaking

- The package builds on and requires `astro` `^7.0.0`, with the satteri Markdown processor ([#119](https://github.com/IgniteUI/igniteui-astro-components/pull/119)).
