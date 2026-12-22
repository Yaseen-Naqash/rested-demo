import { $, $$, bindForm, esc, fa, html, notify, params, route } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { offer } from '../components/tributes.js';
import { startGarden } from '../garden/engine.js';
import { plotFromId, sectionOf } from '../garden/master-tile.js';
import { PlotLayer, statusLabels } from '../garden/plots.js';

export async function init() {
  const [data,tributes] = await Promise.all([api.garden(),api.offerings()]);
  const layer = new PlotLayer(data);
  const offerings = new Map(data.published.map(item=>[item.plot,{flowers:(tributes[item.id] ?? []).some(entry=>entry.kind==='flowers')}]));
  const list = $('#plot-list');
  const panel = $('.plot-copy');
  let lastLocation = [0,0];

  function panelFor(plot) {
    if (!plot) return;
    const {id,label,status,memorial,price,column,row} = plot;
    const visit = memorial ? '<a class="button primary" href="'+route('memorial',{id:memorial.id})+'">ورود به یادبود <i data-icon="arrow"></i></a>'+
      '<button type="button" class="button icon-button" data-tribute="candles" aria-label="روشن کردن شمع"><i data-icon="candle"></i></button>'+
      '<button type="button" class="button icon-button" data-tribute="flowers" aria-label="گذاشتن گل"><i data-icon="flower"></i></button>' : '';
    const action = status==='available' ? '<a class="button primary" href="'+route('checkout',{plot:id})+'">خرید آزمایشی <i data-icon="arrow"></i></a>' : '';
    html(panel,'<h2>'+(memorial ? esc(memorial.name) : 'قطعهٔ یادبود')+'</h2><p><bdi dir="ltr">'+label+
      '</bdi></p><dl><div><dt>بخش</dt><dd>'+sectionOf(column,row)+'</dd></div><div><dt>وضعیت</dt><dd class="status-dot" data-status="'+status+'">'+statusLabels[status]+'</dd></div>'+
      (status==='available' ? '<div><dt>قیمت نمونه</dt><dd>'+fa.format(price)+' تومان</dd></div>' : '')+
      '</dl><div class="actions">'+visit+action+'</div>');
    for (const button of $$('[data-tribute]',panel)) button.addEventListener('click',()=>offer(memorial.id,button.dataset.tribute,entry=>{
      if (entry.kind==='flowers') offerings.set(plot.id,{flowers:true});
      engine.select(plot);
    }));
  }

  function paintList() {
    const filter = $('#garden-filter').value;
    const plots = layer.around(...lastLocation).filter(plot=>!filter || plot.status===filter);
    html(list,plots.length ? plots.map(plot=>'<button class="button status-dot" type="button" data-plot="'+plot.id+'" data-status="'+plot.status+'"><bdi dir="ltr">'+plot.label+'</bdi><span class="sr-only">'+statusLabels[plot.status]+'</span></button>').join('') :
      '<p class="empty">توی این بخش همچین قطعه‌ای پیدا نکردیم.</p>');
  }

  const engine = startGarden($('#garden-canvas'),{
    layer,offerings,onSelect:panelFor,
    onCamera({column,row,zoom}) {
      $('#map-coordinate').textContent = column+' : '+row;
      $('#map-zoom').textContent = fa.format(zoom)+'٪';
      $('#region-label').textContent = 'بخش '+sectionOf(column,row);
      if (lastLocation[0]!==column || lastLocation[1]!==row || !list.children.length) {
        lastLocation = [column,row];
        paintList();
      }
    },
  });
  const selected = layer.get(params.get('plot'));
  if (selected) engine.select(selected,true);
  else if (params.has('plot')) notify('شناسهٔ قطعه معتبر نیست.');
  else engine.select(layer.get('0:0:1'));

  list.addEventListener('click',event=>{
    const button = event.target.closest('[data-plot]');
    if (button) engine.select(layer.get(button.dataset.plot),true);
  });
  for (const button of $$('[data-map]')) button.addEventListener('click',()=>engine.control(button.dataset.map));
  $('#garden-filter').addEventListener('change',event=>{
    engine.setFilter(event.target.value);
    paintList();
  });
  bindForm($('#garden-find'),async form=>{
    const query = form.query.trim().replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const key = query.replace(/^R\s*\/\s*/i,'').replace(/\s*\/\s*/g,':');
    let plot = layer.get(key);
    if (!plot) {
      const match = (await api.search(query)).find(record=>plotFromId(record.plot));
      if (match) plot = layer.get(match.plot);
    }
    if (!plot) {
      $('#map-feedback').textContent = 'اون قطعه یا یادبود رو پیدا نکردیم.';
      return;
    }
    $('#map-feedback').textContent = 'قطعه رو روی نقشه پیدا کردیم.';
    $('#garden-filter').value = '';
    engine.setFilter('');
    engine.select(plot,true);
  });
}

