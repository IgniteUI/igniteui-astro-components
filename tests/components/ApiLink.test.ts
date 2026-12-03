import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import ApiLink from '../../src/components/mdx/ApiLink/ApiLink.astro';
import { MOCK_PLATFORM } from '../setup.ts';

const locals = {
  platformContext: {
    ...MOCK_PLATFORM,
    apiLinkIndex: {
      symbols: {
        IgrToast: {
          p: 'igniteui-react',
          u: '/react/igniteui-react/latest/classes/igrtoast.html',
          k: 'class' as const,
          m: { show: 'show' },
        },
        configureTheme: {
          p: 'igniteui-react',
          u: '/react/igniteui-react/latest/functions/configuretheme.html',
          k: 'function' as const,
        },
      },
    },
  },
};

describe('ApiLink', () => {
  it('renders an anchor element', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Toast' },
      locals,
    });

    expect(html).toContain('<a ');
    expect(html).toContain('</a>');
  });

  it('renders type name inside <code>', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Toast' },
      locals,
    });

    expect(html).toContain('<code');
    expect(html).toContain('IgrToast');
  });

  it('applies the platform prefix to the type name', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Calendar' },
      locals,
    });

    expect(html).toContain('IgrCalendar');
  });

  it('skips the prefix when prefixed=false', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'configureTheme', kind: 'function', prefixed: false },
      locals,
    });

    expect(html).toContain('configureTheme');
    expect(html).not.toContain('IgrconfigureTheme');
  });

  it('uses custom label when provided', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Toast', label: 'My Toast' },
      locals,
    });

    expect(html).toContain('My Toast');
  });

  it('appends member anchor to the URL', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Toast', member: 'show' },
      locals,
    });

    expect(html).toContain('#show');
  });

  it('resolves root-relative index URLs against the docRoot origin', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Toast' },
      locals,
    });

    expect(html).toContain(
      'href="https://example.com/react/igniteui-react/latest/classes/igrtoast.html"',
    );
  });

  it('shows the resolved class name when the registry adds the class suffix', async () => {
    const container = await AstroContainer.create();
    const localsWithSuffix = {
      platformContext: {
        ...MOCK_PLATFORM,
        prefix: 'Igc',
        apiPackages: {
          core: { ...MOCK_PLATFORM.apiPackages.core, classSuffix: 'Component' },
        },
        apiLinkIndex: {
          symbols: {
            IgcTabsComponent: {
              p: 'igniteui-webcomponents',
              u: '/wc/igniteui-webcomponents/latest/classes/igctabscomponent.html',
              k: 'class' as const,
            },
          },
        },
      },
    };
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Tabs' },
      locals: localsWithSuffix,
    });

    expect(html).toContain('>IgcTabsComponent<');
  });

  it('renders code text without a link when the symbol is not in the index', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Calendar' },
      locals,
    });

    expect(html).toContain('<code');
    expect(html).toContain('IgrCalendar');
    expect(html).not.toContain('<a ');
  });

  it('renders code text without a link when no index is available', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ApiLink, {
      props: { type: 'Toast' },
      locals: { platformContext: MOCK_PLATFORM },
    });

    expect(html).toContain('<code');
    expect(html).toContain('IgrToast');
    expect(html).not.toContain('<a ');
  });

  it('renders kind="sass" link using sassApiUrl', async () => {
    const container = await AstroContainer.create();
    const localsWithSass = {
      platformContext: {
        ...MOCK_PLATFORM,
        sassApiUrl: 'https://example.com/sass',
      },
    };
    const html = await container.renderToString(ApiLink, {
      props: { kind: 'sass', module: 'animations', type: 'mixin-slide-in-left' },
      locals: localsWithSass,
    });

    expect(html).toContain('https://example.com/sass/animations#mixin-slide-in-left');
  });
});
