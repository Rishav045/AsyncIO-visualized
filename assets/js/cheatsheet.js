// AsyncIO, visualized: cheat sheet
{
const CHEAT = [
 ['asyncio.run(main())', 'Starts the event loop, runs main(), closes the loop.', 'Call once, at the entry point.'],
 ['async def f(): ...', 'Defines a coroutine function.', 'Calling f() runs nothing.'],
 ['await x', 'Suspends until x is done; the loop runs other ready tasks.', 'Only inside async def, only on awaitables.'],
 ['asyncio.sleep(s)', 'Non-blocking sleep.', 'Never time.sleep in async code.'],
 ['asyncio.create_task(coro)', 'Schedules a coroutine now; returns a Task.', 'Schedule before you await to get overlap.'],
 ['asyncio.gather(*aws, return_exceptions=True)', 'Runs many awaitables; results in order.', 'The default (False) raises the first error and orphans the rest.'],
 ['async with asyncio.TaskGroup() as tg:', 'Runs tg.create_task(...) tasks; awaits all on exit.', 'First failure cancels the rest; Python 3.11+.'],
 ['task.result()', "A finished task's return value.", 'Use after a TaskGroup block exits.'],
 ['asyncio.to_thread(func, *args)', 'Runs blocking code in a thread, as an awaitable.', 'Pass func and args separately, never func(args).'],
 ['loop.run_in_executor(pool, func, *args)', 'Runs func in a process pool; returns a Future.', 'Needs if __name__ == "__main__" and asyncio.get_running_loop().'],
 ['asyncio.Semaphore(n)', 'With async with sem:, lets n tasks in at once.', 'Use for thousands of downloads.'],
 ['async for chunk in resp.aiter_bytes()', 'Async iterator: each step may await IO.', 'Inside it, await f.write(chunk) with aiofiles.'],
 ['asyncio.run(main(), debug=True)', 'Warns about slow, blocking steps and unawaited coroutines.', 'Development only.']];
$('#cheat').innerHTML = CHEAT.map(r => `<tr><td><code>${esc(r[0])}</code></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('');
}
