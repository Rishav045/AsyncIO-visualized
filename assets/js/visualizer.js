// AsyncIO, visualized: event loop visualizer (example programs, simulator, UI)
{
const PG_SLUG = ["sync", "await-coroutines", "create-task", "await-order", "blocking", null, "gather-taskgroup"];

/* ---------- example programs ---------- */

const FETCH = (n, mode) => [
  {k:'print', at:'Do something', out:`Do something with ${n}...`},
  mode === 'block' ? {k:'bsleep', at:'time.sleep(param)', d:n} : {k:'asleep', at:'await asyncio.sleep(param)', d:n},
  {k:'print', at:'Done with', out:`Done with ${n}`},
  {k:'ret', at:'return f"Result', val:`'Result of ${n}'`}
];
const FETCHQ = n => [{k:'asleep', at:'await asyncio.sleep(param)', d:n}, {k:'ret', at:'return f"Result', val:`'Result of ${n}'`}];
const asyncFetch = `import asyncio


async def fetch_data(param):
    print(f"Do something with {param}...")
    await asyncio.sleep(param)
    print(f"Done with {param}")
    return f"Result of {param}"
`;
const RES = "['Result of 1', 'Result of 2']";
const EX = [
 {tab:'Sync baseline', lede:'Plain functions, no event loop. Each <code>time.sleep</code> makes the whole program wait, so 1 s + 2 s = <strong>3 seconds</strong>.', sync:true, final:RES,
  anchors:{top:'results = main()', main:'def main', fetch:'def fetch_data'},
  code:`import time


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


results = main()
print(results)`,
  main:[
   {k:'noop', at:'result1 = fetch_data(1)', say:'main() calls fetch_data(1) like any normal function, and waits right here until it returns.'},
   {k:'print', fn:'fetch', reset:true, at:'Do something', out:'Do something with 1...'},
   {k:'bsleep', fn:'fetch', at:'time.sleep(param)', d:1},
   {k:'print', fn:'fetch', at:'Done with', out:'Done with 1'},
   {k:'noop', fn:'fetch', at:'return f"Result', say:"fetch_data(1) returns 'Result of 1' to main()."},
   {k:'print', at:'"Fetch 1 fully completed"', out:'Fetch 1 fully completed'},
   {k:'noop', at:'result2 = fetch_data(2)', say:'Only now does main() call fetch_data(2). Nothing overlapped.'},
   {k:'print', fn:'fetch', reset:true, at:'Do something', out:'Do something with 2...'},
   {k:'bsleep', fn:'fetch', at:'time.sleep(param)', d:2},
   {k:'print', fn:'fetch', at:'Done with', out:'Done with 2'},
   {k:'noop', fn:'fetch', at:'return f"Result', say:"fetch_data(2) returns 'Result of 2' to main()."},
   {k:'print', at:'"Fetch 2 fully completed"', out:'Fetch 2 fully completed'},
   {k:'ret', at:'return [result1, result2]'}]},
 {tab:'Await coroutines', lede:'The common mistake. Everything is <code>async</code>, but awaiting coroutine objects directly schedules them one at a time, so it still takes <strong>3 seconds</strong>.', final:RES,
  anchors:{top:'results = asyncio.run', main:'async def main', fetch:'async def fetch_data'},
  code: asyncFetch + `

async def main():
    task1 = fetch_data(1)  # Could be awaited directly
    task2 = fetch_data(2)  # Could be awaited directly
    result1 = await task1
    print("Task 1 fully completed")
    result2 = await task2
    print("Task 2 fully completed")
    return [result1, result2]


results = asyncio.run(main())
print(results)`,
  main:[
   {k:'coro', at:'task1 = fetch_data(1)', def:'fetch', arg:1, bind:'task1', say:'Calling fetch_data(1) only creates a coroutine object. Despite the name, task1 is not a Task: nothing is scheduled and nothing runs.'},
   {k:'coro', at:'task2 = fetch_data(2)', def:'fetch', arg:2, bind:'task2'},
   {k:'await', at:'result1 = await task1', ref:'task1', say:'Awaiting a coroutine object schedules it and waits for it to finish, in one go. Only this one thing is on the loop.'},
   {k:'print', at:'"Task 1 fully completed"', out:'Task 1 fully completed'},
   {k:'await', at:'result2 = await task2', ref:'task2', say:'Only now is fetch_data(2) scheduled. Its 2 seconds start after fetch_data(1) has already finished.'},
   {k:'print', at:'"Task 2 fully completed"', out:'Task 2 fully completed'},
   {k:'ret', at:'return [result1, result2]'}]},
 {tab:'create_task', lede:'The fix. <code>asyncio.create_task()</code> schedules both before the first <code>await</code>, so their sleeps overlap: <strong>2 seconds</strong>, the length of the longest task.', final:RES,
  anchors:{top:'results = asyncio.run', main:'async def main', fetch:'async def fetch_data'},
  code: asyncFetch + `

async def main():
    task1 = asyncio.create_task(fetch_data(1))
    task2 = asyncio.create_task(fetch_data(2))
    result1 = await task1
    print("Task 1 fully completed")
    result2 = await task2
    print("Task 2 fully completed")
    return [result1, result2]


results = asyncio.run(main())
print(results)`,
  main:[
   {k:'task', at:'task1 = asyncio.create_task', def:'fetch', arg:1, bind:'task1'},
   {k:'task', at:'task2 = asyncio.create_task', def:'fetch', arg:2, bind:'task2', say:'task2 joins the ready queue behind task1. Both are scheduled, and neither has started.'},
   {k:'await', at:'result1 = await task1', ref:'task1'},
   {k:'print', at:'"Task 1 fully completed"', out:'Task 1 fully completed'},
   {k:'await', at:'result2 = await task2', ref:'task2', say:'task2 is already sleeping in the background, so main() only has to wait for the rest of its 2 seconds.'},
   {k:'print', at:'"Task 2 fully completed"', out:'Task 2 fully completed'},
   {k:'ret', at:'return [result1, result2]'}]},
 {tab:'Await order', lede:'Awaiting task2 first does not make it run first. The loop runs whatever is ready; <code>await</code> only decides when <code>main()</code> may continue. Still <strong>2 seconds</strong>.', final:RES,
  anchors:{top:'results = asyncio.run', main:'async def main', fetch:'async def fetch_data'},
  code: asyncFetch + `

async def main():
    task1 = asyncio.create_task(fetch_data(1))
    task2 = asyncio.create_task(fetch_data(2))
    result2 = await task2
    print("Task 2 fully completed")
    result1 = await task1
    print("Task 1 fully completed")
    return [result1, result2]


results = asyncio.run(main())
print(results)`,
  main:[
   {k:'task', at:'task1 = asyncio.create_task', def:'fetch', arg:1, bind:'task1'},
   {k:'task', at:'task2 = asyncio.create_task', def:'fetch', arg:2, bind:'task2'},
   {k:'await', at:'result2 = await task2', ref:'task2', say:'main() waits for task2 this time. But the queue is first in, first out, so task1 still runs first.'},
   {k:'print', at:'"Task 2 fully completed"', out:'Task 2 fully completed'},
   {k:'await', at:'result1 = await task1', ref:'task1', say:'task1 finished a second ago and its result was saved, so this await returns instantly.'},
   {k:'print', at:'"Task 1 fully completed"', out:'Task 1 fully completed'},
   {k:'ret', at:'return [result1, result2]'}]},
 {tab:'Blocking call', lede:'Same as create_task, but with <code>time.sleep</code> inside the coroutine. It never yields, so it freezes the whole loop: back to <strong>3 seconds</strong>.', final:RES, block:true,
  anchors:{top:'results = asyncio.run', main:'async def main', fetch:'async def fetch_data'},
  code: asyncFetch.replace('await asyncio.sleep(param)', 'time.sleep(param)').replace('import asyncio', 'import asyncio\nimport time') + `

async def main():
    task1 = asyncio.create_task(fetch_data(1))
    task2 = asyncio.create_task(fetch_data(2))
    result1 = await task1
    print("Task 1 fully completed")
    result2 = await task2
    print("Task 2 fully completed")
    return [result1, result2]


results = asyncio.run(main())
print(results)`,
  main:[
   {k:'task', at:'task1 = asyncio.create_task', def:'fetch', arg:1, bind:'task1'},
   {k:'task', at:'task2 = asyncio.create_task', def:'fetch', arg:2, bind:'task2'},
   {k:'await', at:'result1 = await task1', ref:'task1'},
   {k:'print', at:'"Task 1 fully completed"', out:'Task 1 fully completed'},
   {k:'await', at:'result2 = await task2', ref:'task2'},
   {k:'print', at:'"Task 2 fully completed"', out:'Task 2 fully completed'},
   {k:'ret', at:'return [result1, result2]'}]},
 {tab:'Threads & processes', lede:'When code can only block, hand it to a thread or a process and await the result. Each pair overlaps: 2 s of threads, then 2 s of processes, <strong>4 seconds</strong>.', final:RES,
  anchors:{top:'results = asyncio.run', main:'async def main', fetch:'def fetch_data'},
  code:`import asyncio
import time
from concurrent.futures import ProcessPoolExecutor


def fetch_data(param):
    print(f"Do something with {param}...", flush=True)
    time.sleep(param)
    print(f"Done with {param}", flush=True)
    return f"Result of {param}"


async def main():
    # Run in Threads
    task1 = asyncio.create_task(asyncio.to_thread(fetch_data, 1))
    task2 = asyncio.create_task(asyncio.to_thread(fetch_data, 2))
    result1 = await task1
    print("Thread 1 fully completed")
    result2 = await task2
    print("Thread 2 fully completed")

    # Run in Process Pool
    loop = asyncio.get_running_loop()

    with ProcessPoolExecutor() as executor:
        task1 = loop.run_in_executor(executor, fetch_data, 1)
        task2 = loop.run_in_executor(executor, fetch_data, 2)

        result1 = await task1
        print("Process 1 fully completed")
        result2 = await task2
        print("Process 2 fully completed")

    return [result1, result2]


if __name__ == "__main__":
    results = asyncio.run(main())
    print(results)`,
  main:[
   {k:'task', at:'task1 = asyncio.create_task(asyncio.to_thread', def:'thread', arg:1, bind:'task1', say:'asyncio.to_thread(fetch_data, 1) wraps the plain function. Note: the function and its argument are passed separately. create_task schedules the wrapper.'},
   {k:'task', at:'task2 = asyncio.create_task(asyncio.to_thread', def:'thread', arg:2, bind:'task2'},
   {k:'await', at:'result1 = await task1', ref:'task1'},
   {k:'print', at:'"Thread 1 fully completed"', out:'Thread 1 fully completed'},
   {k:'await', at:'result2 = await task2', ref:'task2'},
   {k:'print', at:'"Thread 2 fully completed"', out:'Thread 2 fully completed'},
   {k:'noop', at:'loop = asyncio.get_running_loop()', say:'run_in_executor is a method of the loop, so main() first gets the running loop.'},
   {k:'noop', at:'with ProcessPoolExecutor() as executor', say:'This opens a pool of worker processes. The if __name__ == "__main__" guard stops each new process re-running the script forever.'},
   {k:'submit', at:'task1 = loop.run_in_executor', arg:1, bind:'task1'},
   {k:'submit', at:'task2 = loop.run_in_executor', arg:2, bind:'task2'},
   {k:'await', at:'result1 = await task1', ref:'task1'},
   {k:'print', at:'"Process 1 fully completed"', out:'Process 1 fully completed'},
   {k:'await', at:'result2 = await task2', ref:'task2'},
   {k:'print', at:'"Process 2 fully completed"', out:'Process 2 fully completed'},
   {k:'ret', at:'return [result1, result2]'}]},
 {tab:'gather & TaskGroup', lede:'Four ways to run two tasks together: by hand, <code>gather</code> with coroutines, <code>gather</code> with tasks, and a <code>TaskGroup</code>. Each group takes 2 s, so <strong>8 seconds</strong> in all.', final:"Main Coroutine Done",
  anchors:{top:'results = asyncio.run', main:'async def main', fetch:'async def fetch_data'},
  code:`import asyncio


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


results = asyncio.run(main())
print(results)`,
  quiet:true,
  main:[
   {k:'task', at:'task1 = asyncio.create_task', def:'fetch', arg:1, bind:'task1'},
   {k:'task', at:'task2 = asyncio.create_task', def:'fetch', arg:2, bind:'task2'},
   {k:'await', at:'result1 = await task1', ref:'task1'},
   {k:'await', at:'result2 = await task2', ref:'task2'},
   {k:'print', at:'Task 1 and 2 awaited', out:`Task 1 and 2 awaited results: ${RES}`},
   {k:'coros', at:'coroutines = [fetch_data(i)', def:'fetch', items:[1,2], bind:'coroutines', say:'The list comprehension only creates two coroutine objects. Nothing is scheduled yet.'},
   {k:'gather', at:'await asyncio.gather(*coroutines', ref:'coroutines', say:'gather wraps each coroutine in a Task, schedules them all, and suspends main() until every one has finished. The * unpacks the list.'},
   {k:'print', at:'Coroutine Results', out:`Coroutine Results: ${RES}`},
   {k:'tasks', at:'tasks = [asyncio.create_task', def:'fetch', items:[1,2], bind:'tasks', say:'Here each create_task schedules its Task immediately, before gather is even called.'},
   {k:'gather', at:'await asyncio.gather(*tasks)', ref:'tasks'},
   {k:'print', at:'Task Results', out:`Task Results: ${RES}`},
   {k:'noop', at:'async with asyncio.TaskGroup() as tg', say:'Entering a TaskGroup, an async context manager. It will track every task created through tg.'},
   {k:'tasks', at:'results = [tg.create_task', def:'fetch', items:[1,2], bind:'tg tasks', say:'tg.create_task schedules each task right away. Notice there is no await anywhere in this block.'},
   {k:'gather', at:'# All tasks are awaited', ref:'tg tasks', tg:true, say:'Leaving the async with block is the await: the TaskGroup suspends main() until all its tasks finish. If one failed, it would cancel the rest.'},
   {k:'print', at:'Task Group Results', out:`Task Group Results: ${RES}`},
   {k:'ret', at:'return "Main Coroutine Done"'}]}
];
const DEFS = {
  fetch: (n, ex) => ex.quiet ? FETCHQ(n) : FETCH(n, ex.block ? 'block' : 'async'),
  thread: n => [{k:'offload', at:`asyncio.to_thread(fetch_data, ${n})`, d:n}, {k:'ret', at:`asyncio.to_thread(fetch_data, ${n})`, val:`'Result of ${n}'`}]
};

/* ---------- simulator ---------- */

function simulate(P) {
  const lines = P.code.split('\n');
  const find = (from, s) => { for (let i = Math.max(0, from); i < lines.length; i++) if (lines[i].includes(s)) return i; return lines.findIndex(l => l.includes(s)); };
  let t = 0, seq = 0, running = null, loop = P.sync ? 'none' : 'start', hl = null, done = false;
  const ents = [], queue = [], timers = [], out = [], vars = {}, snaps = [];
  const by = id => ents.find(e => e.id === id);
  const mk = o => { const e = Object.assign({id: ++seq, state:'ready', pc:0, cur:{}, line:-1, wait:null, result:null}, o); ents.push(e); return e; };
  const lineFor = (e, op) => {
    const fn = op.fn || e.fn;
    if (op.reset || e.cur[fn] === undefined) e.cur[fn] = find(0, (fn === e.fn && e.anchor) || P.anchors[fn] || fn);
    const i = find(e.cur[fn], op.at);
    if (i >= 0) e.cur[fn] = i + 1;
    return i;
  };
  const waitText = e => {
    if (!e.wait) return '';
    if (e.wait.type === 'timer') { const tm = timers.find(x => x.id === e.wait.id); return 'waiting on ' + tm.label; }
    return 'waiting for ' + e.wait.ids.map(id => by(id).name.split(':')[0]).filter((v, i, a) => a.indexOf(v) === i).join(', ');
  };
  const snap = say => snaps.push({t, loop, running, say, hl: hl && {...hl},
    queue: [...queue], out: out.slice(),
    ents: ents.map(e => ({id:e.id, name:e.name, kind:e.kind, state:e.state, line:e.line, wait:waitText(e), result:e.result})),
    timers: timers.map(x => ({...x}))});
  const addTimer = o => { const tm = Object.assign({id: timers.length + 1, start:t, end:t + o.d, done:false}, o); timers.push(tm); return tm; };
  const callName = (def, n) => def === 'thread' ? `to_thread(fetch_data, ${n})` : `fetch_data(${n})`;
  const wake = d => {
    const woke = [];
    ents.forEach(w => { if (w.wait && w.wait.type === 'ents' && w.wait.ids.includes(d.id) && w.wait.ids.every(id => by(id).state === 'done')) { w.state = 'ready'; w.wait = null; queue.push(w.id); woke.push(w.name); } });
    return woke;
  };
  const still = d => ents.some(w => w.wait && w.wait.type === 'ents' && w.wait.ids.includes(d.id));
  const rootName = 'main()';
  hl = {line: find(0, P.anchors.top), kind:'run'};
  const root = mk({name: rootName, kind: P.sync ? 'main' : 'task', fn:'main', ops:P.main});
  if (P.sync) { root.state = 'running'; running = root.id; snap('Python defines both functions, then calls main() like any normal function. There is no event loop here.'); }
  else { queue.push(root.id); loop = 'running'; snap('asyncio.run(main()) creates the event loop and puts main() on its ready queue as the first task.'); }

  const finish = () => {
    done = true; running = null;
    hl = {line: find(0, 'print(results)'), kind:'run'};
    if (!P.sync) loop = 'closed';
    out.push({t, s: P.final});
    snap(P.sync ? `main() returns after ${fmt(t)} s and print(results) shows what it returned.` : `main() returned, so asyncio.run() closes the loop and hands back its result. print(results) shows it. Total: ${fmt(t)} s.`);
  };

  const awaitIds = (e, ids, op) => {
    const tg = ids.map(by), sched = [];
    tg.forEach(x => { if (x.state === 'created') { x.state = 'ready'; x.kind = 'task'; queue.push(x.id); sched.push(x.name); } });
    const pend = tg.filter(x => x.state !== 'done');
    if (!pend.length) { snap(op.say || `${tg.map(x => x.name.split(':')[0]).join(', ')} already finished, so await hands back the saved result at once. ${e.name} keeps going.`); return; }
    e.state = 'waiting'; e.wait = {type:'ents', ids: pend.map(x => x.id)}; running = null;
    snap(op.say || (sched.length ? `Awaiting ${sched.join(', ')} schedules it and suspends ${e.name} until it finishes.` : `await suspends ${e.name} until ${pend.map(x => x.name.split(':')[0]).join(' and ')} ${pend.length > 1 ? 'are' : 'is'} done. The loop is free to run whatever is ready.`));
  };

  const exec = e => {
    const op = e.ops[e.pc++];
    const ln = op.at ? lineFor(e, op) : e.line;
    if (ln >= 0) e.line = ln;
    hl = {line: e.line, kind:'run'};
    const who = e.name;
    switch (op.k) {
      case 'print': out.push({t, s: op.out}); snap(op.say || `${who.split(':')[0]} prints "${op.out}".`); break;
      case 'noop': snap(op.say); break;
      case 'asleep': {
        const tm = addTimer({owner:e.id, kind:'sleep', label:`asyncio.sleep(${op.d})`, d:op.d});
        e.state = 'waiting'; e.wait = {type:'timer', id:tm.id}; running = null;
        snap(op.say || `await asyncio.sleep(${op.d}) starts a ${op.d} s timer in the background and suspends ${who.split(':')[0]}. Control goes back to the event loop.`);
        break; }
      case 'bsleep': {
        const tm = addTimer({owner:e.id, kind:'block', label:`time.sleep(${op.d})`, d:op.d});
        e.state = 'blocked'; if (!P.sync) loop = 'blocked'; hl.kind = 'blk';
        snap(P.sync ? `time.sleep(${op.d}) blocks. The program sits on this line for ${op.d} s and nothing else can happen.` : `time.sleep(${op.d}) is not awaitable, so it never hands control back. The whole event loop is stuck here for ${op.d} s, and no other task can run.`);
        t = tm.end; tm.done = true; e.state = 'running'; if (!P.sync) loop = 'running'; hl = {line:e.line, kind:'run'};
        snap(P.sync ? `${fmt(t)} s: the sleep finally ends and fetch_data carries on.` : `${fmt(t)} s: the sleep ends. Nothing needed waking, because ${who.split(':')[0]} never paused.`);
        break; }
      case 'task': {
        const c = mk({name:`${op.bind}: ${callName(op.def, op.arg)}`, kind:'task', fn:op.def, ops:DEFS[op.def](op.arg, P), anchor: op.def === 'thread' ? `asyncio.to_thread(fetch_data, ${op.arg})` : null});
        queue.push(c.id); vars[op.bind] = c.id;
        snap(op.say || `asyncio.create_task() wraps ${callName(op.def, op.arg)} in a Task and puts it on the ready queue. It won't start until main() pauses.`);
        break; }
      case 'coro': {
        const c = mk({name:`${op.bind}: ${callName(op.def, op.arg)}`, kind:'coro', state:'created', fn:op.def, ops:DEFS[op.def](op.arg, P)});
        vars[op.bind] = c.id;
        snap(op.say || `Calling ${callName(op.def, op.arg)} only creates another coroutine object. Still nothing scheduled.`);
        break; }
      case 'coros': case 'tasks': {
        vars[op.bind] = op.items.map((n, i) => {
          const c = mk({name:`${op.bind}[${i}]: ${callName(op.def, n)}`, kind: op.k === 'coros' ? 'coro' : 'task', state: op.k === 'coros' ? 'created' : 'ready', fn:op.def, ops:DEFS[op.def](n, P)});
          if (op.k === 'tasks') queue.push(c.id);
          return c.id; });
        snap(op.say);
        break; }
      case 'await': awaitIds(e, [vars[op.ref]], op); break;
      case 'gather': awaitIds(e, vars[op.ref], op); break;
      case 'offload': {
        const tm = addTimer({owner:e.id, kind:'thread', label:`thread: fetch_data(${op.d})`, d:op.d, endOut:`Done with ${op.d}`});
        out.push({t, s:`Do something with ${op.d}...`});
        e.state = 'waiting'; e.wait = {type:'timer', id:tm.id}; running = null;
        snap(`to_thread starts fetch_data(${op.d}) in a separate thread, which prints right away. This task suspends until the thread finishes, so the loop is free.`);
        break; }
      case 'submit': {
        const f = mk({name:`${op.bind}: Future (process)`, kind:'future', state:'waiting', ops:[]});
        const tm = addTimer({owner:f.id, kind:'process', label:`process: fetch_data(${op.arg})`, d:op.arg, endOut:`Done with ${op.arg}`, val:`'Result of ${op.arg}'`});
        f.wait = {type:'timer', id:tm.id}; vars[op.bind] = f.id;
        out.push({t, s:`Do something with ${op.arg}...`});
        snap(`run_in_executor sends fetch_data(${op.arg}) to a worker process straight away and returns a Future, not a Task. main() keeps going.`);
        break; }
      case 'ret': {
        e.state = 'done'; e.result = op.val || null; running = null;
        if (e.id === root.id) { finish(); return; }
        const woke = wake(e);
        snap(op.say || (woke.length ? `${who.split(':')[0]} returns ${op.val}. That completes it, which wakes ${woke.join(' and ')}: back on the ready queue.` : still(e) ? `${who.split(':')[0]} returns ${op.val}. main() is still waiting for the others, so it stays suspended.` : `${who.split(':')[0]} returns ${op.val}. Nobody is awaiting it yet, so the result is saved for later.`));
        break; }
    }
  };

  const fire = (tm, idle) => {
    tm.done = true; hl = null;
    const o = by(tm.owner);
    const lead = idle ? `Every task is waiting, so the loop sits idle. At ${fmt(t)} s ` : `At ${fmt(t)} s `;
    if (tm.kind === 'sleep') { o.state = 'ready'; o.wait = null; queue.push(o.id); snap(`${lead}the ${tm.label} timer finishes and wakes ${o.name.split(':')[0]}. It joins the back of the ready queue.`); }
    else if (tm.kind === 'thread') { out.push({t, s: tm.endOut}); o.state = 'ready'; o.wait = null; queue.push(o.id); snap(`${lead}the thread finishes and prints "${tm.endOut}". Its task wakes up and joins the ready queue.`); }
    else { out.push({t, s: tm.endOut}); o.state = 'done'; o.wait = null; o.result = tm.val; const woke = wake(o); snap(`${lead}the worker process finishes and prints "${tm.endOut}". Its Future is done${woke.length ? `, which wakes ${woke.join(' and ')}` : ''}.`); }
  };

  let guard = 0;
  while (!done && guard++ < 600) {
    if (running) { exec(by(running)); continue; }
    const due = timers.filter(x => !x.done && x.end <= t + 1e-9).sort((a, b) => a.end - b.end);
    if (due.length) { fire(due[0], false); continue; }
    if (queue.length) {
      const e = by(queue.shift());
      const fresh = e.pc === 0;
      e.state = 'running'; running = e.id; if (loop !== 'none') loop = 'running';
      if (fresh && e.line < 0) e.line = find(0, e.anchor || P.anchors[e.fn] || e.fn);
      hl = {line: e.line, kind:'run'};
      snap(fresh ? `The loop takes ${e.name.split(':')[0]} from the front of the ready queue and starts running ${e.name.includes(':') ? e.name.split(': ')[1] : 'it'} until its first await.` : `The loop takes ${e.name.split(':')[0]} from the ready queue. It resumes right after its await.`);
      continue;
    }
    const next = timers.filter(x => !x.done).sort((a, b) => a.end - b.end)[0];
    if (next) { loop = 'idle'; t = next.end; fire(next, true); continue; }
    break;
  }
  return {snaps, total: t, lines};
}

/* ---------- visualizer UI ---------- */

const hlPy = s => esc(s).replace(/(&quot;.*?&quot;|&#39;.*?&#39;|#.*$|\b(?:async|await|def|return|import|from|with|for|in|if|as)\b)/g, m => m.startsWith('#') ? `<span class="cm">${m}</span>` : (m.startsWith('&') ? `<span class="st">${m}</span>` : `<span class="kw">${m}</span>`));
let cur = 0, sim = null, idx = 0, timer = null;
const tabs = $('#extabs');
tabs.innerHTML = EX.map((x, i) => `<button role="tab" id="tab-${i}" aria-selected="${i === 0}"><b>Example ${i + 1}</b><span>${esc(x.tab)}</span></button>`).join('');
tabs.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) load(+b.id.split('-')[1]); });

