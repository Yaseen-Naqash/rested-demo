import { $, bindForm, esc, fa, html, jumpToHash, notify, route } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { plotFromId } from '../garden/master-tile.js';

const empty = text => '<p class="empty">'+text+'</p>';
const link = (page,text,query={}) => '<a class="button" href="'+route(page,query)+'">'+text+'</a>';
const section = (id,title,body) => '<section id="'+id+'" class="panel panel-pad"><h2>'+title+'</h2>'+body+'</section>';
const lines = values => '<ul class="dashboard-list">'+values.map(value=>'<li>'+value+'</li>').join('')+'</ul>';

export async function init() {
  const data = await api.dashboard();
  const {profile,plots,drafts,farewell,legacy,notifications,purchases,contributions} = data;
  $('#dashboard-title').textContent = 'پیشخوان '+profile.name;
  $('#dashboard-description').textContent = 'یادبودها و کارهایی که توی باغ انجام دادی، اینجا هستن.';
  const plotLabel = id => '<bdi dir="ltr">'+esc(plotFromId(id)?.label ?? id)+'</bdi>';
  html($('#dashboard-content'),[
    section('overview','نمای کلی','<div class="dashboard-overview">'+[[plots.length,'قطعهٔ باغ','map'],[drafts.length,'یادبود ساخته‌شده','memorial'],[contributions.length,'مشارکت','flower']].map(([count,label,icon])=>'<div><i data-icon="'+icon+'"></i><strong>'+fa.format(count)+'</strong><span>'+label+'</span></div>').join('')+'</div>'),
    section('plots','قطعه‌های من',plots.length ? lines(plots.map(id=>plotLabel(id)+link('garden','دیدن در باغ',{plot:id}))) : empty('قطعه‌ای نداری.')),
    section('memorials','یادبودهای من', '<div class="actions">'+link('editor','ساخت یادبود')+'</div>'+
      (drafts.length ? lines(drafts.map(item=>'<div><strong>'+esc(item.name)+'</strong><p>'+(item.published?'منتشرشده در نمونه':'پیش‌نویس خصوصی')+'</p></div><div class="actions">'+link('editor','ویرایش',{id:item.id})+link('memorial','پیش‌نمایش',{id:item.id,preview:1})+'</div>')) : empty('هنوز یادبودی نساختی.'))),
    section('messages','پیام‌ها و میراث',lines([
      '<span>پیام‌های وداع · '+fa.format(farewell.length)+' مورد</span>'+link('farewell','مدیریت پیام‌ها'),
      '<span>میراث دیجیتال · '+fa.format(legacy.length)+' مورد</span>'+link('legacy','دیدن صندوق'),
      '<span>پیام‌هایی برای یه روز توی آینده</span>'+link('capsule','کپسول زمان'),
    ])),
    section('contributions','مشارکت‌ها',contributions.length ? lines(contributions.map(item=>
      '<div><strong>'+esc(item.name || 'یادبود نمونه')+'</strong><p>'+esc(item.text || 'ادای احترام در باغ')+'</p></div>'+link('memorial','دیدن یادبود',{id:item.id})
    )) : empty('هنوز خاطره یا ادای احترامی ثبت نکردی.')),
    section('notifications','اعلان‌ها',lines(notifications.map(item=>'<div><strong>'+esc(item.title)+'</strong><p>'+esc(item.text)+'</p></div>'))),
    section('history','تاریخچهٔ خرید آزمایشی',purchases.length ? lines(purchases.map(item=>'<div>'+plotLabel(item.plot)+'<p>'+esc(item.date)+'</p></div><strong>'+fa.format(item.price)+' تومان</strong>')) : empty('خرید آزمایشی ثبت نشده است.')),
    section('settings','تنظیمات حساب نمونه','<form id="settings-form" method="post" class="form-grid"><div class="field-row"><label>نام نمایشی نمونه<input name="name" maxlength="40" value="'+esc(profile.name)+'" required></label><label>شهر نمونه<input name="city" maxlength="30" value="'+esc(profile.city)+'" required></label></div><p class="feedback" role="status"></p><div><button type="submit" class="button primary">ذخیرهٔ تنظیمات نمونه</button></div></form>'),
  ].join(''));
  bindForm($('#settings-form'),async data=>{
    if (!data.name.trim() || !data.city.trim()) throw new Error('نام نمایشی و شهر نمونه را وارد کن.');
    const updated=await api.preferences({name:data.name.trim(),city:data.city.trim()});
    $('#dashboard-title').textContent='پیشخوان '+updated.name;
    notify('تنظیمات نمونه ذخیره شد.');
  });
  jumpToHash();
}

