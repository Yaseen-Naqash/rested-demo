import { $, $$, art, esc, fa, modal } from '../core/ui.js';

export function memorialAlbum(photos) {
  const photoGrid = photos.length ? `
    <div class="album-photos" data-spread="${photos.length >= 3}">
      ${photos.map((item, index) => `
        <button type="button" class="album-photo" data-album-photo="${index}" aria-label="بزرگ‌تر دیدن عکس ${esc(item.title)}">
          <span class="album-print">
            <img src="${esc(art(item.art))}" width="520" height="520" alt="" loading="lazy">
            <span class="album-enlarge"><i data-icon="expand"></i></span>
          </span>
          <span class="album-caption">${esc(item.title)}</span>
        </button>`).join('')}
    </div>` : '';
  return `<section class="panel panel-pad memorial-album" id="gallery" aria-labelledby="gallery-heading">
    <div class="album-heading">
      <h2 class="section-title" id="gallery-heading">آلبوم خاطره‌ها</h2>
      ${photos.length ? '<p>'+fa.format(photos.length)+' عکس</p>' : ''}
    </div>
    ${photoGrid || '<p class="empty">هنوز عکسی توی این آلبوم نیست.</p>'}
  </section>`;
}

function openAlbum(photos, initialIndex) {
  const {dialog, content} = modal(photos[initialIndex].title, `
    <div class="album-viewer">
      <div class="album-viewer-stage"><img alt=""></div>
      <div class="album-viewer-nav">
        ${photos.length > 1 ? '<button class="button" type="button" data-album-move="-1"><i data-icon="arrow"></i> عکس قبلی</button>' : ''}
        <p data-album-count role="status"></p>
        ${photos.length > 1 ? '<button class="button" type="button" data-album-move="1">عکس بعدی <i data-icon="arrow"></i></button>' : ''}
      </div>
      ${photos.length > 1 ? `<div class="album-viewer-film" aria-label="عکس‌های آلبوم">
        ${photos.map((item, index) => `
          <button type="button" data-album-thumb="${index}" aria-label="${esc(item.title)}" aria-pressed="false">
            <img src="${esc(art(item.art))}" width="64" height="48" alt="" loading="lazy">
          </button>`).join('')}
      </div>` : ''}
    </div>`);
  dialog.classList.add('album-dialog');
  const stage = $('.album-viewer-stage', content);
  const image = $('img', stage);
  const counter = $('[data-album-count]', content);
  const thumbnails = $$('[data-album-thumb]', content);
  let index = -1;

  function show(next) {
    thumbnails[index]?.setAttribute('aria-pressed', 'false');
    index = (next + photos.length) % photos.length;
    const item = photos[index];
    image.alt = item.title;
    image.src = art(item.art);
    $('#dialog-title', dialog).textContent = item.title;
    counter.textContent = fa.format(index + 1)+' از '+fa.format(photos.length);
    counter.setAttribute('aria-label', item.title+'، '+counter.textContent);
    thumbnails[index]?.setAttribute('aria-pressed', 'true');
  }

  function onKey(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowLeft' ? 1 : -1));
  }

  for (const button of $$('[data-album-move]', content)) {
    button.addEventListener('click', () => show(index + Number(button.dataset.albumMove)));
  }
  for (const button of thumbnails) {
    button.addEventListener('click', () => show(Number(button.dataset.albumThumb)));
  }
  if (photos.length > 1) dialog.addEventListener('keydown', onKey);
  dialog.addEventListener('close', () => {
    dialog.classList.remove('album-dialog');
    dialog.removeEventListener('keydown', onKey);
  }, {once:true});
  show(initialIndex);
}

export function bindMemorialAlbum(root, photos) {
  for (const button of $$('[data-album-photo]', root)) {
    button.addEventListener('click', () => openAlbum(photos, Number(button.dataset.albumPhoto)));
  }
}
