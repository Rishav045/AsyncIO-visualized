// AsyncIO, visualized: best practices (two order labs + practice cards)
{
// ---------- Gantt helper: rows of [start, end, class] segments on a fixed scale ----------
function gantt(rows, T) {
  const bars = rows.map(r => `<div class="grow"><span class="nm">${esc(r.name)}</span><div class="track">${
    r.seg.map(([a, b, c]) => `<i class="${c}" style="left:${a / T * 100}%;width:${(b - a) / T * 100}%"></i>`).join('')}</div></div>`).join('');
  const ticks = Array.from({length: T + 1}, (_, k) => k).filter(k => T <= 8 || k % 2 === 0 || k === T);
  return bars + `<div class="axis"><span></span><div>${ticks.map(k => `<span style="left:${k / T * 100}%">${k} s</span>`).join('')}</div></div>`;
}

function segLab(id, scenarios, T) {
  let cur = Object.keys(scenarios)[0];
  const render = () => {
    const s = scenarios[cur];
    document.querySelectorAll(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === cur));
    $(`#${id}-total`).textContent = s.total;
    $(`#${id}-sub`).textContent = s.sub;
    $(`#${id}-gantt`).innerHTML = gantt(s.rows, T);
    $(`#${id}-why`).textContent = s.why;
    $(`#${id}-code`).textContent = s.code;
  };
  $('#' + id).onclick = ev => { const b = ev.target.closest('button'); if (b) { cur = b.dataset.v; render(); } };
  render();
}

// ---------- Lab A: task order and dependencies ----------
segLab('oa', {
  late: {
    total: '13 s', sub: 'task3 starts only when main reaches its line',
    rows: [
      {name: 'task1 (10 s)', seg: [[0, 10, '']]},
      {name: 'task2 (5 s)', seg: [[0, 5, '']]},
      {name: 'task3 (3 s)', seg: [[0, 10, 'idle'], [10, 13, '']]}],
    why: 'main pauses at await task1 for 10 s. task2 finishes at 5 s with nobody waiting. Only after the prints does main create task3, which then runs alone: 10 + 3 = 13 s.',
    code: `task1 = asyncio.create_task(fetch_data(10))  # t=0
task2 = asyncio.create_task(fetch_data(5))   # t=0

result1 = await task1   # main pauses until t=10
result2 = await task2   # already done
print(result1, result2)

task3 = asyncio.create_task(fetch_data(3))   # t=10: only now
result3 = await task3   # t=13`},
  early: {
    total: '10 s', sub: 'all three overlap; total = the longest task',
    rows: [
      {name: 'task1 (10 s)', seg: [[0, 10, '']]},
      {name: 'task2 (5 s)', seg: [[0, 5, '']]},
      {name: 'task3 (3 s)', seg: [[0, 3, '']]}],
    why: "task3 doesn't need the first two results, so create it with them. All three are registered at t=0 and their waits overlap.",
    code: `task1 = asyncio.create_task(fetch_data(10))
task2 = asyncio.create_task(fetch_data(5))
task3 = asyncio.create_task(fetch_data(3))   # t=0 too

r1, r2, r3 = await asyncio.gather(task1, task2, task3)  # ~10 s`},
  rev: {
    total: '10 s', sub: 'same total: creation order barely matters for IO',
    rows: [
      {name: 'task3 (3 s)', seg: [[0, 3, '']]},
      {name: 'task2 (5 s)', seg: [[0, 5, '']]},
      {name: 'task1 (10 s)', seg: [[0, 10, '']]}],
    why: 'FIFO decides only who starts first. Each task runs microseconds before its first await, so all three are waiting from t≈0 whatever the order.',
    code: `# Both take ~10 s
await asyncio.gather(fetch_data(10), fetch_data(5), fetch_data(3))
await asyncio.gather(fetch_data(3), fetch_data(5), fetch_data(10))`}
}, 13);

