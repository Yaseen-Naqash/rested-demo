import { api } from '../services/api-client.js';
import { $, bindForm, esc, modal, notify } from '../core/ui.js';
import { pixelIcon } from '../core/icons.js';

export function offer(id,kind,onAdded) {
  const isCandle = kind === 'candles';
  const isFlower = kind === 'flowers';
  const request = kind === 'contribute';
  const title = isCandle ? 'روشن کردن شمع' : isFlower ? 'گذاشتن گل' : request ? 'درخواست همکاری' : 'افزودن خاطره';
  const flower = isFlower ? '<label>گل دلخواه<select name="flower"><option>رز</option><option>لاله</option><option>یاس</option></select></label>' : '';
  const optional = isCandle || isFlower;
  const memoryFields = kind === 'memory'
    ? '<div class="field-row"><label>اسم تو<input name="author" maxlength="60" placeholder="مثلاً سارا"></label><label>نسبتت با این شخص<input name="relation" maxlength="45" placeholder="مثلاً دوست نزدیک"></label></div>'
    : '';
  const {content,dialog} = modal(title,
    '<form class="form-grid">'+flower+memoryFields+'<label>'+(optional ? 'پیام کوتاه (اختیاری)' : request ? 'پیشنهادت برای همکاری' : 'خاطرهٔ تو')+
    '<textarea name="message" maxlength="400" '+(optional?'':'required')+' placeholder="یه متن نمونه بنویس…"></textarea></label><p class="feedback" role="status"></p><button type="submit" class="button primary">'+title+'</button></form>');
  bindForm($('form',content),async data=>{
    if (!optional && !data.message.trim()) throw new Error('متن پیامت رو بنویس.');
    const entry = await api.tribute(id,kind,data.message,data.flower,{author:data.author,relation:data.relation});
    await onAdded?.(entry);
    if (optional) {
      content.innerHTML = '<div class="celebration '+(isCandle ? 'candle-placement' : 'flower-placement')+'">'+
        (isCandle ? '<span class="candle-art"><b></b></span>' : pixelIcon('flower'))+
        '<p>'+esc(isCandle ? 'شمع به یادگار روشن شد.' : data.flower+' توی باغ به یادگار موند.')+'</p>'+
        '<form method="dialog"><button class="button">پایان</button></form></div>';
      $('button',content).focus();
    } else {
      dialog.close();
      notify(request ? 'درخواست نمونه ثبت شد.' : 'خاطره ثبت شد.');
    }
  });
}

