import { $, bindForm, html, route } from '../core/ui.js';
import { api } from '../services/api-client.js';

const links = {
  login:[['recovery','بازیابی رمز'],['register','ثبت‌نام']],
  register:[['login','ورود به حساب نمونه']],
  recovery:[['login','برگشت به ورود']],
  verification:[['login','برگشت به ورود']],
};
export function init() {
  const root = $('#account-form');
  const step = root.dataset.step;
  if (step === 'confirmation') {
    html(root,'<a class="button primary" href="'+route('dashboard')+'">رفتن به پیشخوان <i data-icon="arrow"></i></a>');
    return;
  }
  const verify = step==='verification';
  const display = verify ? '<label>کد نمایشی<input type="text" name="code" inputmode="numeric" autocomplete="off" maxlength="6" required dir="ltr"></label>' :
    (step==='register' ? '<label>نام نمایشی<input value="یاسین نمونه" readonly></label>' : '')+
    '<label>ایمیل حساب نمونه<input type="email" value="demo@example.test" dir="ltr" readonly></label>'+
    (step==='login' || step==='register' ? '<label>رمز عبور نمونه<input type="password" value="sample-demo" readonly autocomplete="off"></label>' : '');
  html(root,'<form method="post" class="form-grid">'+display+'<p class="feedback" role="status"></p><button class="button primary" type="submit">'+(verify?'تأیید کد':'ادامه با حساب نمونه')+'</button></form><div class="actions account-links">'+
    links[step].map(([page,title])=>'<a class="button quiet" href="'+route(page)+'">'+title+'</a>').join('')+'</div>');
  bindForm($('form',root),async data=>{
    if (verify && data.code.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))!=='123456') throw new Error('کد نمونه درست نیست.');
    await api.accountStep(step);
    location.href = route(verify ? 'confirmation' : 'verification');
  });
}

