import { $, art, html, jumpToHash, route } from '../core/ui.js';
import { features } from '../mock-data/catalog.js';
import { pixelIcon } from '../core/icons.js';
import { offer } from '../components/tributes.js';

export function init() {
  const root = html($('#feature-list'),features.map(feature=>
    '<article class="split panel feature-story" id="'+feature.id+'" data-reveal><img src="'+art(feature.art)+'" alt="" width="580" height="340" loading="lazy"><div class="split-copy">'+pixelIcon(feature.icon)+'<h2>'+feature.name+'</h2><p>'+feature.description+'</p>'+
    (feature.id==='tribute'
      ? '<div class="actions"><button class="button primary" type="button" data-offer="candles"><i data-icon="candle"></i> روشن کردن شمع</button><button class="button" type="button" data-offer="flowers"><i data-icon="flower"></i> گذاشتن گل</button></div>'
      : '<a class="button" href="'+route(feature.page)+'">'+(feature.id==='capsule' ? 'ساخت کپسول زمان' : 'دیدن نمونه')+' <i data-icon="arrow"></i></a>')+'</div></article>'
  ).join(''));
  root.addEventListener('click',event=>{ const item=event.target.closest('[data-offer]'); if(item) offer('m1',item.dataset.offer); });
  document.dispatchEvent(new Event('rested:rendered'));
  jumpToHash();
}

