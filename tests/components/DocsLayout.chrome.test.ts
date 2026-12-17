import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { fetchIgNav } from '../../src/lib/nav-helpers.ts';

// fetchIgNav hits infragistics.com at render time; stub it so tests stay offline and deterministic.
vi.mock('../../src/lib/nav-helpers.ts', () => ({ fetchIgNav: vi.fn() }));

const LEGACY = {
  headerHtml: '<header id="header">legacy nav</header>',
  uiFooterHtml: '',
  footerHtml: '<footer id="footer">legacy footer</footer>',
  prefetched: true,
};

/** Renders DocsLayout as a `navLang` build, with a snapshot registered or not. */
async function render(navLang: string, withSnapshot: boolean) {
  vi.resetModules();
  vi.doMock('virtual:docs-template/site-meta', () => ({
    title: 'Test Site',
    sidebar: [],
    productLinks: [],
    headEntries: [],
    trailingSlash: 'ignore',
    navLang,
    packages: [],
    selectedPackage: undefined,
  }));
  if (withSnapshot) {
    vi.stubGlobal('__IG_CHROME__', {
      contract: 'v1',
      build: 'abc123',
      head: '<link rel="stylesheet" href="/chrome.css">',
      header: '<header class="nv">snapshot nav</header>',
      footer: '<footer class="ftr">snapshot footer</footer>',
    });
  }
  const { default: DocsLayout } = await import('../../src/layouts/DocsLayout/DocsLayout.astro');
  const container = await AstroContainer.create();
  return container.renderToString(DocsLayout, { props: { title: 'Page' } });
}

// Each case imports DocsLayout afresh, which takes over 5 s when every test file runs at once.
describe('DocsLayout header and footer', { timeout: 60_000 }, () => {
  beforeEach(() => {
    vi.mocked(fetchIgNav).mockResolvedValue(LEGACY);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock('virtual:docs-template/site-meta');
  });

  // The site registers the snapshot for its language; a Japanese build, the Japanese site's.
  it.each(['en', 'jp', 'kr'])('a %s build renders the registered snapshot', async (navLang) => {
    const html = await render(navLang, true);

    expect(html).toContain('snapshot nav');
    expect(html).toContain('snapshot footer');
    expect(html).toContain('build=abc123');
    expect(html).not.toContain('legacy nav');
    expect(html).not.toContain('legacy footer');
  });

  it('a build without a snapshot renders the legacy chrome', async () => {
    const html = await render('en', false);

    expect(html).toContain('legacy nav');
    expect(html).toContain('legacy footer');
    expect(html).not.toContain('snapshot nav');
  });
});
