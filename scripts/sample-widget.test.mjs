import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import ts from 'typescript';

// Exercise the real widget in a DOM, replacing only browser component registration
// and the asynchronous syntax highlighter. No sample iframe or CDN is loaded.
const transpile = (file) =>
  ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
const script = transpile('../src/scripts/sample-widget.ts');
// The widget's one source import, which has only a type import of its own.
const platformsModule = { exports: {} };
new Function('module', 'exports', transpile('../src/lib/ultimate-ui-platforms.ts'))(
  platformsModule,
  platformsModule.exports,
);

for (const platform of ['winui', 'uno', 'uno-platform']) {
  test(`${platform} loads Uno source JSON and preserves named supporting tabs`, async () => {
    const base = 'https://staging.infragistics.com/uno-wasm-demos';
    const route = 'charts/data-chart/overview';
    const files = [
      { fileName: 'data.json', fileExtension: 'json', content: '{"data":[]}' },
      {
        fileName: 'Sample.xaml',
        fileExtension: 'xaml',
        content: '<UserControl x:Class="Original.Sample" />',
      },
      {
        fileName: 'Sample.xaml.cs',
        fileExtension: 'cs',
        content: '// </script><script>window.injected=true</script>',
      },
      {
        fileName: 'Data.cs',
        fileExtension: 'cs',
        content: 'namespace Original; public class Data {}',
      },
    ].map((file) => ({ ...file, fileHeader: file.fileExtension, isMain: true }));
    const dom = new JSDOM(
      `<div id="sample" class="igd-code-view" data-platform="${platform}"
      data-demos-base-url="${base}" data-iframe-src="${base}/${route}"
      data-github-src="samples/${route}"><igc-tabs></igc-tabs></div>`,
      {
        url: 'https://jp.staging.infragistics.com/products/uno-platform/',
        runScripts: 'outside-only',
        pretendToBeVisual: true,
      },
    );
    try {
      const requests = [];
      const eagerLangs = [];
      const lazyLoads = [];
      const context = dom.getInternalVMContext();
      context.exports = {};
      context.require = (name) => {
        if (name === 'igniteui-webcomponents') return new Proxy({}, { get: () => () => {} });
        if (name === './icon-registry' || name.endsWith('?raw')) return {};
        if (name === './copy-status') return { announceCopyStatus() {}, clearCopyStatus() {} };
        if (name === '../lib/ultimate-ui-platforms') return platformsModule.exports;
        if (name === '../code-theme') return { igCodeTheme: { name: 'ig-dark' } };
        if (name === 'shiki')
          return {
            createHighlighter: async ({ langs }) => {
              eagerLangs.push(...langs);
              return {
                getLoadedLanguages: () => [...langs, ...lazyLoads],
                getLoadedThemes: () => ['ig-dark'],
                loadLanguage: async (lang) => {
                  lazyLoads.push(lang);
                },
                codeToHtml: (text) => {
                  const pre = dom.window.document.createElement('pre');
                  const code = dom.window.document.createElement('code');
                  code.textContent = text;
                  pre.append(code);
                  return pre.outerHTML;
                },
              };
            },
          };
        throw new Error(`Unexpected dependency: ${name}`);
      };
      context.fetch = async (url, options) => {
        requests.push({ url, options });
        return { ok: true, json: async () => ({ sampleFiles: files }) };
      };
      context.requestIdleCallback = (callback) => callback();
      vm.runInContext(script, context);
      context.exports.initSampleWidgets();
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(requests.length, 1);
      assert.equal(requests[0].url, `${base}/code-viewer/${route}.json`);
      assert.equal(requests[0].options.credentials, 'omit');
      const tabs = [...dom.window.document.querySelectorAll('igc-tab')];
      assert.deepEqual(
        tabs.map((tab) => tab.getAttribute('label')),
        ['Sample.xaml', 'Sample.xaml.cs', 'Data.cs', 'data.json'],
      );
      for (const tab of tabs) {
        assert.equal(
          tab.querySelector('code').textContent,
          files.find((file) => file.fileName === tab.getAttribute('label')).content,
        );
      }
      assert.equal(dom.window.injected, undefined);
      assert.equal(
        dom.window.document.querySelectorAll('script, .stackblitz-btn, .codesandbox-btn').length,
        0,
      );
      assert.equal(
        dom.window.document.querySelector('.igd-full-screen-btn').getAttribute('href'),
        `${base}/${route}`,
      );
      assert.ok(dom.window.document.querySelector('.igd-code-view__footer-actions'));
      // XAML highlights as XML, and both grammars only load once a tab needs them.
      assert.deepEqual(
        eagerLangs.filter((lang) => ['xml', 'json'].includes(lang)),
        [],
      );
      assert.deepEqual([...lazyLoads].sort(), ['json', 'xml']);
    } finally {
      dom.window.close();
    }
  });
}

