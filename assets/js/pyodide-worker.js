// Runs Python in a background thread of the browser so long-running code never freezes the page.
// Python is Pyodide 0.26.4 (CPython 3.12 compiled to WebAssembly), bundled in assets/pyodide/.
// If the bundled copy is missing or fails, it falls back to the jsDelivr CDN.
const SOURCES = [
  new URL('../pyodide/', self.location.href).href,
  'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
];
let py = null, t0 = 0;
const SHIM = `
import asyncio
async def __aio_run(coro, debug=None):
    loop = asyncio.get_running_loop()
    if debug:
        loop.set_debug(True)
    before = set(asyncio.all_tasks())
    try:
        return await asyncio.ensure_future(coro)
    finally:
        pending = [t for t in asyncio.all_tasks() if t not in before and not t.done()]
        for t in pending:
            t.cancel()
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)
        if debug:
            loop.set_debug(False)
`;
const el = () => (performance.now() - t0) / 1000;
async function boot() {
  const tried = [];
  for (const url of SOURCES) {
    const local = new URL(url).origin === self.location.origin;
    try {
      if (typeof loadPyodide === 'undefined') importScripts(url + 'pyodide.js');
      postMessage({ type: 'status', s: local ? 'Starting Python (bundled copy)…' : 'Downloading Python from the CDN (about 14 MB)…' });
      return [await loadPyodide({ indexURL: url }), local];
    } catch (e) {
      tried.push(`${local ? 'Bundled copy' : 'CDN'} (${url}): ${e && e.message || e}`);
    }
  }
  throw new Error('Could not load Python from any source:\n' + tried.join('\n'));
}
const ready = (async () => {
  const [p, local] = await boot();
  py = p;
  py.setStdout({ batched: s => postMessage({ type: 'out', s, t: el() }) });
  py.setStderr({ batched: s => postMessage({ type: 'err', s, t: el() }) });
  await py.runPythonAsync(SHIM);
  postMessage({ type: 'ready', local });
})().catch(e => postMessage({ type: 'fail', s: String(e && e.message || e) }));
onmessage = async (ev) => {
  await ready;
  if (!py) return;
  const g = py.globals.get('dict')();
  g.set('__name__', '__main__');
  g.set('__aio_run', py.globals.get('__aio_run'));
  const code = ev.data.code.replace(/\basyncio\.run\(/g, 'await __aio_run(');
  t0 = performance.now();
  try {
    await py.runPythonAsync(code, { globals: g });
  } catch (err) {
    const all = String(err && err.message || err).split('\n').filter(l => l.trim());
    const i = all.findIndex(l => l.includes('"<exec>"'));
    const msg = 'Traceback (most recent call last):\n' + (i >= 0 ? all.slice(i) : all.slice(-3)).filter(l => !l.includes('__aio_run')).join('\n');
    postMessage({ type: 'err', s: msg, t: el() });
  }
  postMessage({ type: 'done', t: el() });
  g.destroy();
};
