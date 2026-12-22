import { $, $$, bindForm, esc, yearFa, html, notify, params, route } from '../core/ui.js';
import { attachLocalMedia } from '../components/local-media.js';
import { api } from '../services/api-client.js';
import { getMemorialVoice, saveMemorialVoice } from '../services/memorial-voice-store.js';
import { collectionEntry, collectionKind, collectionKinds } from '../components/collection-shelf.js';
import { discardCollectionPhotos, saveCollectionPhotos } from '../services/collection-photo-store.js';
import { gallery } from '../mock-data/catalog.js';
import { plotFromId } from '../garden/master-tile.js';

const labels = {biography:'زندگی‌نامه',gallery:'آلبوم عکس',timeline:'خط زمانی',collections:'مجموعه‌ها'};
const controls = '<button type="button" class="button quiet" data-remove>حذف</button>';

export async function init() {
  const form = $('#memorial-editor');
  const [record,dashboard] = await Promise.all([api.draft(params.get('id')),api.dashboard()]);
  if (params.has('id') && !record) notify('پیش‌نویس موردنظر پیدا نشد.');
  if (record) $('#editor-title').textContent = 'ویرایش یادبود '+record.name;
  let id = record?.id;
  const order = [...new Set([...(record?.order ?? []),...Object.keys(labels)])];
  const savedShelfEntries = new WeakMap();
  const voiceInput = $('#editor-voice');
  const voiceNote = $('#editor-voice-note');
  const removeVoice = $('#editor-remove-voice');
  const voiceHint = voiceNote.textContent;
  let savedVoice = id ? await getMemorialVoice(id).catch(() => null) : null;
  function showVoice() {
    $('#editor-remove-voice-row').hidden = !savedVoice;
    voiceNote.textContent = savedVoice ? 'صدای فعلی: '+savedVoice.name+' · '+voiceHint : voiceHint;
  }
  voiceInput.addEventListener('change', () => { if (voiceInput.files.length) removeVoice.checked = false; });
  removeVoice.addEventListener('change', () => { if (removeVoice.checked) voiceInput.value = ''; });
  showVoice();
  form.elements.born.value = 1378;
  form.elements.died.value = 1404;
  for (const key of ['name','city','role','quote','biography','born','died','visibility','plot']) {
    if (key==='plot') {
      for (const id of dashboard.plots) {
        const used = dashboard.drafts.some(item=>item.id!==record?.id && item.published && item.plot===id);
        if (!used) form.elements.plot.add(new Option(plotFromId(id)?.label ?? id,id));
      }
    }
    if (record?.[key] != null) form.elements[key].value = record[key];
  }

  const media = $('#editor-media-options');
  html(media,gallery.filter(item=>item.kind==='photo').map(item=>'<label class="inline-label"><input type="checkbox" name="media" value="'+item.id+'" '+(record?.gallery?.some(entry=>entry.id===item.id) ? 'checked' : '')+'> '+esc(item.title)+'</label>').join(''));
  attachLocalMedia($('#editor-media'),$('#editor-media-preview'));

  function add(where,markup) {
    const row = document.createElement('div');
    row.className = 'editor-row form-grid';
    html(row,markup+controls);
    $(where).append(row);
    $('[data-remove]',row).addEventListener('click',()=>row.remove());
    return row;
  }

  const eventRow = (item={}) => add('#editor-events',
    '<div class="field-row"><label>سال<input data-year type="number" min="1200" max="1500" value="'+esc(item.year ?? 1395)+'" required></label>'+
    '<label>عنوان رویداد<input data-title maxlength="90" value="'+esc(item.title ?? '')+'" required></label></div>'+
    '<label>شرح رویداد<textarea data-text maxlength="500">'+esc(item.text ?? '')+'</textarea></label>'+
    '<label>عکس نمونه<select data-art><option value="">بدون عکس</option>'+gallery.filter(media=>media.kind==='photo').map(media=>'<option value="'+media.art+'" '+(item.media===media.art?'selected':'')+'>'+media.title+'</option>').join('')+'</select></label>');
  function collectionRow(group={}) {
    const kind = group.title ? collectionKind(group) : 'book';
    const row = add('#editor-collections', `
      <label>نوع مجموعه<select data-kind>${Object.entries(collectionKinds).map(([key,title]) =>
          '<option value="'+key+'" '+(key===kind ? 'selected' : '')+'>'+title+'</option>').join('')}
        ${kind==='archive' ? '<option value="archive" selected>'+esc(group.title)+'</option>' : ''}
      </select></label>
      <div class="form-grid" data-collection-entries></div>
      <div><button class="button" type="button" data-add-shelf-item><i data-icon="plus"></i> افزودن مورد</button></div>`);
    row.dataset.originalTitle = group.title ?? '';
    const entries = $('[data-collection-entries]',row);

    function addEntry(raw='') {
      const item = collectionEntry(raw);
      const entry = document.createElement('div');
      entry.className = 'collection-item-editor form-grid';
      savedShelfEntries.set(entry,item);
      html(entry, `
        <div class="field-row">
          <label>اسم اثر<input data-item-title maxlength="100" value="${esc(item.title)}" required></label>
          <label>عکس اثر<input type="file" data-item-image accept="image/*"></label>
        </div>
        <label class="inline-label" data-remove-work-image-row ${item.image ? '' : 'hidden'}>
          <input type="checkbox" data-remove-work-image> حذف عکس فعلی
        </label>
        <div><button type="button" class="button quiet" data-remove-shelf-item>حذف مورد</button></div>`);
      entries.append(entry);
      const photo = $('[data-item-image]',entry);
      const removePhoto = $('[data-remove-work-image]',entry);
      photo.addEventListener('change',()=>{ if (photo.files.length) removePhoto.checked = false; });
      removePhoto.addEventListener('change',()=>{ if (removePhoto.checked) photo.value = ''; });
      $('[data-remove-shelf-item]',entry).addEventListener('click',()=>entry.remove());
      return $('[data-item-title]',entry);
    }

    for (const item of group.items ?? ['']) addEntry(item);
    $('[data-add-shelf-item]',row).addEventListener('click',()=>addEntry().focus());
    return row;
  }
  const contributorRow = (item={}) => add('#editor-contributors',
    '<div class="field-row"><label>همکار نمونه<select data-name><option '+(item.name==='آراد نمونه'?'selected':'')+'>آراد نمونه</option><option '+(item.name==='مریم نمونه'?'selected':'')+'>مریم نمونه</option></select></label>'+
    '<label>نقش<select data-role><option value="writer">ثبت خاطره</option><option value="editor" '+(item.role==='editor'?'selected':'')+'>ویرایش آزمایشی</option></select></label></div>');
  for (const item of record?.timeline ?? []) eventRow(item);
  for (const item of record?.collections ?? []) collectionRow(item);
  for (const item of record?.contributors ?? []) contributorRow(item);
  const adders = {event:eventRow,collection:collectionRow,contributor:contributorRow};
  for (const button of $$('[data-add]',form)) button.addEventListener('click',()=> $('input,select',adders[button.dataset.add]()).focus());

  function renderOrder() {
    html($('#editor-order'),order.map((key,index)=>'<li><span>'+labels[key]+'</span><div class="actions"><button type="button" class="button" data-sort="'+index+'" data-offset="-1" '+(index===0?'disabled':'')+' aria-label="بردن '+labels[key]+' به بالا">↑</button><button type="button" class="button" data-sort="'+index+'" data-offset="1" '+(index===order.length-1?'disabled':'')+' aria-label="بردن '+labels[key]+' به پایین">↓</button></div></li>').join(''));
  }
  renderOrder();
  $('#editor-order').addEventListener('click',event=>{
    const button = event.target.closest('[data-sort]');
    if (!button) return;
    const index = Number(button.dataset.sort);
    const next = index+Number(button.dataset.offset);
    [order[index],order[next]] = [order[next],order[index]];
    renderOrder();
    ($('#editor-order [data-sort="'+next+'"][data-offset="'+button.dataset.offset+'"]:not(:disabled)') ?? $('#editor-order [data-sort="'+next+'"]:not(:disabled)'))?.focus();
  });

  bindForm(form,async (data,element,event)=>{
    const born = Number(data.born);
    const died = Number(data.died);
    if (!data.name.trim() || !data.city.trim()) throw new Error('اسم و شهر رو بنویس.');
    if (died<born) throw new Error('سال درگذشت باید پس از سال تولد یا در همان سال باشد.');
    const timeline = $$('#editor-events .editor-row').map(row=>({
      year:Number($('[data-year]',row).value), title:$('[data-title]',row).value.trim(),
      text:$('[data-text]',row).value.trim(), media:$('[data-art]',row).value,
    })).sort((a,b)=>a.year-b.year);
    if (timeline.some(item=>!item.title || item.year<born || item.year>died)) {
      throw new Error('اسم اتفاق رو بنویس و سالش رو بین '+yearFa.format(born)+' تا '+yearFa.format(died)+' وارد کن.');
    }
    const pendingPhotos = [];
    const shelfChanges = new Map();
    const collections = $$('#editor-collections .editor-row').map(row=>{
      const icon = $('[data-kind]',row).value;
      return {
        title:collectionKinds[icon] ?? row.dataset.originalTitle,
        icon,
        items:$$('.collection-item-editor',row).map(entry=>{
          const previousItem = savedShelfEntries.get(entry);
          const file = $('[data-item-image]',entry).files[0];
          let image = $('[data-remove-work-image]',entry).checked ? null : previousItem.image;
          if (file) {
            if (!file.type.startsWith('image/') || file.type==='image/svg+xml' || !file.size || file.size>8 * 1024 * 1024) {
              throw new Error('برای عکس اثر، یه فایل تصویری معمولی تا ۸ مگابایت انتخاب کن.');
            }
            image = {key:crypto.randomUUID()};
            pendingPhotos.push({key:image.key,file});
          }
          const item = {...previousItem,title:$('[data-item-title]',entry).value.trim(),image};
          shelfChanges.set(entry,item);
          return item;
        }),
      };
    });
    if (collections.some(group=>!group.title || !group.items.length || group.items.some(item=>!item.title))) {
      throw new Error('برای هر مجموعه یه اسم و حداقل یه مورد بنویس.');
    }
    const contributors = $$('#editor-contributors .editor-row').map(row=>({name:$('[data-name]',row).value,role:$('[data-role]',row).value}));
    const hiddenMediaIds = (record?.gallery ?? []).filter(item=>item.kind!=='photo').map(item=>item.id);
    const mediaIds = [...new FormData(element).getAll('media'),...hiddenMediaIds];
    const newVoice = voiceInput.files[0];
    if (newVoice && (!newVoice.type.startsWith('audio/') || !newVoice.size || newVoice.size > 20 * 1024 * 1024)) {
      throw new Error('یه فایل صوتی تا ۲۰ مگابایت انتخاب کن.');
    }
    try { await saveCollectionPhotos(pendingPhotos); }
    catch { throw new Error('ذخیرهٔ عکس آثار توی مرورگر انجام نشد.'); }
    let next;
    try {
      next = await api.saveDraft({...data,id,born,died,timeline,collections,order,contributors,mediaIds,name:data.name.trim(),city:data.city.trim()});
    } catch (error) {
      await discardCollectionPhotos(pendingPhotos).catch(()=>{});
      throw error;
    }
    for (const [entry,item] of shelfChanges) {
      savedShelfEntries.set(entry,item);
      $('[data-item-image]',entry).value = '';
      $('[data-remove-work-image]',entry).checked = false;
      $('[data-remove-work-image-row]',entry).hidden = !item.image;
    }
    id = next.id;
    history.replaceState(null,'',route('editor',{id}));
    if (newVoice || removeVoice.checked) {
      try { await saveMemorialVoice(id,newVoice ?? null); }
      catch { throw new Error('ذخیرهٔ صدا توی مرورگر انجام نشد. دوباره امتحان کن.'); }
      savedVoice = newVoice ?? null;
      voiceInput.value = '';
      removeVoice.checked = false;
      showVoice();
    }
    if (event.submitter?.hasAttribute('data-preview')) {
      location.href = route('memorial',{id,preview:1});
      return;
    }
    $('#editor-title').textContent = 'ویرایش یادبود '+next.name;
    notify(next.published ? 'یادبود در جست‌وجوی آزمایشی منتشر شد.' : 'پیش‌نویس آزمایشی ذخیره شد.');
  });
  form.inert = false;
}