// What Sample.astro renders for chrome="demo" showThemePicker: no tabs, so the
// widget must still load the iframe and build the footer from `data-chrome`.
test('chrome="demo" loads the iframe and moves only the theme picker into the footer', async () => {
  const base = 'https://demo.example.com';
  const route = 'inputs/radio/interaction-state';
  const dom = new JSDOM(
    `<div id="cw-demo" class="igd-code-view igd-code-view--demo" data-platform="react"
      data-demos-base-url="${base}" data-iframe-src="${base}/${route}"
      data-github-src="${route}" data-chrome="demo">
      <div class="igd-code-view__inner">
        <div class="igd-sample-container loading" aria-busy="true">
          <div class="igd-sample-frame"><iframe data-src="${base}/${route}" aria-hidden="true"></iframe></div>
        </div>
      </div>
      <div class="igd-sample-theming" hidden><div class="igd-theming" data-theme="bootstrap"></div></div>
    </div>`,
    { url: 'https://www.infragistics.com/', runScripts: 'outside-only', pretendToBeVisual: true },
  );
  try {
    const requests = [];
    const context = dom.getInternalVMContext();
    context.exports = {};
    context.require = (name) => {
      if (name === 'igniteui-webcomponents') return new Proxy({}, { get: () => () => {} });
      if (name === './icon-registry' || name.endsWith('?raw')) return {};
      if (name === './copy-status') return { announceCopyStatus() {}, clearCopyStatus() {} };
      if (name === '../lib/ultimate-ui-platforms') return platformsModule.exports;
      if (name === '../code-theme') return { igCodeTheme: { name: 'ig-dark' } };
      if (name === 'shiki') return { createHighlighter: async () => ({}) };
      throw new Error(`Unexpected dependency: ${name}`);
    };
    context.fetch = async (url) => {
      requests.push(url);
      return { ok: true, json: async () => ({}) };
    };
    context.requestIdleCallback = (callback) => callback();
    vm.runInContext(script, context);
    context.exports.initSampleWidgets();
    // The first widget on the page enqueues its iframe on the next animation frame.
    await new Promise((resolve) => dom.window.requestAnimationFrame(() => resolve()));

    const doc = dom.window.document;
    assert.equal(doc.querySelector('iframe').getAttribute('src'), `${base}/${route}`);
    const footer = doc.querySelector('.igd-code-view__footer-actions');
    assert.ok(footer, 'the footer renders');
    assert.equal(footer.querySelector('.igd-sample-theming')?.hidden, false);
    assert.equal(doc.querySelectorAll('igc-tab, .stackblitz-btn, .igd-full-screen-btn').length, 0);
    assert.deepEqual(requests, [], 'no code-viewer fetch');
  } finally {
    dom.window.close();
  }
});

