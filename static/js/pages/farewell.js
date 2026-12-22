import { $, bindForm, esc, html, modal, notify } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { attachLocalMedia } from '../components/local-media.js';
import { mediaMarkup } from '../components/media.js';
import { gallery } from '../mock-data/catalog.js';

const kindLabels = {text:'متن',audio:'صدا',video:'ویدیو'};
const visibility = value => value==='public'?'عمومی':'خصوصی';

export async function init() {
  const form = $('#farewell-form');
  const list = $('#farewell-drafts');
  let drafts = await api.farewell();
  let selected = '';
  attachLocalMedia($('#farewell-file'),$('#farewell-file-preview'));
  function render() {
    html(list,drafts.length ? drafts.map(item=>'<article><div><h3>'+esc(item.title)+'</h3><p>'+kindLabels[item.kind]+' · '+visibility(item.visibility)+' · در حد پیش‌نویس</p></div><div class="actions">'+
      ['edit','preview','remove'].map((action,i)=>'<button type="button" class="button" data-action="'+action+'" data-id="'+item.id+'">'+['ویرایش','دیدن','حذف'][i]+'</button>').join('')+
      '</div></article>').join('') : '<p class="empty">پیش‌نویسی نداری.</p>');
  }
  function preview(item) {
    const media = gallery.find(entry=>entry.kind===item.kind);
    const {dialog} = modal(item.title || 'پیام نمونه','<p>گیرنده: '+esc(item.recipient)+' · '+visibility(item.visibility)+'</p><p class="message-text">'+esc(item.body)+'</p>'+(media ? mediaMarkup(media) : '')+'<p class="muted">وضعیت ارسال: نمونهٔ آماده‌سازی</p>');
    dialog.addEventListener('close',()=>$('audio,video',dialog)?.pause(),{once:true});
  }
  function reset() {
    selected = '';
    form.reset();
    $('#farewell-file').dispatchEvent(new Event('change'));
  }
  $('#farewell-new').addEventListener('click',()=>{reset(); form.elements.title.focus();});
  $('#farewell-preview').addEventListener('click',()=>{if (form.reportValidity()) preview(Object.fromEntries(new FormData(form)));});
  form.elements.recipient.addEventListener('change',()=>{form.elements.phone.value=form.elements.recipient.selectedIndex===0?'09•••••••00':'09•••••••11';});
  list.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');
    if (!button) return;
    const item=drafts.find(entry=>entry.id===button.dataset.id);
    if (!item) return;
    if (button.dataset.action==='preview') preview(item);
    if (button.dataset.action==='edit') {
      reset();
      selected=item.id;
      for (const [name,value] of Object.entries(item)) if (form.elements[name]) form.elements[name].value=value;
      form.elements.title.focus();
    }
    if (button.dataset.action==='remove') {
      const {dialog,content} = modal('حذف پیش‌نویس','<p>'+esc(item.title)+'</p><form class="form-grid"><p class="feedback" role="status"></p><button class="button primary" type="submit">حذف پیش‌نویس نمونه</button></form>');
      bindForm($('form',content),async ()=>{
        drafts=await api.deleteFarewell(item.id);
        if (selected===item.id) reset();
        dialog.close(); render(); notify('پیش‌نویس حذف شد.');
      });
    }
  });
  bindForm(form,async data=>{
    if (!data.title.trim() || !data.body.trim()) throw new Error('اسم و متن پیام نمونه رو بنویس.');
    const item=await api.saveFarewell({...data,id:selected,title:data.title.trim(),body:data.body.trim()});
    drafts=[item,...drafts.filter(entry=>entry.id!==item.id)];
    selected=item.id;
    render();
    notify('پیش‌نویس نمونه ذخیره شد.');
  });
  render();
  form.inert = false;
}

