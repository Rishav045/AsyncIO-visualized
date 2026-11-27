// AsyncIO, visualized: errors lab (gather vs TaskGroup)
{
const ER = {strat:'tg', fail:1};
const ESTR = [['gather', 'gather()', 'default: return_exceptions=False'], ['gatherre', 'gather(..., return_exceptions=True)', 'every task runs to the end'], ['tg', 'asyncio.TaskGroup()', 'all succeed or all stop']];
$('#er-strat').innerHTML = ESTR.map(([v, a, b]) => `<label><input type="radio" name="ers" value="${v}" ${v === ER.strat ? 'checked' : ''}><span class="mono" style="font-size:14px">${esc(a)}<small style="font-family:'Hanken Grotesk',sans-serif">${esc(b)}</small></span></label>`).join('');
function erRender() {
  const D = [1, 2, 3], N = ['A', 'B', 'C'], k = ER.fail, S = ER.strat;
  document.querySelectorAll('#er-fail button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === k));
  let resume = 3, rows = [], out = '', why = '';
  const res = i => `'Result of ${N[i]}'`, err = i => `ValueError('${N[i]} failed')`;
  if (k < 0) {
    rows = D.map((d, i) => ({cls:'', end:d, txt:'finished'}));
    out = S === 'tg' ? `# after the async with block\n[t.result() for t in tasks]\n→ [${D.map((_, i) => res(i)).join(', ')}]` : `→ [${D.map((_, i) => res(i)).join(', ')}]`;
    why = 'With no errors, all three behave the same: main() resumes after the slowest task (3 s) with every result in order.';
  } else if (S === 'gatherre') {
    rows = D.map((d, i) => ({cls: i === k ? 'fail' : '', end:d, txt: i === k ? 'raised ValueError' : 'finished'}));
    out = `→ [${D.map((_, i) => i === k ? err(i) : res(i)).join(', ')}]`;
    why = 'Every task runs to the end. The error comes back as a value in its slot, so you can handle each failure. Ideal for crawling many URLs where one bad URL should not sink the rest.';
  } else if (S === 'gather') {
    resume = D[k];
    rows = D.map((d, i) => i === k ? {cls:'fail', end:d, txt:'raised ValueError'} : d < D[k] ? {cls:'', end:d, txt:'finished, result lost'} : {cls:'orphan', end:d, txt:'not cancelled, still running'});
    out = `raises ${err(k)}\n\n# results from the other tasks are lost\n# tasks still running are NOT cancelled`;
    why = 'The first exception is raised straight into main(). You get no results and no list of errors, and slower tasks keep running as orphans. Corey almost never recommends this default.';
  } else {
    resume = D[k];
    rows = D.map((d, i) => i === k ? {cls:'fail', end:d, txt:'raised ValueError'} : d < D[k] ? {cls:'', end:d, txt:'finished'} : {cls:'cancel', end:D[k], txt:`cancelled at ${D[k]} s`});
    out = `raises ExceptionGroup('unhandled errors in a TaskGroup',\n                     [${err(k)}])\n\n# catch it with:  except* ValueError as eg:`;
    why = 'The first failure cancels every task still running, then all errors arrive together in an ExceptionGroup. Use it when the tasks must succeed or fail together.';
  }
  $('#er-when').textContent = `${resume} s`;
  $('#er-whensub').textContent = k < 0 || S === 'gatherre' ? 'until main() resumes with a list' : 'until main() gets an exception';
  $('#er-gantt').innerHTML = rows.map((r, i) => `<div class="grow"><span class="nm">${N[i]} (${D[i]} s)</span><div class="track"><i class="${r.cls}" style="left:0;width:${r.end / 3 * 100}%"></i></div></div><div class="grow" style="margin-top:-6px"><span></span><small class="status">${r.txt}</small></div>`).join('') +
    `<div class="grow"><span class="nm">main()</span><div class="track"><i class="cancel" style="left:0;width:${resume / 3 * 100}%"></i><span class="now" style="left:${resume / 3 * 100}%"></span></div></div>
     <div class="axis"><span></span><div>${[0, 1, 2, 3].map(x => `<span style="left:${x / 3 * 100}%">${x} s</span>`).join('')}</div></div>`;
  $('#er-out').textContent = out;
  $('#er-why').textContent = why;
}
$('#er-strat').onchange = ev => { ER.strat = ev.target.value; erRender(); };
$('#er-fail').onclick = ev => { const b = ev.target.closest('button'); if (b) { ER.fail = +b.dataset.v; erRender(); } };

erRender();
}