function load(i) {
  cur = i; stop();
  sim = simulate(EX[i]); idx = 0;
  [...tabs.children].forEach((b, j) => b.setAttribute('aria-selected', j === i));
  const pg = PG_SLUG[i];
  $('#exlede').innerHTML = EX[i].lede + (pg ? ` <a class="runlink" href="playground.html#${pg}">Run it for real</a>` : ' Threads and processes need a real Python install, so this one has no playground version.');
  if (location.hash !== '#example-' + (i + 1)) history.replaceState(null, '', '#example-' + (i + 1));
  $('#code').innerHTML = sim.lines.map((l, n) => `<div class="ln" id="ln-${n}"><span class="no">${n + 1}</span><span class="tx">${hlPy(l) || ' '}</span><span class="tag"></span></div>`).join('');
  $('#gtotal').textContent = `${fmt(sim.total)} s in total`;
  render();
}

function chip(e, s) {
  const nm = esc(e.name.split(': ')[0]);
  const sub = e.name.includes(': ') ? esc(e.name.split(': ')[1]) : '';
  let detail = '';
  if (e.state === 'done') detail = e.result ? `returned ${esc(e.result)}` : 'finished';
  else if (e.state === 'created') detail = 'coroutine object, not scheduled';
  else if (e.state === 'waiting') detail = esc(e.wait);
  else if (e.state === 'blocked') detail = 'blocking everything';
  else if (e.state === 'running') detail = sub ? `running ${sub}` : 'running';
  else detail = sub || 'ready';
  return `<div class="chip ${e.kind === 'coro' ? 'coro' : ''} ${e.kind === 'future' ? 'future' : ''} ${e.state === 'done' ? 'done' : ''}"><b>${nm}</b><small>${detail}</small></div>`;
}

