import { $, $$, art, esc, html, jumpToHash, params, route, yearFa } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { eventMarker, eventYear, lifeEvents } from '../components/life-timeline.js';
import { mediaMarkup, openMedia } from '../components/media.js';

export async function init() {
  const root = $('#timeline-content');
  const id = params.get('id') || 'm1';
  let record;
  try {
    record = (params.get('preview')==='1' ? await api.draft(id) : null) ?? await api.memorial(id);
  } catch (error) { html(root,'<p class="section empty">'+esc(error.message)+'</p>'); return; }
  const events = lifeEvents(record);
  const preview = params.get('preview');
  const years = [...new Set([events[0]?.year, events.at(-1)?.year].filter(year => year != null))];
  html(root,`
    <header class="timeline-banner panel">
      <a class="button quiet" href="${route('memorial#life-timeline',{id,preview})}">برگشت به یادبود <i data-icon="arrow"></i></a>
      <div>
        <p>خط زمانی زندگی</p>
        <h1 class="section-title">${esc(record.name)}</h1>
      </div>
      ${years.length ? '<p class="timeline-span">'+years.map(year => yearFa.format(year)).join(' تا ')+'</p>' : ''}
    </header>
    ${events.length ? `<ol class="life-timeline">${events.map((item,index) => `
      <li id="timeline-event-${index}">
        ${eventMarker(item)}
        <article class="panel timeline-event">
          <div class="timeline-event-copy">
            ${eventYear(item)}
            <h2>${esc(item.title)}</h2>
            ${item.text ? '<p>'+esc(item.text)+'</p>' : ''}
          </div>
          ${item.media ? `<button type="button" class="timeline-photo" data-photo="${index}" aria-label="دیدن عکس ${esc(item.title)}">
            <img loading="lazy" src="${esc(art(item.media))}" alt="" width="520" height="520">
            <span><i data-icon="gallery"></i> دیدن عکس</span>
          </button>` : ''}
          ${item.recording ? '<div class="timeline-event-recording">'+mediaMarkup(item.recording)+'</div>' : ''}
        </article>
      </li>`).join('')}</ol>` : '<p class="section empty">هنوز خاطره‌ای به این خط زمانی اضافه نشده.</p>'}`);
  for (const button of $$('[data-photo]',root)) button.addEventListener('click',()=>{
    const item = events[Number(button.dataset.photo)];
    openMedia({title:item.title,art:item.media,kind:'photo'});
  });
  jumpToHash();
}

