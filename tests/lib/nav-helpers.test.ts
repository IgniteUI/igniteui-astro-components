import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchIgNav } from '../../src/lib/nav-helpers.ts';

describe('fetchIgNav', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // jp.infragistics.com/navigation is gone: Japanese builds render a snapshot instead.
  it('makes no request for Japanese and returns no markup', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const nav = await fetchIgNav('jp');

    expect(fetch).not.toHaveBeenCalled();
    expect(nav).toEqual({ headerHtml: '', uiFooterHtml: '', footerHtml: '', prefetched: false });
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/igChrome\(\{ snapshot \}\)/);
  });
});
