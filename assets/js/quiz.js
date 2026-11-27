// AsyncIO, visualized: quiz
{
const Q = [
 {q:'How long does this take?', code:`async def main():\n    t1 = fetch_data(1)   # sleeps 1 s\n    t2 = fetch_data(2)   # sleeps 2 s\n    await t1\n    await t2`, o:['1 second', '2 seconds', '3 seconds'], a:2, ex:'fetch_data(1) is only a coroutine object. Awaiting it directly runs it to completion before the next line, so nothing overlaps.', viz:1},
 {q:'Now with create_task. How long?', code:`async def main():\n    t1 = asyncio.create_task(fetch_data(1))\n    t2 = asyncio.create_task(fetch_data(2))\n    await t1\n    await t2`, o:['1 second', '2 seconds', '3 seconds'], a:1, ex:'Both tasks are scheduled before the first await, so their sleeps overlap. The total is the longest task.', viz:2},
 {q:'main() awaits task2 first. Which line prints first?', code:`t1 = asyncio.create_task(fetch_data(1))\nt2 = asyncio.create_task(fetch_data(2))\nawait t2\nprint("Task 2 fully completed")`, o:['"Do something with 2..."', '"Do something with 1..."', '"Task 2 fully completed"'], a:1, ex:'The ready queue is first in, first out, and task1 was scheduled first. await only controls when main() continues.', viz:3},
 {q:'fetch_data uses time.sleep instead of asyncio.sleep, inside create_task. How long?', code:`async def fetch_data(n):\n    time.sleep(n)\n\nt1 = asyncio.create_task(fetch_data(1))\nt2 = asyncio.create_task(fetch_data(2))\nawait t1; await t2`, o:['2 seconds, tasks still overlap', '3 seconds, the loop is blocked', 'It raises an error'], a:1, ex:'time.sleep never yields to the event loop. Each task freezes everything until its sleep ends.', viz:4},
 {q:'What does calling an async def function return?', code:`async def fetch_data(n):\n    print("hello")\n\nx = fetch_data(1)`, o:['None, after printing hello', 'A coroutine object; nothing prints', 'A Task that is already running'], a:1, ex:'Calling a coroutine function only creates a coroutine object. Its body runs when it is awaited or scheduled as a Task.', viz:1},
 {q:'gather() with default settings. Task B fails at 2 s; task C needs 3 s. What happens to C?', code:`await asyncio.gather(a(), b(), c())`, o:['It is cancelled', 'It keeps running, and its result is lost', 'gather waits for it, then raises'], a:1, ex:'With return_exceptions=False, gather raises the first error right away and does not cancel the others. A TaskGroup would cancel C.', lab:true},
 {q:'Image processing is pure-Python CPU work. What speeds it up?', code:`for path in paths:\n    process_single_image(path)`, o:['asyncio tasks', 'asyncio.to_thread', 'A ProcessPoolExecutor'], a:2, ex:'CPU-bound work never waits, and threads share the GIL. In the video, threads changed nothing (10.49 s to 10.63 s); processes cut it to 3.25 s.'},
 {q:'You forget to await tasks you created. What happens?', code:`async def main():\n    t1 = asyncio.create_task(fetch_data(1))\n    t2 = asyncio.create_task(fetch_data(2))\n    return [t1, t2]`, o:['A RuntimeError', 'They finish after main() returns', 'No error: asyncio.run cancels them'], a:2, ex:'asyncio.run cancels whatever is still pending when main() returns. Nothing warns you, which is why this bug is easy to miss. Try it in the playground.'}
];
const QS = {};
function qRender() {
  const n = Object.values(QS).filter(Boolean).length, tried = Object.keys(QS).length;
  $('#score').textContent = tried ? `${n} of ${tried} answered correctly (${Q.length} questions)` : `${Q.length} questions`;
}
$('#qgrid').innerHTML = Q.map((x, i) => `<div class="q" id="q-${i}"><p><b>${i + 1}.</b> ${esc(x.q)}</p><pre class="mono">${esc(x.code)}</pre><div class="opts">${x.o.map((o, j) => `<button data-q="${i}" data-o="${j}">${esc(o)}</button>`).join('')}</div><div class="ex" hidden></div></div>`).join('');
$('#qgrid').onclick = ev => {
  const b = ev.target.closest('button[data-q]'); if (!b) return;
  const i = +b.dataset.q, j = +b.dataset.o, x = Q[i], box = $('#q-' + i);
  if (QS[i] !== undefined) return;
  QS[i] = j === x.a;
  box.querySelectorAll('.opts button').forEach((btn, k) => { btn.disabled = true; if (k === x.a) btn.classList.add('right'); else if (k === j) btn.classList.add('wrong'); });
  const ex = box.querySelector('.ex'); ex.hidden = false;
  ex.innerHTML = `<b>${j === x.a ? 'Correct.' : 'Not quite.'}</b> ${esc(x.ex)} ${x.viz !== undefined ? `<a href="visualizer.html#example-${x.viz + 1}">Watch it step by step</a>` : x.lab ? '<a href="errors.html">Try the errors lab</a>' : ''}`;
  qRender();
};


qRender();
}
