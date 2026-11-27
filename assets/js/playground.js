// AsyncIO, visualized: playground (runs Python via Pyodide in a Web Worker)
{
const PRE_SLUGS = ["create-task", "sync", "await-coroutines", "await-order", "blocking", "gather-taskgroup", "errors", "semaphore", "forgot-await"];
const PRE = [
 ['Example 3: create_task (2 s)', `import asyncio
import time


async def fetch_data(param):
    print(f"Do something with {param}...")
    await asyncio.sleep(param)
    print(f"Done with {param}")
    return f"Result of {param}"


async def main():
    task1 = asyncio.create_task(fetch_data(1))
    task2 = asyncio.create_task(fetch_data(2))
    result1 = await task1
    print("Task 1 fully completed")
    result2 = await task2
    print("Task 2 fully completed")
    return [result1, result2]


t1 = time.perf_counter()

results = asyncio.run(main())
print(results)

t2 = time.perf_counter()
print(f"Finished in {t2 - t1:.2f} seconds")
`],
 ['Example 1: synchronous (3 s)', `import time


def fetch_data(param):
    print(f"Do something with {param}...")
    time.sleep(param)
    print(f"Done with {param}")
    return f"Result of {param}"


def main():
    result1 = fetch_data(1)
    print("Fetch 1 fully completed")
    result2 = fetch_data(2)
    print("Fetch 2 fully completed")
    return [result1, result2]


t1 = time.perf_counter()

results = main()
print(results)

t2 = time.perf_counter()
print(f"Finished in {t2 - t1:.2f} seconds")
`],
 ['Example 2: awaiting coroutines (3 s)', null],
 ['Example 4: await order (2 s)', null],
 ['Example 5: blocking time.sleep (3 s)', null],
 ['Example 7: gather and TaskGroup (8 s)', `import asyncio
import time


async def fetch_data(param):
    await asyncio.sleep(param)
    return f"Result of {param}"


async def main():
    # Create Tasks Manually
    task1 = asyncio.create_task(fetch_data(1))
    task2 = asyncio.create_task(fetch_data(2))
    result1 = await task1
    result2 = await task2
    print(f"Task 1 and 2 awaited results: {[result1, result2]}")

    # Gather Coroutines
    coroutines = [fetch_data(i) for i in range(1, 3)]
    results = await asyncio.gather(*coroutines, return_exceptions=True)
    print(f"Coroutine Results: {results}")

    # Gather Tasks
    tasks = [asyncio.create_task(fetch_data(i)) for i in range(1, 3)]
    results = await asyncio.gather(*tasks)
    print(f"Task Results: {results}")

    # Task Group
    async with asyncio.TaskGroup() as tg:
        results = [tg.create_task(fetch_data(i)) for i in range(1, 3)]
        # All tasks are awaited when the context manager exits.
    print(f"Task Group Results: {[result.result() for result in results]}")

    return "Main Coroutine Done"


t1 = time.perf_counter()

results = asyncio.run(main())
print(results)

t2 = time.perf_counter()
print(f"Finished in {t2 - t1:.2f} seconds")
`],
 ['Errors: gather vs TaskGroup', `import asyncio


async def fetch_data(param):
    await asyncio.sleep(param)
    if param == 2:
        raise ValueError(f"Failed on {param}")
    return f"Result of {param}"


async def main():
    # 1. gather with return_exceptions=True: every task finishes, errors come back as values
    results = await asyncio.gather(*(fetch_data(i) for i in range(1, 4)), return_exceptions=True)
    print(f"gather(return_exceptions=True): {results}")

    # 2. gather with the default (False): the first exception is raised, other results are lost
    try:
        await asyncio.gather(*(fetch_data(i) for i in range(1, 4)))
    except ValueError as e:
        print(f"gather(default): raised {e!r}")

    # 3. TaskGroup: first failure cancels the rest, errors arrive as an ExceptionGroup
    try:
        async with asyncio.TaskGroup() as tg:
            tasks = [tg.create_task(fetch_data(i)) for i in range(1, 4)]
    except* ValueError as eg:
        print(f"TaskGroup: {eg.exceptions!r}")
        print(f"Task 3 cancelled? {tasks[2].cancelled()}")


asyncio.run(main())
`],
 ['Semaphore: 6 downloads, 2 at a time (3 s)', `import asyncio
import time


async def download(n, sem):
    async with sem:
        print(f"Start download {n}")
        await asyncio.sleep(1)
        print(f"Finished download {n}")


async def main():
    sem = asyncio.Semaphore(2)
    async with asyncio.TaskGroup() as tg:
        for n in range(1, 7):
            tg.create_task(download(n, sem))


t1 = time.perf_counter()
asyncio.run(main())
print(f"Finished in {time.perf_counter() - t1:.2f} seconds")
`],
 ['Pitfall: forgot to await', `import asyncio


async def fetch_data(param):
    print(f"Do something with {param}...")
    await asyncio.sleep(param)
    print(f"Done with {param}")
    return f"Result of {param}"


async def main():
    task1 = asyncio.create_task(fetch_data(1))
    task2 = asyncio.create_task(fetch_data(2))
    result1 = task1  # forgot await
    print("Task 1 fully completed")
    result2 = task2  # forgot await
    print("Task 2 fully completed")
    return [result1, result2]


results = asyncio.run(main())
print(results)
`]];
const base3 = PRE[0][1];
PRE[2][1] = base3.replace('task1 = asyncio.create_task(fetch_data(1))', 'task1 = fetch_data(1)  # Could be awaited directly').replace('task2 = asyncio.create_task(fetch_data(2))', 'task2 = fetch_data(2)  # Could be awaited directly');
PRE[3][1] = base3.replace('    result1 = await task1\n    print("Task 1 fully completed")\n    result2 = await task2\n    print("Task 2 fully completed")', '    result2 = await task2\n    print("Task 2 fully completed")\n    result1 = await task1\n    print("Task 1 fully completed")');
PRE[4][1] = base3.replace('await asyncio.sleep(param)', 'time.sleep(param)');
const ed = $('#pg-code'), pout = $('#pg-out');
$('#pg-preset').innerHTML = PRE.map((p, i) => `<option value="${i}">${esc(p[0])}</option>`).join('');
const setCode = i => { ed.value = PRE[i][1]; $('#pg-preset').value = i; };
const fromHash = () => Math.max(0, PRE_SLUGS.indexOf(location.hash.slice(1)));
setCode(fromHash());
window.addEventListener('hashchange', () => setCode(fromHash()));
$('#pg-preset').onchange = ev => { setCode(+ev.target.value); history.replaceState(null, '', '#' + PRE_SLUGS[+ev.target.value]); };
$('#pg-reset').onclick = () => setCode(+$('#pg-preset').value);
ed.addEventListener('keydown', ev => {
  if (ev.key === 'Tab' && !ev.shiftKey) { ev.preventDefault(); ed.setRangeText('    ', ed.selectionStart, ed.selectionEnd, 'end'); }
  if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); runCode(); }
});
let worker = null, wready = false, lines = [], busy = false;
const pstat = s => { $('#pg-status').textContent = s; };
function drawOut(final) {
  pout.innerHTML = lines.length ? lines.map(l => `<span class="${l.e ? 'e' : ''}"><span class="t">${l.t.toFixed(2)}s</span>${esc(l.s)}</span>`).join('\n') : (final ? '<span class="t">(no output)</span>' : '');
  pout.scrollTop = pout.scrollHeight;
  const T = Math.max(1, ...lines.map(l => l.t));
  const marks = []; let prevT = -1;
  lines.forEach(l => { if (Math.abs(l.t - prevT) > 0.02) { marks.push(l); prevT = l.t; } });
  $('#pg-strip').innerHTML = marks.map(l => `<i class="${l.e ? 'e' : ''}" style="left:${l.t / T * 100}%"></i>`).join('') + [0, T].map(x => `<span style="left:${x / T * 100}%">${x.toFixed(1)} s</span>`).join('');
}
let loadTimer = null;
const done = () => { busy = false; $('#pg-run').disabled = false; $('#pg-stop').disabled = true; };
const failed = (why, detail) => {
  clearTimeout(loadTimer);
  pstat(why);
  lines = [{t: 0, e: true, s: detail}];
  drawOut(true);
  done();
};
const HELP = '\n\nThings to check:\n' +
  '- Open the site from a web server (python serve.py, or your Vercel / GitHub Pages link), not by double-clicking the file.\n' +
  '- Make sure the assets/pyodide folder was uploaded or copied with the rest of the site.\n' +
  '- If you rely on the CDN fallback, some networks block cdn.jsdelivr.net: try another network.';
