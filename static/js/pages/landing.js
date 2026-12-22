import { $, $$, cards, fa, html, route } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { features } from '../mock-data/catalog.js';
import { pixelIcon } from '../core/icons.js';
import { offer } from '../components/tributes.js';
import { initPageParticles } from '../animations/page-particles.js';

export async function init() {
  initPageParticles($('.hero'));
  html($('#landing-features'),features.map(feature=>
    '<a class="feature-card panel" href="'+route('features#'+feature.id)+'">'+pixelIcon(feature.icon)+'<h3>'+feature.name+'</h3><p>'+feature.short+'</p></a>'
  ).join(''));
  for (const button of $$('[data-preview]')) button.addEventListener('click',()=>{
    for (const other of $$('[data-preview]')) other.setAttribute('aria-pressed',String(other===button));
    const cedar = button.dataset.preview==='cedar';
    $('#garden-preview-copy').textContent = cedar ? 'سرو نزدیک مرکز باغه. از راه سنگ‌فرش که بری، به یادبودها و فانوس‌ها می‌رسی.' : 'توی بلوط، بین درخت‌ها و نیمکت‌ها، هم یادبود می‌بینی هم جاهای خالی باغ رو.';
    $('#garden-preview-link').href = route('garden',{plot:cedar?'0:0:2':'-1:0:2'});
  });
  const stat = async () => {
    const totals = await api.totals();
    for (const item of $$('[data-stat]')) {
      const value = totals[item.dataset.stat];
      item.textContent = value == null ? '—' : fa.format(value);
    }
  };
  window.addEventListener('pageshow', event=>{ if (event.persisted) stat(); });
  for (const button of $$('[data-tribute]')) button.addEventListener('click',()=>offer('m1',button.dataset.tribute,stat));
  const [records] = await Promise.all([api.search(),stat()]);
  cards($('#landing-memorials'),records.slice(0,3));
}

