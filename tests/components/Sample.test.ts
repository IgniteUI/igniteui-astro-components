import { describe, it, expect, vi } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Sample from '../../src/components/mdx/Sample/Sample.astro';
import { MOCK_PLATFORM, MOCK_ENV } from '../setup.ts';

const locals = {
  platformContext: MOCK_PLATFORM,
  envVars: MOCK_ENV,
};

/**
 * Renders a Sample and returns its HTML with every build warning it logged.
 * The warnings are deduplicated for the whole test file, so each caller passes
 * a `src` of its own.
 */
async function renderWithWarnings(props: Record<string, unknown>) {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, { props, locals });
    return { html, warnings: warn.mock.calls.map(([message]) => message) };
  } finally {
    warn.mockRestore();
  }
}

describe('Sample', () => {
  it('renders the demo widget container', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button' },
      locals,
    });

    expect(html).toContain('igd-code-view');
    expect(html).toContain('data-iframe-src');
  });

  it('includes the iframe src derived from demosBaseUrl', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button' },
      locals,
    });

    expect(html).toContain('https://demo.example.com/components/button');
  });

  it('uses dvDemosBaseUrl for DV-prefixed paths', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/charts/data-chart/axis-crossing' },
      locals,
    });

    expect(html).toContain('https://dv-demo.example.com/charts/data-chart/axis-crossing');
  });

  it('uses dvDemosBaseUrl when dv=true', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button', dv: true },
      locals,
    });

    expect(html).toContain('https://dv-demo.example.com/components/button');
  });

  it('renders only the iframe with chrome="bare"', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button', chrome: 'bare' },
      locals,
    });

    expect(html).toContain('igd-sample-container');
    expect(html).not.toContain('igd-code-view');
  });

  it('renders a full-screen button below a bare iframe, and makes room for it', async () => {
    const container = await AstroContainer.create();
    const props = { src: '/components/button', chrome: 'bare', height: 300 };
    const withButton = await container.renderToString(Sample, {
      props: { ...props, fullscreenBtn: true },
      locals,
    });
    const withoutButton = await container.renderToString(Sample, { props, locals });

    expect(withButton).toContain('igd-full-screen-btn');
    expect(withButton).toContain('href="https://demo.example.com/components/button"');
    // The bar sits inside the container, so it is added on top of `height`.
    expect(withButton).toContain('height: calc(300px + var(--sample-container-header-height))');
    expect(withoutButton).not.toContain('igd-full-screen-btn');
    expect(withoutButton).toContain('height: 300px');
    expect(withoutButton).not.toContain('--sample-container-header-height');
  });

  it('keeps the bare backdrop transparent by default, and paints it with noBackground={false}', async () => {
    const container = await AstroContainer.create();
    const transparent = await container.renderToString(Sample, {
      props: { src: '/components/button', chrome: 'bare' },
      locals,
    });
    const painted = await container.renderToString(Sample, {
      props: { src: '/components/button', chrome: 'bare', noBackground: false },
      locals,
    });

    expect(transparent).toContain('igd-sample-container--no-background');
    expect(painted).not.toContain('igd-sample-container--no-background');
  });

  it('keeps the widget backdrop transparent by default without a theme picker', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button' },
      locals,
    });

    expect(html).toContain('igd-sample-container--no-background');
  });

  it.each(['widget', 'demo'])(
    'paints the backdrop by default when a theme picker renders with chrome="%s"',
    async (chrome) => {
      const container = await AstroContainer.create();
      const props = { src: '/components/button', chrome, showThemePicker: true };
      const painted = await container.renderToString(Sample, { props, locals });
      const transparent = await container.renderToString(Sample, {
        props: { ...props, noBackground: true },
        locals,
      });

      expect(painted).toContain('igd-sample-theming');
      expect(painted).not.toContain('igd-sample-container--no-background');
      // An explicit value still wins.
      expect(transparent).toContain('igd-sample-container--no-background');
    },
  );

  it('renders the widget frame without the tabs with chrome="demo"', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button', chrome: 'demo' },
      locals,
    });

    expect(html).toContain('data-chrome="demo"');
    expect(html).not.toContain('<igc-tabs');
  });

  it.each([
    ['iframeOnly', 'bare'],
    ['hideCode', 'demo'],
  ])('stops the build when a sample passes the removed %s', async (prop, replacement) => {
    const container = await AstroContainer.create();
    await expect(
      container.renderToString(Sample, {
        props: { src: '/components/button', [prop]: true },
        locals,
      }),
    ).rejects.toThrow(
      `[Sample] /components/button: ${prop} was removed in igniteui-astro-components 2.0.0. Use chrome="${replacement}" instead.`,
    );
  });

  it('stops the build for a removed prop set to false', async () => {
    const container = await AstroContainer.create();
    await expect(
      container.renderToString(Sample, {
        props: { src: '/components/button', iframeOnly: false },
        locals,
      }),
    ).rejects.toThrow('iframeOnly was removed');
  });

  it('renders no full-screen button for fullscreenBtn with chrome="widget", and warns', async () => {
    const { html, warnings } = await renderWithWarnings({
      src: '/components/fullscreen-widget',
      chrome: 'widget',
      fullscreenBtn: true,
    });

    expect(html).toContain('data-chrome="widget"');
    expect(html).not.toContain('igd-full-screen-btn');
    expect(warnings).toEqual([
      '[Sample] /components/fullscreen-widget: fullscreenBtn only applies to chrome="bare". The widget footer already has a full-screen button.',
    ]);
  });

  it('renders no full-screen button for fullscreenBtn with chrome="demo", and warns', async () => {
    const { html, warnings } = await renderWithWarnings({
      src: '/components/fullscreen-demo',
      chrome: 'demo',
      fullscreenBtn: true,
    });

    expect(html).toContain('data-chrome="demo"');
    expect(html).not.toContain('igd-full-screen-btn');
    expect(warnings).toEqual([
      '[Sample] /components/fullscreen-demo: fullscreenBtn only applies to chrome="bare". chrome="demo" leaves full screen out on purpose.',
    ]);
  });

  it('renders no theme picker for showThemePicker with chrome="bare", and warns', async () => {
    const { html, warnings } = await renderWithWarnings({
      src: '/components/picker-bare',
      chrome: 'bare',
      showThemePicker: true,
    });

    expect(html).toContain('igd-sample-container');
    expect(html).not.toContain('igd-sample-theming');
    expect(warnings).toEqual([
      '[Sample] /components/picker-bare: showThemePicker has no effect with chrome="bare", which renders no footer for the picker.',
    ]);
  });

  it('falls back to the widget for an unknown chrome, and warns', async () => {
    const { html, warnings } = await renderWithWarnings({
      src: '/components/unknown-chrome',
      chrome: 'fancy',
    });

    expect(html).toContain('data-chrome="widget"');
    expect(html).toContain('<igc-tabs');
    expect(warnings).toEqual([
      '[Sample] /components/unknown-chrome: chrome="fancy" is not one of widget, demo, bare, so it is ignored, and the sample renders as chrome="widget".',
    ]);
  });

  it('applies the custom height', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button', height: 600 },
      locals,
    });

    expect(html).toContain('600px');
  });

  it('uses the platform name in the iframe title', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Sample, {
      props: { src: '/components/button', alt: '' },
      locals,
    });

    // platform name is 'React'
    expect(html).toContain('React Example');
  });
});
