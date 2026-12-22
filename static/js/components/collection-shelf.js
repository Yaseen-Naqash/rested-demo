import { $, $$, asset, esc, fa, modal } from '../core/ui.js';
import { pixelIcon } from '../core/icons.js';
import { readCollectionPhotos } from '../services/collection-photo-store.js';

export const collectionKinds = {
  book:'کتاب',
  game:'بازی',
  video:'فیلم',
  audio:'آهنگ',
};

export function collectionKind(collection) {
  if (collection.icon !== 'archive' && Object.hasOwn(collectionKinds,collection.icon)) return collection.icon;
  const name = collection.title ?? '';
  if (name.includes('کتاب')) return 'book';
  if (name.includes('بازی')) return 'game';
  if (name.includes('فیلم')) return 'video';
  if (/آهنگ|موسیقی/.test(name)) return 'audio';
  return 'archive';
}

export function collectionEntry(item) {
  return typeof item === 'string' ? {title:item,note:''} : item;
}

function cover(kind) {
  return '<span class="shelf-cover" data-kind="'+kind+'" aria-hidden="true"><span>'+pixelIcon(kind)+'</span></span>';
}

export function shelfCategories(collections) {
  return Object.entries(collectionKinds).map(([kind,title]) => ({
    kind, title,
    items: collections.filter(group => collectionKind(group) === kind)
      .flatMap(group => (group.items ?? []).map(collectionEntry)),
  }));
}

export function collectionShelf(categories) {
  return `<section class="panel panel-pad collection-shelf" id="collections" aria-labelledby="collections-heading">
    <h2 class="section-title" id="collections-heading">مجموعه‌های شخصی</h2>
    <div class="shelf-cabinet">${categories.map(({kind,title,items}) => `
      <button type="button" class="shelf-category" data-shelf-kind="${kind}" aria-haspopup="dialog">
        <span class="shelf-display">${cover(kind)}</span>
        <span class="shelf-panel-label">
          <strong>${title}</strong>
          <small>${fa.format(items.length)} مورد</small>
          <i data-icon="arrow"></i>
        </span>
      </button>`).join('')}</div>
  </section>`;
}

async function openCollection({kind,title,items}) {
  const {dialog, content} = modal(title, items.length ? `
    <ul class="collection-works">
      ${items.map(item => `<li class="collection-work">
        <div class="collection-work-image">
          ${item.image?.file ? '<img src="'+esc(asset(item.image.file))+'" alt="" loading="lazy">' : cover(kind)}
          ${item.image?.key ? '<img data-work-photo="'+esc(item.image.key)+'" alt="" hidden>' : ''}
        </div>
        <h3 dir="auto">${esc(item.title)}</h3>
      </li>`).join('')}
    </ul>` : '<p class="empty">هنوز اثری به این مجموعه اضافه نشده.</p>');
  const view = $('.collection-works',content);
  const urls = [];
  dialog.classList.add('collection-dialog');
  dialog.addEventListener('close', () => {
    dialog.classList.remove('collection-dialog');
    for (const url of urls) URL.revokeObjectURL(url);
  }, {once:true});
  if (!view) return;
  const images = $$('[data-work-photo]',view);
  const files = await readCollectionPhotos(images.map(image => image.dataset.workPhoto)).catch(() => new Map());
  if (!view.isConnected || !dialog.open) return;
  for (const image of images) {
    const file = files.get(image.dataset.workPhoto);
    if (!file) continue;
    const url = URL.createObjectURL(file);
    urls.push(url);
    image.src = url;
    image.hidden = false;
    image.previousElementSibling.hidden = true;
  }
}

export function bindCollectionShelf(root, categories) {
  for (const [index, button] of $$('[data-shelf-kind]', root).entries()) {
    button.addEventListener('click', () => openCollection(categories[index]));
  }
}
