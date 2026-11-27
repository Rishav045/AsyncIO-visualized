// AsyncIO, visualized: timeline lab
{
const TL = {kind:'io', tasks:[1, 2], strat:'tasks', limit:2};
const STRATS = [
  ['sync', 'Plain synchronous code', 'fetch_data(1); fetch_data(2)'],
  ['direct', 'Await each coroutine directly', 'await fetch_data(1); await fetch_data(2)'],
  ['tasks', 'Tasks: create_task, gather or TaskGroup', 'TaskGroup + tg.create_task(...)'],
  ['sem', 'Tasks with a Semaphore limit', 'async with semaphore:'],
  ['block', 'Tasks, but time.sleep inside', 'blocking call in async def'],
  ['threads', 'asyncio.to_thread', 'to_thread(blocking_func, arg)'],
  ['procs', 'Process pool', 'ProcessPoolExecutor(max_workers=n)']];
$('#tl-strat').innerHTML = STRATS.map(([v, a, b]) => `<label><input type="radio" name="tls" value="${v}" ${v === TL.strat ? 'checked' : ''}><span>${a}<small class="mono">${esc(b)}</small></span></label>`).join('');
function tlRender() {
  $('#tl-tasks').innerHTML = TL.tasks.map((d, i) => `<div class="trow"><span>Task ${i + 1}</span><button data-i="${i}" data-d="-0.5" aria-label="Shorter">−</button><output>${fmt(d)} s</output><button data-i="${i}" data-d="0.5" aria-label="Longer">+</button><button data-x="${i}" aria-label="Remove task ${i + 1}" ${TL.tasks.length < 2 ? 'disabled' : ''}>×</button></div>`).join('');
  document.querySelectorAll('#tl-kind button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === TL.kind));
  $('#tl-limitbox').style.display = TL.strat === 'sem' || TL.strat === 'procs' ? '' : 'none';
  $('#tl-limitv').textContent = TL.limit;
  const sum = TL.tasks.reduce((a, b) => a + b, 0), cpu = TL.kind === 'cpu';
  const seq = () => { let s = 0; return TL.tasks.map(d => { const b = {start:s, end:s + d}; s += d; return b; }); };
  const all = () => TL.tasks.map(d => ({start:0, end:d}));
  const slots = n => { const free = Array(n).fill(0); return TL.tasks.map(d => { const k = free.indexOf(Math.min(...free)); const b = {start:free[k], end:free[k] + d}; free[k] = b.end; return b; }); };
  let bars, why, code;
  const S = TL.strat, n = TL.limit;
  if (S === 'sync') { bars = seq(); why = 'One thing after another. The program sits idle during every wait, so the total is the sum of all tasks.'; }
  else if (S === 'direct') { bars = seq(); why = 'Awaiting a coroutine object schedules it and runs it to completion before the next line runs. Same as synchronous code.'; }
  else if (S === 'block') { bars = seq(); why = cpu ? 'CPU work never awaits, and neither does time.sleep. Either way one task holds the loop until it finishes.' : 'time.sleep (or requests.get) never hands control back, so each task freezes the loop until it finishes. Tasks alone do not help.'; }
  else if (cpu && S !== 'procs') { bars = seq(); why = S === 'threads' ? 'Python threads take turns holding the GIL, so pure-Python CPU work gets no speed-up. Corey saw processing go from 10.49 s to 10.63 s with threads.' : 'CPU work never reaches an await, so asyncio has nothing to overlap. Each task holds the single thread until it is done.'; }
  else if (S === 'tasks') { bars = all(); why = 'Every task is scheduled before main() awaits, so all the waits overlap. The total is the longest single task.'; }
  else if (S === 'threads') { bars = all(); why = 'Each blocking call waits in its own thread while the loop stays free. Use this when no async library exists. Threads add a little start-up overhead.'; }
  else if (S === 'sem') { bars = slots(n); why = `The semaphore lets ${n} task${n > 1 ? 's' : ''} in at a time. The rest wait at async with until a slot frees up. Slower than no limit, but kind to your machine and to other people's servers.`; }
  else { bars = slots(n); why = cpu ? `${n} worker process${n > 1 ? 'es' : ''} run${n > 1 ? '' : 's'} the calculations truly in parallel, each on its own CPU core. Corey's processing fell from 10.5 s to 3.25 s this way. Set max_workers to your CPU count.` : `Processes work for IO too, but they cost more to start. For waiting on IO, prefer asyncio or threads.`; }
  const total = Math.max(...bars.map(b => b.end));
  const T = sum;
  $('#tl-total').textContent = `${fmt(total)} s`;
  $('#tl-sub').textContent = total < sum - 1e-9 ? `instead of ${fmt(sum)} s sequentially, ${(sum / total).toFixed(1)}× faster` : `same as running them one by one (${fmt(sum)} s)`;
  $('#tl-gantt').innerHTML = bars.map((b, i) => `<div class="grow"><span class="nm">Task ${i + 1}</span><div class="track"><i class="${cpu ? 'cpu' : ''}" style="left:${b.start / T * 100}%;width:${(b.end - b.start) / T * 100}%"></i></div></div>`).join('') +
    `<div class="axis"><span></span><div>${Array.from({length: Math.floor(T) + 1}, (_, k) => k).filter(k => T <= 12 || k % 2 === 0).map(k => `<span style="left:${k / T * 100}%">${k}</span>`).join('')}</div></div>`;
  $('#tl-why').textContent = why;
  const call = cpu ? 'crunch' : 'fetch_data';
  code = {sync:`for d in durations:\n    ${call}(d)`, direct:`for d in durations:\n    await ${call}(d)`, tasks:`async with asyncio.TaskGroup() as tg:\n    for d in durations:\n        tg.create_task(${call}(d))`, sem:`sem = asyncio.Semaphore(${n})\n\nasync def limited(d):\n    async with sem:\n        return await ${call}(d)`, block:`async def ${call}(d):\n    time.sleep(d)  # blocks the loop`, threads:`async with asyncio.TaskGroup() as tg:\n    for d in durations:\n        tg.create_task(asyncio.to_thread(${call}, d))`, procs:`loop = asyncio.get_running_loop()\nwith ProcessPoolExecutor(max_workers=${n}) as pool:\n    futs = [loop.run_in_executor(pool, ${call}, d) for d in durations]\n    results = await asyncio.gather(*futs)`}[S];
  $('#tl-code').textContent = code;
}
$('#tl-tasks').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.x !== undefined) TL.tasks.splice(+b.dataset.x, 1); else { const i = +b.dataset.i; TL.tasks[i] = Math.min(5, Math.max(.5, TL.tasks[i] + +b.dataset.d)); } tlRender(); });
$('#tl-add').onclick = () => { if (TL.tasks.length < 8) TL.tasks.push(1); tlRender(); };
document.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { TL.tasks = b.dataset.preset === 'corey' ? [1, 2] : [2, 1, 3, 1.5, 2, 1, 2.5, 1]; tlRender(); });
$('#tl-kind').onclick = ev => { const b = ev.target.closest('button'); if (b) { TL.kind = b.dataset.v; tlRender(); } };
$('#tl-strat').onchange = ev => { TL.strat = ev.target.value; tlRender(); };
$('#tl-limit').oninput = ev => { TL.limit = +ev.target.value; tlRender(); };

tlRender();
}
