import { $, cards, fa, html, params } from '../core/ui.js';
import { categoryLabels } from '../mock-data/catalog.js';
import { api } from '../services/api-client.js';

export async function init() {
  const form = $('#search-form');
  const results = $('#search-results');
  const count = $('#search-count');
  const previous = $('#previous-results');
  const next = $('#next-results');
  const limit = 9;
  let records = [];
  let page = 0;
  let request = 0;
  for (const [value,name] of Object.entries(categoryLabels)) form.elements.category.add(new Option(name,value));
  form.elements.q.value = params.get('q') ?? '';
  form.elements.category.value = Object.hasOwn(categoryLabels,params.get('category')) ? params.get('category') : '';

  function draw(scroll = false) {
    cards(results,records.slice(page*limit,(page+1)*limit));
    count.textContent = fa.format(records.length)+' یادبود'+(records.length>limit ? ' · صفحهٔ '+fa.format(page+1) : '');
    previous.disabled = page===0;
    next.disabled = (page+1)*limit>=records.length;
    if (scroll) count.scrollIntoView({block:'start'});
  }

  async function search() {
    const current = ++request;
    const query = form.elements.q.value.trim();
    const category = form.elements.category.value;
    const address = new URL(location.href);
    for (const [key,value] of [['q',query],['category',category]]) {
      if (value) address.searchParams.set(key,value);
      else address.searchParams.delete(key);
    }
    history.replaceState(null,'',address);
    results.setAttribute('aria-busy','true');
    html(results,'<div class="skeleton panel" aria-hidden="true"></div>'.repeat(3));
    count.textContent = 'در حال جست‌وجو…';
    previous.disabled = next.disabled = true;
    try {
      const matches = await api.search(query,category);
      if (current!==request) return;
      records = matches;
      page = 0;
      draw();
    } catch {
      if (current===request) html(results,'<p class="empty">جست‌وجو به مشکل خورد. دوباره امتحان کن.</p>');
    } finally { if (current===request) results.removeAttribute('aria-busy'); }
  }

  previous.addEventListener('click',()=>{ if (page>0) { page-=1; draw(true); } });
  next.addEventListener('click',()=>{ if ((page+1)*limit<records.length) { page+=1; draw(true); } });
  form.addEventListener('submit',event=>{event.preventDefault(); search();});
  form.elements.category.addEventListener('change',search);
  await search();
}