// In its own tab a sample browser gets no theme message, so "Open in full
// screen" carries the picker's selection as query parameters and follows it.
test('the full-screen link carries the theme picker selection', async () => {
  const base = 'https://demo.example.com/react-demos';
  const route = 'grids/grid/overview';
  const dom = new JSDOM(
    `<div id="cw-theme" class="igd-code-view" data-platform="react"
      data-demos-base-url="${base}" data-iframe-src="${base}/${route}">
      <igc-tabs></igc-tabs>
      <div class="igd-sample-container loading" aria-busy="true">
        <div class="igd-sample-frame"><iframe data-src="${base}/${route}" aria-hidden="true"></iframe></div>
      </div>
      <div class="igd-sample-theming" hidden>
        <div class="igd-theming" data-theme="bootstrap" data-mode="system" data-resolved-mode="light"></div>
      </div>
    </div>`,
    { url: 'https://www.infragistics.com/', runScripts: 'outside-only', pretendToBeVisual: true },
  );
  try {
    const context = dom.getInternalVMContext();
    context.exports = {};
    context.require = (name) => {
      if (name === 'igniteui-webcomponents') return new Proxy({}, { get: () => () => {} });
      if (name === './icon-registry' || name.endsWith('?raw')) return {};
      if (name === './copy-status') return { announceCopyStatus() {}, clearCopyStatus() {} };
      if (name === '../lib/ultimate-ui-platforms') return platformsModule.exports;
      if (name === '../code-theme') return { igCodeTheme: { name: 'ig-dark' } };
      if (name === 'shiki') return { createHighlighter: async () => ({}) };
      throw new Error(`Unexpected dependency: ${name}`);
    };
    context.fetch = async () => ({ ok: true, json: async () => ({ sampleFiles: [] }) });
    context.requestIdleCallback = (callback) => callback();
    vm.runInContext(script, context);
    context.exports.initSampleWidgets();
    await new Promise((resolve) => setImmediate(resolve));

    const doc = dom.window.document;
    const href = () => doc.querySelector('.igd-full-screen-btn').getAttribute('href');
    // The resolved mode, as the embedded demo gets it.
    assert.equal(href(), `${base}/${route}?igd-theme=bootstrap&igd-mode=light`);

    const picker = doc.querySelector('.igd-theming');
    picker.dispatchEvent(
      new dom.window.CustomEvent('igd-theme-change', {
        detail: { theme: 'material', mode: 'dark', modePreference: 'dark' },
        bubbles: true,
      }),
    );
    assert.equal(href(), `${base}/${route}?igd-theme=material&igd-mode=dark`);

    // On load the widget posts the picker's current selection, and the link follows it.
    picker.dataset.theme = 'indigo';
    picker.dataset.resolvedMode = 'light';
    doc.querySelector('iframe').dispatchEvent(new dom.window.Event('load'));
    assert.equal(href(), `${base}/${route}?igd-theme=indigo&igd-mode=light`);
  } finally {
    dom.window.close();
  }
});

// A same-origin fitContent demo whose page fills the iframe (html, body
// { height: 100% }) and that also posts its own height. Measuring its body
// only echoes the iframe height back, so once the demo reports, a later
// ResizeObserver tick must not overwrite the reported height. A page that
// does not report is measured directly, including one the iframe navigates
// to after a reporting demo.
const fitScenarios = {
  reports: 'that reports its size keeps the reported height',
  direct: 'without reports is measured directly',
  navigates: 'is measured directly again after navigating away from a reporting demo',
};
for (const [scenario, title] of Object.entries(fitScenarios)) {
  test(`fitContent same-origin demo ${title}`, async () => {
    const dom = new JSDOM(
      `<div class="igd-sample-container igd-sample-container--fit-content" data-fit-content="true">
        <div class="igd-sample-frame"><iframe style="width: 100%; height: 50px;"></iframe></div>
      </div>`,
      {
        url: 'https://staging.example.com/products/docs/',
        runScripts: 'outside-only',
        pretendToBeVisual: true,
      },
    );
    try {
      const observers = [];
      const context = dom.getInternalVMContext();
      context.exports = {};
      context.require = (name) => {
        if (name === 'igniteui-webcomponents') return new Proxy({}, { get: () => () => {} });
        if (name === './icon-registry' || name.endsWith('?raw')) return {};
        if (name === './copy-status') return { announceCopyStatus() {}, clearCopyStatus() {} };
        if (name === '../lib/ultimate-ui-platforms') return platformsModule.exports;
        if (name === '../code-theme') return { igCodeTheme: { name: 'ig-dark' } };
        if (name === 'shiki') return { createHighlighter: async () => ({}) };
        throw new Error(`Unexpected dependency: ${name}`);
      };
      context.ResizeObserver = class {
        constructor(callback) {
          this.callback = callback;
          observers.push(this);
        }
        observe() {}
        disconnect() {}
      };
      context.requestIdleCallback = (callback) => callback();
      vm.runInContext(script, context);
      context.exports.initSampleWidgets();

      const iframe = dom.window.document.querySelector('iframe');
      let inner = iframe.contentDocument;
      // The demo page fills the iframe: every direct measurement is the
      // iframe's current (stale) height, never the demo's.
      const measureAs = (get) => {
        for (const [el, prop] of [
          [inner.documentElement, 'offsetHeight'],
          [inner.body, 'offsetHeight'],
          [inner.body, 'scrollHeight'],
        ])
          Object.defineProperty(el, prop, { get, configurable: true });
      };
      measureAs(() => parseFloat(iframe.style.height));
      iframe.dispatchEvent(new dom.window.Event('load'));
      assert.equal(observers.length, 1, 'the same-origin body is observed');

      const report = (height) =>
        dom.window.dispatchEvent(
          new dom.window.MessageEvent('message', {
            data: { type: 'igd-sample-height', height },
            source: iframe.contentWindow,
          }),
        );

      if (scenario === 'reports') {
        const stale = iframe.style.height;
        report(1224);
        assert.equal(iframe.style.height, '1224px');
        // The ResizeObserver tick that raced the report: the echo it would
        // write is the height before the report.
        measureAs(() => parseFloat(stale));
        observers[0].callback();
        assert.equal(iframe.style.height, '1224px', 'a stale echo does not cut the demo off');
      } else if (scenario === 'direct') {
        measureAs(() => 421);
        observers[0].callback();
        assert.equal(iframe.style.height, '421px');
      } else {
        report(1224);
        assert.equal(iframe.style.height, '1224px');
        // The iframe navigates to a same-origin page that never reports.
        const loaded = new Promise((resolve) =>
          iframe.addEventListener('load', resolve, { once: true }),
        );
        iframe.setAttribute('src', 'about:blank');
        await loaded;
        assert.notEqual(iframe.contentDocument, inner, 'the iframe has a new document');
        inner = iframe.contentDocument;
        measureAs(() => 421);
        observers.at(-1).callback();
        assert.equal(iframe.style.height, '421px', 'the new page is measured, not frozen');
      }
    } finally {
      dom.window.close();
    }
  });
}

