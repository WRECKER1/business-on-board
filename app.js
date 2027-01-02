document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-video]');
  if (a && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0`;
    f.title = a.dataset.title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f);
    f.focus();
  }
  const copy = e.target.closest('[data-copy]');
  if (copy) {
    const box = document.getElementById(copy.dataset.copy);
    navigator.clipboard.writeText(box.value).then(() => { copy.textContent = 'Copied'; }, () => box.select());
  }
});
document.addEventListener('submit', (e) => { const q = e.target.dataset.confirm; if (q && !confirm(q)) e.preventDefault(); });
document.addEventListener('change', (e) => { if (e.target.matches('[data-autosubmit]')) e.target.form.requestSubmit(); });
document.querySelectorAll('.video img').forEach((i) => {
  const gone = () => i.remove();
  if (i.complete && !i.naturalWidth) gone(); else i.addEventListener('error', gone);
});
// Plan picker: keep the number of ticked modules in step with the plan.
document.querySelectorAll('form[data-plan]').forEach((form) => {
  const limits = JSON.parse(form.dataset.plan), plan = form.elements.plan, out = form.querySelector('[data-plan-note]');
  const boxes = [...form.querySelectorAll('input[name="modules"]')];
  const sync = (changed) => {
    const max = limits[plan.value];
    if (changed && max === boxes.length) boxes.forEach((b) => { b.checked = true; });
    const n = boxes.filter((b) => b.checked).length;
    out.textContent = `${n} of ${max} chosen`;
    out.classList.toggle('bad', n !== max);
  };
  plan.addEventListener('change', () => sync(true)); boxes.forEach((b) => b.addEventListener('change', () => sync())); sync(true);
});
// Visitors' module picker: step 1 sets how many, step 2 which ones.
document.querySelectorAll('[data-picker]').forEach((root) => {
  const plans = [...root.querySelectorAll('[name="plan"]')], boxes = [...root.querySelectorAll('[name="modules"]')];
  const put = (sel, text) => { const el = root.closest('form').querySelector(sel); if (el) el.textContent = text; };
  let mine = []; // the visitor's own picks, oldest first, kept while "All 5" is selected
  const draw = () => {
    const plan = plans.find((p) => p.checked) || plans[0], max = Number(plan.dataset.count), all = max === boxes.length;
    if (!all) mine = mine.slice(0, max);
    const on = boxes.filter((b) => all || mine.includes(b)), left = max - on.length;
    boxes.forEach((b) => { b.checked = on.includes(b); b.disabled = all || (max > 1 && !left && !b.checked); });
    put('[data-step]', all ? 'All five are included' : left === max ? (max === 1 ? 'Pick any one' : 'Pick any three') : left ? `Pick ${left} more` : max === 1 ? 'Your module is set' : 'Your modules are set. Untick one to swap it.');
    put('[data-plan-name]', `${plan.dataset.name}: ${all ? `all ${max}` : max} ${max === 1 ? 'module' : 'modules'}`);
    put('[data-picked]', on.length ? `${on.map((b) => b.dataset.title).join(', ')}.${left ? ` ${left} more to pick.` : ''}` : `${plan.dataset.tag} Nothing picked yet.`);
  };
  const read = () => { const plan = plans.find((p) => p.checked); if (Number(plan?.dataset.count) !== boxes.length) mine = boxes.filter((b) => b.checked); draw(); };
  plans.forEach((p) => p.addEventListener('change', draw));
  boxes.forEach((b) => b.addEventListener('change', () => {
    mine = mine.filter((x) => x !== b);
    if (b.checked) mine = plans[0].checked ? [b] : [...mine, b]; // with one module, a new pick replaces the old one
    draw();
  }));
  addEventListener('pageshow', read); // also covers coming back with the Back button
  read();
});