// ---------- Lab B: CPU work before the first await ----------
segLab('ob', {
  heavy: {
    total: 'io done at 4 s', sub: 'a 1-second job took 4 s',
    rows: [
      {name: 'heavy()', seg: [[0, 3, 'cpu'], [3, 4, '']]},
      {name: 'io()', seg: [[0, 3, 'block'], [3, 4, '']]}],
    why: "heavy runs first and crunches for 3 s with no await, so io can't even start until 3 s.",
    code: `async def heavy():
    crunch(3)                # blocks the loop for 3 s
    await asyncio.sleep(1)

await asyncio.gather(heavy(), io())`},
  io: {
    total: 'io done at ~3 s', sub: 'io started earlier but still waited',
    rows: [
      {name: 'io()', seg: [[0, 1, ''], [1, 3, 'block']]},
      {name: 'heavy()', seg: [[0, 3, 'cpu'], [3, 4, '']]}],
    why: "io starts its 1 s sleep first. Its timer fires at 1 s, but the loop is stuck inside crunch and can't resume it until 3 s. Reordering is not the fix.",
    code: `await asyncio.gather(io(), heavy())`},
  thread: {
    total: 'io done at 1 s', sub: 'the loop stays free; order no longer matters',
    rows: [
      {name: 'heavy()', seg: [[0, 3, 'thread'], [3, 4, '']]},
      {name: 'io()', seg: [[0, 1, '']]}],
    why: 'crunch runs in a worker thread. The await hands control back to the loop at once, so io finishes on time. heavy still ends at 4 s.',
    code: `async def heavy():
    await asyncio.to_thread(crunch, 3)   # off the loop
    await asyncio.sleep(1)

# real CPU parallelism: a process
loop = asyncio.get_running_loop()
with ProcessPoolExecutor() as pool:
    await loop.run_in_executor(pool, crunch, 3)`}
}, 4);

// ---------- Practice cards ----------
const ASYNC = [
 ['one-run', 'One entry point', 'Call asyncio.run(main()) once, at the top. Never call asyncio.run() or loop.run_until_complete() inside async code.',
`if __name__ == "__main__":
    asyncio.run(main())`],
 ['no-block', 'Never block the loop', 'Every slow step needs an await on a truly async call, or an executor. Debug mode logs any callback holding the loop over 100 ms.',
`await asyncio.sleep(1)                        # not time.sleep(1)
await client.get(url)                         # httpx, not requests
await asyncio.to_thread(s3.upload_file, ...)  # boto3 is blocking

# find hidden blocking
asyncio.run(main(), debug=True)   # or PYTHONASYNCIODEBUG=1`],
 ['taskgroup', 'Prefer TaskGroup (3.11+)', "No task outlives the block. A failure cancels the siblings and raises an ExceptionGroup (handle it with except*). Use gather(return_exceptions=True) when you want every result despite failures.",
`async with asyncio.TaskGroup() as tg:
    t1 = tg.create_task(fetch(1))
    t2 = tg.create_task(fetch(2))
print(t1.result(), t2.result())`],
 ['refs', 'Keep references to background tasks', 'The loop holds only a weak reference, so an unreferenced task can be garbage-collected mid-run.',
`background = set()
t = asyncio.create_task(send_metrics())
background.add(t)
t.add_done_callback(background.discard)`],
 ['limit', 'Limit concurrency', '50,000 requests at once means rate limits, exhausted sockets and memory spikes. For LLM APIs, size it to your RPM and TPM limits.',
`sem = asyncio.Semaphore(20)

async def limited(url):
    async with sem:
        return await client.get(url)`],
 ['queue', 'Bounded queue for streams', 'A fixed set of workers plus maxsize gives backpressure: a fast producer waits instead of filling memory.',
`q = asyncio.Queue(maxsize=100)

async def worker():
    while True:
        item = await q.get()
        try:
            await process(item)
        finally:
            q.task_done()

async with asyncio.TaskGroup() as tg:
    workers = [tg.create_task(worker()) for _ in range(10)]
    async for item in source():
        await q.put(item)       # waits when full
    await q.join()
    for w in workers:
        w.cancel()`],
 ['timeout', 'Timeouts on every external call', 'A call with no timeout can hang forever, holding its connection and semaphore slot. Set client connect and read timeouts too.',
`async with asyncio.timeout(5):     # 3.11+
    data = await client.get(url)`],
 ['cancel', 'Handle cancellation correctly', "CancelledError is a BaseException, so except Exception won't catch it, but bare except: will. Clean up and re-raise. Use asyncio.shield() only for short critical sections.",
`try:
    await work()
except asyncio.CancelledError:
    await cleanup()
    raise                   # never swallow it`],
 ['retry', 'Retry with backoff and jitter', 'Retry only idempotent operations and transient errors (429, 503, timeouts), never 400s. tenacity and backoff do this for you.',
`for attempt in range(5):
    try:
        return await call()
    except TransientError:
        await asyncio.sleep(min(30, 2 ** attempt) + random.random())
raise`],
 ['reuse', 'Reuse clients and pools', 'Create one HTTP client or DB pool at startup and share it. A client per request throws away keep-alive and TLS setup.',
`async with httpx.AsyncClient(
    limits=httpx.Limits(max_connections=50), timeout=10
) as client:
    ...`],
 ['races', 'Races still happen between awaits', 'One thread does not mean no races: any await lets another task change shared state. asyncio.Lock is not thread-safe; use threading.Lock across threads.',
`lock = asyncio.Lock()
async with lock:
    value = cache.get(k)
    if value is None:
        value = await load(k)
        cache[k] = value`],
 ['shutdown', 'Graceful shutdown and observability', 'On SIGTERM: stop new work, drain with a deadline, cancel the rest, close clients (FastAPI lifespan events). Name tasks, use contextvars for request IDs, watch event-loop lag.',
`t = asyncio.create_task(job(), name="fetch-user-42")

for coro in asyncio.as_completed(tasks):   # results as they finish
    print(await coro)

# from another thread
asyncio.run_coroutine_threadsafe(coro, loop)`]];

