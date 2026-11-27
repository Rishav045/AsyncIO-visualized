// AsyncIO, visualized: pick a tool
{
const DS = {d1:'io', d2:'yes', d3:'few'};
function dRender() {
  ['d1', 'd2', 'd3'].forEach(k => document.querySelectorAll('#' + k + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === DS[k])));
  $('#d2box').style.display = DS.d1 === 'io' ? '' : 'none';
  const many = DS.d3 === 'many';
  let h, p, c;
  if (DS.d1 === 'unsure') { h = 'Profile it first'; p = 'Let a profiler tell you. In Scalene, a lot of system time means waiting on IO; a lot of Python time means CPU work. Corey used this to find that downloads were IO-bound and image processing was CPU-bound.'; c = 'pip install scalene\n\n# Scalene 1.x (used in the video)\npython -m scalene --html --outfile profile.html script.py\n\n# Scalene 2.x\nscalene run script.py\nscalene view --html'; }
  else if (DS.d1 === 'cpu') { h = 'Use processes'; p = 'CPU work never waits, so asyncio and threads cannot overlap it. Spread it across cores with a process pool and await the results.' + (many ? ' Cap the pool at your CPU count.' : ''); c = `loop = asyncio.get_running_loop()\nwith ProcessPoolExecutor(${many ? 'max_workers=os.cpu_count()' : ''}) as pool:\n    futures = [loop.run_in_executor(pool, crunch, x) for x in items]\n    results = await asyncio.gather(*futures, return_exceptions=True)`; }
  else if (DS.d2 === 'yes') { h = 'Use asyncio'; p = 'Native async libraries let one thread juggle every wait. Share one client and run the jobs in a TaskGroup.' + (many ? ' With many jobs, add a Semaphore so you are not hammering the server.' : ''); c = many ? `sem = asyncio.Semaphore(4)\n\nasync def get(client, url):\n    async with sem:\n        r = await client.get(url)\n        return r.content\n\nasync with httpx.AsyncClient() as client:\n    async with asyncio.TaskGroup() as tg:\n        tasks = [tg.create_task(get(client, u)) for u in urls]` : `async with httpx.AsyncClient() as client:\n    async with asyncio.TaskGroup() as tg:\n        tasks = [tg.create_task(client.get(u)) for u in urls]\npages = [t.result() for t in tasks]`; }
  else { h = 'Use threads via asyncio'; p = 'A blocking library would freeze the loop. Hand each call to a thread with asyncio.to_thread, passing the function and its arguments separately.' + (many ? ' With many jobs, add a Semaphore around each call.' : ''); c = `async with asyncio.TaskGroup() as tg:\n    tasks = [\n        tg.create_task(asyncio.to_thread(requests.get, url, timeout=10))\n        for url in urls\n    ]`; }
  $('#verdict').innerHTML = `<h3>${esc(h)}</h3><p style="margin:0">${esc(p)}</p><pre class="mono">${esc(c)}</pre>`;
}
['d1', 'd2', 'd3'].forEach(k => $('#' + k).onclick = ev => { const b = ev.target.closest('button'); if (b) { DS[k] = b.dataset.v; dRender(); } });

dRender();
}