function render() {
  const S = sim.snaps[idx], P = EX[cur];
  // code highlight
  document.querySelectorAll('.ln').forEach(l => { l.className = 'ln'; l.querySelector('.tag').textContent = ''; });
  const marks = {};
  S.ents.forEach(e => { if ((e.state === 'waiting' || e.state === 'ready') && e.line >= 0 && e.kind !== 'future' && S.running !== e.id) (marks[e.line] = marks[e.line] || []).push(e.name.split(':')[0] + (e.state === 'waiting' ? ' waiting' : ' ready')); });
  Object.entries(marks).forEach(([ln, arr]) => { const el = $('#ln-' + ln); if (el) { el.classList.add('sus'); el.querySelector('.tag').textContent = arr.join(' · '); } });
  if (S.hl && S.hl.line >= 0) {
    const el = $('#ln-' + S.hl.line);
    if (el) {
      el.classList.remove('sus'); el.classList.add(S.hl.kind === 'blk' ? 'blk' : 'run');
      const r = S.running ? S.ents.find(e => e.id === S.running) : null;
      el.querySelector('.tag').textContent = S.hl.kind === 'blk' ? 'blocking' : r ? r.name.split(':')[0] : 'now';
      const box = $('#code'), lr = el.getBoundingClientRect(), br = box.getBoundingClientRect();
      const vb = Math.min(br.bottom, innerHeight - 150);
      if (lr.top < br.top + 24 || lr.bottom > vb - 12) box.scrollTop = Math.max(0, box.scrollTop + lr.top - br.top - box.clientHeight / 3);
    }
  }
  // machine
  const run = S.ents.find(e => e.id === S.running);
  const st = {none:'No event loop', start:'Starting', running:'Running', idle:'Idle, waiting on IO', blocked:'Blocked', closed:'Closed'}[S.loop];
  const ready = S.queue.map(id => S.ents.find(e => e.id === id));
  const waiting = S.ents.filter(e => e.state === 'waiting');
  const made = S.ents.filter(e => e.state === 'created');
  const fin = S.ents.filter(e => e.state === 'done');
  const live = S.timers.filter(x => !x.done || (x.kind === 'block' && S.loop === 'blocked'));
  const blocked = run && run.state === 'blocked' || S.ents.some(e => e.state === 'blocked');
  const runBox = run ? chip(run, S) : `<span class="empty">${S.loop === 'closed' ? 'Loop closed.' : S.loop === 'idle' ? 'Nothing. Every task is waiting.' : 'Nothing running yet.'}</span>`;
  $('#machine').innerHTML = `
    <div class="mtop"><div><b style="font-size:18px">${P.sync ? 'Plain Python' : 'Event loop'}</b> <span class="pill ${S.loop === 'blocked' || (P.sync && blocked) ? 'blocked' : S.loop === 'running' ? 'running' : ''}">${P.sync && blocked ? 'Blocked on time.sleep' : st}</span></div><div class="clock"><small>t =</small>${fmt(S.t)} s</div></div>
    <div class="row2">
      <div class="zone runz ${blocked ? 'blk' : run ? 'on' : ''}"><label>${blocked ? 'Running, and blocking everything' : 'Running now'}</label><div class="chips">${runBox}</div></div>
      <div class="zone"><label>Ready queue (first in, first out)</label><div class="chips">${ready.length ? ready.map((e, i) => (i ? '<span class="arrow">›</span>' : '<span class="next">next</span>') + chip(e, S)).join('') : '<span class="empty">Empty</span>'}</div></div>
    </div>
    <div class="row2">
      <div class="zone"><label>Suspended at an await</label><div class="chips">${waiting.length ? waiting.map(e => chip(e, S)).join('') : '<span class="empty">None</span>'}</div></div>
      <div class="zone"><label>Background IO</label>${live.length ? live.map(x => { const el = Math.min(S.t, x.end) - x.start, pct = Math.min(100, el / (x.end - x.start) * 100); return `<div class="timer ${x.kind === 'block' ? 'block' : ''}"><b class="mono" style="font-size:12.5px">${esc(x.label)}</b><span>${fmt(Math.max(0, x.end - S.t))} s left</span><div class="bar"><i style="width:${pct}%"></i></div></div>`; }).join('') : '<span class="empty">No timers</span>'}</div>
    </div>
    ${made.length ? `<div class="zone"><label>Created but not scheduled</label><div class="chips">${made.map(e => chip(e, S)).join('')}</div></div>` : ''}
    <div class="zone"><label>Finished</label><div class="chips">${fin.length ? fin.map(e => chip(e, S)).join('') : '<span class="empty">None yet</span>'}</div></div>`;
  // console
  const prev = idx > 0 ? sim.snaps[idx - 1].out.length : 0;
  $('#vconsole').innerHTML = S.out.length ? S.out.map((o, i) => `<span class="${i >= prev ? 'new' : ''}"><span class="t">${fmt(o.t)}s</span>${esc(o.s)}</span>`).join('\n') : '<span class="t">Nothing printed yet.</span>';
  // gantt
  const T = sim.total || 1, ticks = Math.ceil(T);
  const rows = S.timers.map(x => {
    const owner = S.ents.find(e => e.id === x.owner);
    const nm = (owner ? owner.name.split(':')[0] + ' ' : '') + x.label.replace(/^(thread|process): /, '');
    const w = (Math.min(S.t, x.end) - x.start) / T * 100;
    return `<div class="grow"><span class="nm" title="${esc(nm)}">${esc(nm)}</span><div class="track"><i class="${x.kind}" style="left:${x.start / T * 100}%;width:${Math.max(w, .6)}%"></i><span class="now" style="left:${S.t / T * 100}%"></span></div></div>`;
  }).join('');
  $('#vgantt').innerHTML = (rows || '<p class="empty" style="margin:0 0 10px">No waiting has started yet.</p>') +
    `<div class="axis"><span></span><div>${Array.from({length: ticks + 1}, (_, k) => `<span style="left:${k / T * 100}%">${k} s</span>`).join('')}</div></div>
     <div class="legend"><span><i></i>await: loop is free</span><span><i class="block"></i>blocking: loop frozen</span>${cur === 5 ? '<span><i class="thread"></i>thread or process</span>' : ''}</div>`;
  // narration + controls
  $('#say').innerHTML = `<b>Step ${idx + 1} of ${sim.snaps.length}</b>${esc(S.say)}`;
  $('#b-back').disabled = idx === 0;
  $('#b-next').disabled = idx >= sim.snaps.length - 1;
}

