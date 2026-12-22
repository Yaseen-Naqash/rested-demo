import { $, bindForm, esc, html, modal, notify } from '../core/ui.js';
import { pixelIcon } from '../core/icons.js';
import { api } from '../services/api-client.js';

const recipients = ['', 'آراد نمونه','مریم نمونه'];
const types = {game:'بازی',gallery:'آرشیو تصویری',archive:'پروژهٔ شخصی',letter:'شبکهٔ اجتماعی'};
const phone = name => name==='مریم نمونه' ? '09•••••••11' : name ? '09•••••••00' : '—';

export async function init() {
  let {items,recipient} = await api.legacy();
  let selected = '';
  const grid = $('#inventory');
  const recipientForm = $('#legacy-recipient');
  recipientForm.elements.recipient.value = recipient;
  function paint() {
    html(grid,items.map(item=>'<button type="button" class="inventory-slot" data-item="'+esc(item.id)+'" title="'+esc(item.type)+'" aria-pressed="'+(selected===item.id)+'">'+pixelIcon(item.icon)+'<span>'+esc(item.title)+'</span></button>').join('')+
      '<button class="inventory-slot empty-slot" data-new type="button"><i data-icon="plus"></i> افزودن نمونه</button>'+
      '<span class="inventory-slot blank-slot" aria-hidden="true"></span>'.repeat(Math.max(0,8-items.length-1)));
    const item = items.find(entry=>entry.id===selected);
    html($('#legacy-selection'),item ? '<h3>'+esc(item.title)+'</h3><p>گیرنده: '+esc(item.recipient || recipient || 'تعیین نشده')+'</p>' : '<p>روی یه خونه از صندوق بزن تا ببینی توش چیه.</p>');
  }

  function detail(item={}) {
    selected = item.id ?? '';
    paint();
    $('[data-item="'+selected+'"]',grid)?.focus();
    const options = Object.entries(types).map(([key,title])=>'<option value="'+key+'" '+(item.icon===key?'selected':'')+'>'+title+'</option>').join('');
    const {dialog,content} = modal(item.title || 'افزودن دارایی نمونه','<form method="post" class="form-grid">'+
      '<label>عنوان نمونه<input name="title" value="'+esc(item.title ?? 'یادگاری نمونه')+'" maxlength="55" required></label>'+
      '<label>نوع حساب یا دارایی<select name="icon">'+options+'</select></label>'+
      '<div class="field-row"><label>نام کاربری نمونه<input dir="ltr" value="'+esc(item.username ?? 'demo@example.test')+'" readonly></label><label>رمز عبور<input type="password" dir="ltr" value="placeholder" disabled autocomplete="off"></label></div>'+
      '<div class="field-row"><label>گیرنده<select name="recipient">'+recipients.map(name=>'<option value="'+name+'" '+(item.recipient===name?'selected':'')+'>'+(name || 'گیرندهٔ پیش‌فرض')+'</option>').join('')+
      '</select></label><label>تلفن نمونه<input name="phone" dir="ltr" value="'+phone(item.recipient||recipient)+'" readonly></label></div>'+
      '<label>شرح نمونه<input name="description" maxlength="160" value="'+esc(item.description ?? 'مورد نمایشی صندوق میراث')+'"></label><label>پیام نمونه<textarea name="note" maxlength="350">'+esc(item.note ?? '')+'</textarea></label>'+
      '<p class="feedback" role="status"></p><div class="actions"><button type="submit" class="button primary">ذخیرهٔ مورد نمونه</button>'+(item.id?'<button class="button quiet" type="button" data-delete>حذف مورد</button>':'')+'</div></form>');
    const form = $('form',content);
    form.elements.recipient.addEventListener('change',()=>{form.elements.phone.value = phone(form.elements.recipient.value||recipient);});
    $('[data-delete]',content)?.addEventListener('click',async event=>{
      event.currentTarget.disabled=true;
      const response=await api.saveLegacy(items.filter(entry=>entry.id!==item.id),recipient);
      items=response.items;
      selected='';
      dialog.close(); paint(); notify('مورد نمونه حذف شد.');
    });
    bindForm(form,async data=>{
      if (!data.title.trim()) throw new Error('یه اسم نمونه بنویس.');
      const next = {
        id:item.id ?? crypto.randomUUID(),title:data.title.trim(),type:types[data.icon],icon:data.icon,
        username:item.username ?? 'demo@example.test',recipient:data.recipient,phone:phone(data.recipient),
        note:data.note,description:data.description,
      };
      const update = item.id ? items.map(entry=>entry.id===item.id ? next : entry) : [...items,next];
      ({items} = await api.saveLegacy(update,recipient));
      selected=next.id;
      dialog.close(); paint(); $('[data-item="'+selected+'"]',grid)?.focus(); notify('مورد نمونه ذخیره شد.');
    });
  }

  grid.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-new')) detail();
    else {
      const item=items.find(entry=>entry.id===button.dataset.item);
      if (item) detail(item);
    }
  });
  $('#legacy-add').addEventListener('click',()=>detail());
  bindForm(recipientForm,async data=>{
    ({recipient} = await api.saveLegacy(items,data.recipient));
    paint(); notify('گیرندهٔ پیش‌فرض ذخیره شد.');
  });
  paint();
  $('#legacy-add').disabled = false;
  recipientForm.inert = false;
}

