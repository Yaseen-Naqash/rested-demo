import { $, $$, art, asset, esc, html, route, yearFa } from '../core/ui.js';
import { pixelIcon } from '../core/icons.js';
import { openMedia } from './media.js';

export function lifeEvents(record) {
  const events = [...(record.timeline ?? [])].sort((a, b) => a.year - b.year);
  return events.map((item, index) => {
    const recording = item.recording?.kind === 'audio' ? null : item.recording;
    let marker = 'milestone';
    if (index === 0 && Number(item.year) === Number(record.born)) marker = 'flower';
    else if (index === events.length - 1 && Number(item.year) === Number(record.died)) marker = 'candle';
    else if (item.media || recording) marker = 'gallery';
    return { ...item, recording, marker };
  });
}

export function eventMarker(item) {
  const icon = item.marker === 'milestone' ? '' : pixelIcon(item.marker);
  return '<span class="life-marker" data-marker="'+item.marker+'" aria-hidden="true">'+icon+'</span>';
}

export function eventYear(item) {
  return '<time datetime="'+esc(item.year)+'">'+yearFa.format(item.year)+'</time>';
}

export function timelinePreview(events) {
  const heading = '<h2 class="section-title" id="life-timeline-heading">خط زمانی زندگی</h2>';
  const body = events.length ? `
    <div class="timeline-story" data-timeline-story aria-live="polite"></div>
    <div class="timeline-preview-nav">
      <div class="timeline-directions">
        <button class="button icon-button" type="button" data-timeline-move="-1" aria-label="خاطرهٔ قبلی" aria-disabled="true"><i data-icon="arrow"></i></button>
        <button class="button icon-button" type="button" data-timeline-move="1" aria-label="خاطرهٔ بعدی" aria-disabled="true"><i data-icon="arrow"></i></button>
      </div>
      <a class="button" data-timeline-link>دیدن خط زمانی کامل <i data-icon="arrow"></i></a>
    </div>
    <ol class="timeline-track" aria-label="خاطره‌ها به ترتیب سال">${events.map((item, index) => `
      <li><button type="button" class="timeline-stop" data-timeline-stop="${index}" aria-pressed="false">
        ${eventMarker(item)}
        ${eventYear(item)}
        <span>${esc(item.title)}</span>
      </button></li>`).join('')}
    </ol>` : '<p class="empty">هنوز خاطره‌ای به این خط زمانی اضافه نشده.</p>';
  return '<section class="panel panel-pad timeline-preview" id="life-timeline" aria-labelledby="life-timeline-heading">'+heading+body+'</section>';
}

export function bindTimelinePreview(root, events, query) {
  if (!events.length) return;
  const story = $('[data-timeline-story]', root);
  const stops = $$('[data-timeline-stop]', root);
  const [previous, next] = $$('[data-timeline-move]', root);
  const link = $('[data-timeline-link]', root);
  let selected = -1;

  function show(index, scroll = false) {
    if (index < 0 || index >= events.length || index === selected) return;
    stops[selected]?.setAttribute('aria-pressed', 'false');
    selected = index;
    const item = events[index];
    const image = item.media ? art(item.media) : asset('backgrounds/woodland-path.webp');
    html(story, `
      <div class="timeline-story-image"><img src="${esc(image)}" alt="" width="520" height="520" loading="lazy"></div>
      <div class="timeline-story-copy">
        ${eventYear(item)}
        <h3>${esc(item.title)}</h3>
        ${item.text ? '<p>'+esc(item.text)+'</p>' : ''}
        ${item.media || item.recording ? `<div class="actions">
          ${item.media ? '<button class="button" type="button" data-event-photo><i data-icon="gallery"></i> دیدن عکس</button>' : ''}
          ${item.recording ? '<button class="button" type="button" data-event-recording><i data-icon="video"></i> دیدن ویدیو</button>' : ''}
        </div>` : ''}
      </div>`);
    $('[data-event-photo]', story)?.addEventListener('click', () =>
      openMedia({ title:item.title, art:item.media, kind:'photo' }));
    $('[data-event-recording]', story)?.addEventListener('click', () => openMedia(item.recording));
    stops[index].setAttribute('aria-pressed', 'true');
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === events.length - 1));
    link.href = route('timeline#timeline-event-'+index, query);
    if (scroll) stops[index].scrollIntoView({ block:'nearest', inline:'nearest', behavior:'instant' });
  }

  for (const stop of stops) {
    stop.addEventListener('click', () => show(Number(stop.dataset.timelineStop), true));
  }
  previous.addEventListener('click', () => show(selected - 1, true));
  next.addEventListener('click', () => show(selected + 1, true));
  show(0);
}