// Loads the widget over a centered bare sample and returns the DOM and its parts.
const setupCenteredSample = (resizable = false) => {
  const dom = new JSDOM(
    `<div class="igd-sample-container" data-justify="center" data-valign="center" data-spacing="md"
      ${resizable ? 'data-resizable="true"' : ''}>
      <div class="igd-sample-frame"><iframe style="width: 65%; height: 50px;"></iframe>
        ${resizable ? '<div class="igd-sample-resize-handle" aria-hidden="true"></div>' : ''}
      </div>
    </div>`,
    {
      url: 'https://staging.example.com/products/docs/',
      runScripts: 'outside-only',
      pretendToBeVisual: true,
    },
  );
  const context = dom.getInternalVMContext();
  context.exports = {};
  context.require = (name) => {
    if (name === 'igniteui-webcomponents') return new Proxy({}, { get: () => () => {} });
    if (name === './icon-registry' || name.endsWith('?raw')) return {};
    if (name === './copy-status') return { announceCopyStatus() {}, clearCopyStatus() {} };
    if (name === '../lib/ultimate-ui-platforms') return platformsModule.exports;
    if (name === '../code-theme') return { igCodeTheme: { name: 'ig-dark' } };
    if (name === 'shiki') return { createHighlighter: async () => ({}) };
    throw new Error(`Unexpected dependency: ${name}`);
  };
  context.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  context.requestIdleCallback = (callback) => callback();
  vm.runInContext(script, context);
  context.exports.initSampleWidgets();
  const doc = dom.window.document;
  return {
    dom,
    container: doc.querySelector('.igd-sample-container'),
    frame: doc.querySelector('.igd-sample-frame'),
    iframe: doc.querySelector('iframe'),
  };
};

// Builds a bubbling pointerdown or click with the window's own event classes.
const pointerEventOf = (window, type, init = {}) => {
  const EventClass = type === 'pointerdown' ? window.PointerEvent : window.MouseEvent;
  return new EventClass(type, { bubbles: true, composed: true, ...init });
};

for (const type of ['click', 'pointerdown']) {
  test(`forwards a ${type} on the empty sample area to a same-origin demo`, () => {
    const { dom, container, iframe } = setupCenteredSample();
    try {
      const inner = iframe.contentDocument;
      const received = [];
      inner.addEventListener(type, (event) => received.push(event));
      container.dispatchEvent(pointerEventOf(dom.window, type));
      assert.equal(received.length, 1, 'the demo document receives one event');
      assert.equal(received[0].type, type);
      assert.equal(received[0].target, inner.documentElement);
    } finally {
      dom.window.close();
    }
  });
}