const step = d => { const n = Math.max(0, Math.min(sim.snaps.length - 1, idx + d)); if (n !== idx) { idx = n; render(); } if (idx >= sim.snaps.length - 1) stop(); };
function stop() { if (timer) clearInterval(timer); timer = null; $('#playlbl').textContent = 'Play'; $('#playicon').innerHTML = '<path d="M4 2l10 6-10 6z"/>'; $('#b-play').setAttribute('aria-label', 'Play'); }
function play() { if (idx >= sim.snaps.length - 1) { idx = 0; render(); } timer = setInterval(() => step(1), +$('#speed').value); $('#playlbl').textContent = 'Pause'; $('#playicon').innerHTML = '<path d="M3 2h4v12H3zM9 2h4v12H9z"/>'; $('#b-play').setAttribute('aria-label', 'Pause'); }
$('#b-play').onclick = () => timer ? stop() : play();
$('#b-next').onclick = () => { stop(); step(1); };
$('#b-back').onclick = () => { stop(); step(-1); };
$('#b-reset').onclick = () => { stop(); idx = 0; render(); };
$('#speed').onchange = () => { if (timer) { stop(); play(); } };
document.addEventListener('keydown', ev => {
  if (ev.target.closest('textarea,input,select')) return;
  const r = $('#visualizer').getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  if (ev.key === 'ArrowRight') { stop(); step(1); ev.preventDefault(); }
  if (ev.key === 'ArrowLeft') { stop(); step(-1); ev.preventDefault(); }
});
window.__asyncioViz = {EX, simulate};

/* ---------- boot ---------- */
const fromHash = () => { const m = location.hash.match(/^#example-(\d+)$/); return m ? Math.min(EX.length, Math.max(1, +m[1])) - 1 : 0; };
window.addEventListener('hashchange', () => { const i = fromHash(); if (i !== cur) load(i); });
load(fromHash());
}