function makeWorker() {
  // Python (Pyodide) runs in a Web Worker so long-running code never freezes the page.
  let w;
  try { w = new Worker('assets/js/pyodide-worker.js'); }
  catch (e) { failed('The browser blocked the Python runner.', `Could not start the Python worker: ${e.message || e}` + HELP); return null; }
  wready = false;
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => { if (!wready) pstat('Still loading after 45 s. Usually a slow or filtered network. Keep waiting, or press Stop and then Run to retry.'); }, 45000);
  w.onmessage = ({data: m}) => {
    if (m.type === 'status') pstat(m.s);
    else if (m.type === 'ready') { wready = true; clearTimeout(loadTimer); pstat(m.local ? 'Python ready. Running…' : 'Python ready (loaded from the CDN). Running…'); }
    else if (m.type === 'fail') { failed('Python could not load. Details are in the output panel.', m.s + HELP); w.terminate(); worker = null; }
    else if (m.type === 'out' || m.type === 'err') { lines.push({t:m.t, s:m.s, e:m.type === 'err'}); drawOut(false); }
    else if (m.type === 'done') { done(); $('#pg-time').textContent = `ran for ${m.t.toFixed(2)} s`; pstat('Done. Edit the code and run it again.'); drawOut(true); }
  };
  w.onerror = e => { e.preventDefault(); failed('Python could not load. Details are in the output panel.', `Worker error: ${e.message || 'the worker script could not be loaded'}` + HELP); w.terminate(); worker = null; };
  return w;
}
function runCode() {
  if (busy) return;
  busy = true; lines = []; drawOut(false); $('#pg-time').textContent = '';
  if (!worker) worker = makeWorker();
  if (!worker) return;
  pstat(wready ? 'Running…' : 'Loading Python… (first run takes a few seconds)');
  pout.innerHTML = '<span class="t">Running…</span>';
  $('#pg-run').disabled = true; $('#pg-stop').disabled = false;
  worker.postMessage({code: ed.value});
}
$('#pg-run').onclick = runCode;
$('#pg-stop').onclick = () => { clearTimeout(loadTimer); if (worker) worker.terminate(); worker = null; wready = false; busy = false; $('#pg-run').disabled = false; $('#pg-stop').disabled = true; pstat('Stopped. Python will reload on the next run.'); lines.push({t: lines.length ? lines.at(-1).t : 0, s:'[stopped]', e:true}); drawOut(true); };
}
