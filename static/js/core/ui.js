import { icons } from './icons.js';

export const $ = (selector, scope=document) => scope.querySelector(selector);
export const $$ = (selector, scope=document) => [...scope.querySelectorAll(selector)];
export const params = new URLSearchParams(location.search);
export const fa = new Intl.NumberFormat('fa-IR');
export const yearFa = new Intl.NumberFormat('fa-IR',{useGrouping:false});
export const asset = path => document.body.dataset.assets + path;
export const art = key => asset((key==='garden' || key==='moonlit' ? 'backgrounds/' : 'illustrations/') + key + '.webp');
const routeList = $('#routes')?.content;
export function route(target, query={}) {
  const [name, hash] = target.split('#');
  const path = routeList?.querySelector('[data-route="'+name+'"]')?.getAttribute('href') ?? './index.html';
  const address = new URL(path,location.href);
  for (const [k,v] of Object.entries(query)) if (v !== '' && v != null) address.searchParams.set(k,v);
  if (hash) address.hash = hash;
  return address.href;
}
export function esc(value='') {
  return String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
export function html(node, markup) { node.innerHTML = markup; icons(node); return node; }

export function modal(title,markup) {
  const dialog = $('#dialog');
  $('#dialog-title').textContent = title;
  const content = html($('#dialog-content'),markup);
  if (!dialog.open) dialog.showModal();
  return {dialog,content};
}

export function notify(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  $('.notifications').append(toast);
  setTimeout(()=>toast.remove(),3700);
}

export function bindForm(form, fn) {
  form.addEventListener('submit',async event => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]');
    const feedback = form.querySelector('.feedback');
    if (form.getAttribute('aria-busy') === 'true') return;
    if (button) button.disabled = true;
    form.setAttribute('aria-busy','true');
    if (feedback) { feedback.classList.remove('error'); feedback.textContent = 'در حال انجام…'; }
    try {
      await fn(Object.fromEntries(new FormData(form)),form,event);
      if (feedback) feedback.textContent = '';
    } catch (error) {
      if (feedback) { feedback.classList.add('error'); feedback.textContent = error.message; }
      else notify(error.message);
    } finally {
      if (button) button.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
}

export function cards(container,records) {
  container.replaceChildren();
  if (!records.length) { html(container,'<p class="empty">یادبودی پیدا نکردیم.</p>'); return; }
  const template = $('#memorial-card');
  for (const record of records) {
    const node = template.content.cloneNode(true);
    $('img',node).src = art(record.art);
    $('h3',node).textContent = record.name;
    $('p',node).textContent = record.role + ' · ' + record.city;
    $('[data-open]',node).href = route('memorial',{id:record.id});
    const locate = $('[data-locate]',node);
    if (record.plot) locate.href = route('garden',{plot:record.plot});
    else locate.remove();
    icons(node);
    container.append(node);
  }
}

export function jumpToHash() {
  const id = location.hash.slice(1);
  if (id) document.getElementById(id)?.scrollIntoView();
}