test('does not forward a click on the frame or the resize handle', () => {
  const { dom, frame, iframe } = setupCenteredSample(true);
  try {
    const received = [];
    iframe.contentDocument.addEventListener('click', (event) => received.push(event));
    frame.dispatchEvent(pointerEventOf(dom.window, 'click'));
    frame
      .querySelector('.igd-sample-resize-handle')
      .dispatchEvent(pointerEventOf(dom.window, 'click'));
    assert.equal(received.length, 0, 'the demo document receives nothing');
  } finally {
    dom.window.close();
  }
});

test('keeps the pressed button on a forwarded pointerdown', () => {
  const { dom, container, iframe } = setupCenteredSample();
  try {
    const received = [];
    iframe.contentDocument.addEventListener('pointerdown', (event) => received.push(event));
    container.dispatchEvent(pointerEventOf(dom.window, 'pointerdown', { button: 2, buttons: 2 }));
    assert.equal(received.length, 1);
    assert.equal(received[0].button, 2);
    assert.equal(received[0].buttons, 2);
  } finally {
    dom.window.close();
  }
});

const crossOriginDocuments = {
  'that has no document': () => null,
  'whose document throws': (window) => {
    throw new window.DOMException('Blocked a frame', 'SecurityError');
  },
};
for (const [title, contentDocument] of Object.entries(crossOriginDocuments)) {
  test(`ignores a click on the empty area of a cross-origin sample ${title}`, () => {
    const { dom, container, iframe } = setupCenteredSample();
    try {
      const errors = [];
      dom.window.addEventListener('error', (event) => errors.push(event.message));
      Object.defineProperty(iframe, 'contentDocument', { get: () => contentDocument(dom.window) });
      container.dispatchEvent(pointerEventOf(dom.window, 'click'));
      assert.deepEqual(errors, [], 'the listener raises no error');
    } finally {
      dom.window.close();
    }
  });
}

// ─── Loading hand-off ───────────────────────────────────────────────────────────

const DEMO_ORIGIN = 'https://demo.example.com';