const POOLS = [
 ['threads', 'ThreadPoolExecutor', 'For blocking IO libraries, SDKs with no async version (boto3), file IO and C code that releases the GIL. Default size is min(32, cpu_count + 4). Guard shared state with threading.Lock.',
`result = await asyncio.to_thread(blocking_fn, arg)

# resize the loop's default executor
loop.set_default_executor(ThreadPoolExecutor(max_workers=50))`],
 ['processes', 'ProcessPoolExecutor', 'For pure-Python CPU work that costs much more than starting a process and pickling its data. Create the pool once; load models once per worker with initializer; recycle leaky workers with max_tasks_per_child (3.11+).',
`def init_worker():
    global model
    model = load_model()        # once per worker

def predict(x):
    return model(x)

if __name__ == "__main__":      # needed with spawn/forkserver
    with ProcessPoolExecutor(max_workers=4, initializer=init_worker,
                             max_tasks_per_child=1000) as pool:
        results = list(pool.map(predict, inputs, chunksize=64))`],
 ['pickle', 'Keep process messages small', 'Arguments and results are pickled. Send paths or IDs, not 2 GB DataFrames. Batch with chunksize. Only module-level functions can be sent: no lambdas or nested functions.',
`from multiprocessing import shared_memory
shm = shared_memory.SharedMemory(create=True, size=arr.nbytes)
# pass shm.name to workers, not the array`],
 ['start', 'Start method and worker count', "fork can deadlock if the parent has threads. Linux defaults to forkserver from 3.14; macOS and Windows use spawn, so write code that works under spawn. In containers os.cpu_count() may report host cores.",
`n = os.process_cpu_count() or 1     # 3.13+
with ProcessPoolExecutor(max_workers=n) as pool:
    ...`],
 ['conn', 'Connection pools', "One DB pool per process, sized below the database's max_connections divided by app instances. Always return connections with async with, so a leak can't drain the pool.",
`pool = await asyncpg.create_pool(dsn, min_size=2, max_size=10)
async with pool.acquire() as conn:
    rows = await conn.fetch("SELECT ...")`]];

const card = ([id, t, w, c]) => `<article class="card" id="bp-${id}"><h3>${esc(t)}</h3><p>${esc(w)}</p><pre class="out">${esc(c)}</pre></article>`;
$('#bp-async').innerHTML = ASYNC.map(card).join('');
$('#bp-pools').innerHTML = POOLS.map(card).join('');

const ANTI = [
 ['no-block', 'time.sleep, requests or blocking SDKs inside async def'],
 ['refs', 'Fire-and-forget tasks with no saved reference or error handling'],
 ['limit', 'Unbounded gather over thousands of items, no semaphore'],
 ['timeout', 'External calls with no timeout'],
 ['cancel', 'Swallowing CancelledError'],
 ['reuse', 'A new HTTP client or DB connection per request'],
 ['processes', 'A new process pool per call, or huge objects sent to it'],
 ['threads', 'Threads for pure-Python CPU work, expecting a speedup'],
 ['races', 'Assuming one thread means no races'],
 ['shutdown', 'No graceful shutdown, so in-flight work is lost on deploys']];
$('#bp-anti').innerHTML = ANTI.map(([id, t], i) => `<a class="card" href="#bp-${id}"><small>${i + 1}</small><span>${esc(t)}</span></a>`).join('');
}
