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