// `count` chrome="demo" widgets as Sample.astro renders them, so no code-viewer
// fetch is involved. Resolves once the first iframe has started loading and
// the rest wait in the serial queue. Timers are collected, not run.
async function renderLoadingWidgets(count) {
  const widgets = Array.from(
    { length: count },
    (_, i) => `<div id="cw-${i}" class="igd-code-view igd-code-view--demo" data-platform="blazor"
      data-demos-base-url="${DEMO_ORIGIN}" data-iframe-src="${DEMO_ORIGIN}/sample-${i}" data-chrome="demo">
      <div class="igd-code-view__inner">
        <div class="igd-sample-container loading" aria-busy="true">
          <div class="igd-sample-frame"><iframe data-src="${DEMO_ORIGIN}/sample-${i}" aria-hidden="true"></iframe></div>
        </div>
      </div>
    </div>`,
  );
  const dom = new JSDOM(widgets.join(''), {
    url: 'https://www.infragistics.com/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const timers = [];
  const warnings = [];
  const context = dom.getInternalVMContext();
  context.exports = {};
  context.require = (name) => {
    if (name === 'igniteui-webcomponents') return new Proxy({}, { get: () => () => {} });
    if (name === './icon-registry' || name.endsWith('?raw')) return {};
    if (name === './copy-status') return { announceCopyStatus() {}, clearCopyStatus() {} };
    if (name === '../lib/ultimate-ui-platforms') return platformsModule.exports;
    if (name === 'shiki') return { createHighlighter: async () => ({}) };
    if (name === '../code-theme') return {};
    throw new Error(`Unexpected dependency: ${name}`);
  };
  context.setTimeout = (callback, ms) => timers.push({ callback, ms });
  context.console = { ...console, warn: (message) => warnings.push(message) };
  // Widgets after the first enqueue their iframe once they scroll into view;
  // here they all are, on the same animation frame as the first.
  context.IntersectionObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {
      dom.window.requestAnimationFrame(() => this.callback([{ isIntersecting: true }]));
    }
    disconnect() {}
  };
  vm.runInContext(script, context);
  context.exports.initSampleWidgets();
  await new Promise((resolve) => dom.window.requestAnimationFrame(() => resolve()));

  const iframes = [...dom.window.document.querySelectorAll('iframe')];
  // The type of each message the widget posts back into each demo.
  const posted = iframes.map((iframe) => {
    const messages = [];
    iframe.contentWindow.postMessage = (data, targetOrigin) =>
      messages.push({ type: data.type, targetOrigin });
    return messages;
  });
  const postFromDemo = (iframe, data) =>
    dom.window.dispatchEvent(
      new dom.window.MessageEvent('message', {
        data,
        origin: DEMO_ORIGIN,
        source: iframe.contentWindow,
      }),
    );
  const fireLoad = (iframe) => iframe.dispatchEvent(new dom.window.Event('load'));
  return { dom, iframes, posted, postFromDemo, fireLoad, timers, warnings };
}

function assertLoading(iframe, loading) {
  const pane = iframe.closest('.igd-sample-container');
  assert.equal(pane.classList.contains('loading'), loading, 'loading class');
  assert.equal(pane.getAttribute('aria-busy'), loading ? 'true' : null, 'aria-busy');
  assert.equal(iframe.getAttribute('aria-hidden'), loading ? 'true' : null, 'aria-hidden');
}

test('a demo that never posts igd-sample-pending loses the indicator on load, as before', async () => {
  const { dom, iframes, posted, postFromDemo, fireLoad, timers } = await renderLoadingWidgets(1);
  try {
    const [iframe] = iframes;
    assert.equal(iframe.getAttribute('src'), `${DEMO_ORIGIN}/sample-0`);
    fireLoad(iframe);
    assertLoading(iframe, false);
    assert.deepEqual(timers, []);

    // Announced once the indicator is already gone: no answer, so the demo keeps its own.
    postFromDemo(iframe, { type: 'igd-sample-pending' });
    assert.deepEqual(posted[0], []);
    assertLoading(iframe, false);
  } finally {
    dom.window.close();
  }
});

test('a demo that posts igd-sample-pending keeps the indicator past load until igd-sample-ready', async () => {
  const { dom, iframes, posted, postFromDemo, fireLoad, timers, warnings } =
    await renderLoadingWidgets(2);
  try {
    const [first, second] = iframes;
    assert.equal(second.getAttribute('src'), null, 'the second demo waits in the queue');

    postFromDemo(first, { type: 'igd-sample-pending' });
    assert.deepEqual(posted[0], [{ type: 'igd-sample-pending-ack', targetOrigin: DEMO_ORIGIN }]);

    fireLoad(first);
    assertLoading(first, true);
    assert.equal(
      second.getAttribute('src'),
      `${DEMO_ORIGIN}/sample-1`,
      'the queue moves on at load, not at ready',
    );

    // Only the demo in that iframe can end its loading state.
    postFromDemo(second, { type: 'igd-sample-ready' });
    assertLoading(first, true);

    postFromDemo(first, { type: 'igd-sample-ready' });
    assertLoading(first, false);

    // The fallback that was waiting for `ready` does nothing now.
    assert.equal(timers.length, 1);
    timers[0].callback();
    assert.deepEqual(posted[0], [{ type: 'igd-sample-pending-ack', targetOrigin: DEMO_ORIGIN }]);
    assert.deepEqual(warnings, []);
  } finally {
    dom.window.close();
  }
});

test('a pending demo that never posts igd-sample-ready is released to show its own indicator', async () => {
  const { dom, iframes, posted, postFromDemo, fireLoad, timers, warnings } =
    await renderLoadingWidgets(1);
  try {
    const [iframe] = iframes;
    postFromDemo(iframe, { type: 'igd-sample-pending' });
    fireLoad(iframe);
    assertLoading(iframe, true);

    assert.equal(timers.length, 1);
    assert.ok(timers[0].ms >= 10_000 && timers[0].ms <= 15_000, `fallback after ${timers[0].ms}ms`);
    timers[0].callback();
    assertLoading(iframe, false);
    assert.deepEqual(posted[0], [
      { type: 'igd-sample-pending-ack', targetOrigin: DEMO_ORIGIN },
      { type: 'igd-sample-pending-release', targetOrigin: DEMO_ORIGIN },
    ]);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /igd-sample-ready/);
  } finally {
    dom.window.close();
  }
});
