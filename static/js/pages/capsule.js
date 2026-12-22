import { $, asset, bindForm, esc, fa, html, modal, notify } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { capsuleDate } from '../services/capsule-store.js';

const dateFormat = new Intl.DateTimeFormat('fa-IR',{dateStyle:'long',timeZone:'UTC'});
const displayDate = value => dateFormat.format(new Date(value+'T00:00:00Z'));

function openCapsule(item, sample = false) {
  const {dialog, content} = modal(item.title,
    '<div class="form-grid"><p>خبر باز شدن کپسول برای این ایمیل‌هاست:</p><ul class="capsule-recipients">'+
    item.recipients.map(email=>'<li><bdi dir="ltr">'+esc(email)+'</bdi></li>').join('')+
    '</ul>'+(item.message ? '<p class="message-text">'+esc(item.message)+'</p>' : '')+
    '<div class="capsule-media form-grid"></div><p class="capsule-status">این پیش‌نمایشِ باز شدن کپسوله. ارسال ایمیل توی نسخهٔ نمایشی شبیه‌سازی می‌شه.</p></div>');
  const urls = [];
  for (const [type,value] of [['audio',item.audio],['video',item.video]]) {
    if (!value) continue;
    const player = document.createElement(type);
    const url = sample ? asset(value) : URL.createObjectURL(value);
    if (!sample) urls.push(url);
    player.src = url;
    player.controls = true;
    player.preload = 'metadata';
    player.playsInline = true;
    player.setAttribute('aria-label',type==='audio'?'صدای داخل کپسول':'ویدیوی داخل کپسول');
    $('.capsule-media',content).append(player);
  }
  dialog.addEventListener('close',()=>{
    for (const player of content.querySelectorAll('audio,video')) player.pause();
    for (const url of urls) URL.revokeObjectURL(url);
  },{once:true});
}

export async function init() {
  const form = $('#capsule-form');
  const list = $('#capsule-list');
  const date = form.elements.opensOn;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate()+1);
  date.min = capsuleDate(tomorrow);
  let items = [];
  const hint = $('#capsule-date-hint');
  date.addEventListener('input',()=>{
    hint.textContent = date.value && date.valueAsDate ? displayDate(date.value) : 'تاریخ رو انتخاب کن.';
  });

  function render() {
    const now = capsuleDate();
    html(list,items.length ? items.map(item=>{
      const ready = item.opensOn<=now;
      return '<article class="capsule-entry"><div><h3>'+esc(item.title)+'</h3><p><time datetime="'+esc(item.opensOn)+'">'+displayDate(item.opensOn)+'</time> · '+fa.format(item.recipients.length)+' نفر</p></div>'+
        (ready ? '<button class="button" type="button" data-open-capsule="'+esc(item.id)+'">باز کردن کپسول</button>' : '<span class="capsule-status"><i data-icon="hourglass"></i> هنوز بسته‌ست</span>')+'</article>';
    }).join('') : '<p class="empty">هنوز کپسولی نساختی.</p>');
  }

  $('#sample-capsule').addEventListener('click',()=>openCapsule({
    title:'برای تولد هجده‌سالگیت', recipients:['birthday@example.test'],
    message:'امروز دارم از روزی برات می‌نویسم که هنوز خیلی کوچولویی. امیدوارم وقتی این پیام رو می‌بینی، کلی قصه داشته باشی که برام تعریف کنی. تولدت مبارک!',
    audio:'media/melody.wav', video:'media/night.webm',
  },true));
  list.addEventListener('click',event=>{
    const button = event.target.closest('[data-open-capsule]');
    const item = button && items.find(record=>record.id===button.dataset.openCapsule);
    if (item && item.opensOn<=capsuleDate()) openCapsule(item);
  });
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && items.length) render();
  });
  bindForm(form,async data=>{
    const recipients = [...new Set(data.recipients.split(',').map(email=>email.trim()).filter(Boolean))];
    const record = await api.saveCapsule({...data,recipients});
    items = [...items,record].sort((a,b)=>a.opensOn.localeCompare(b.opensOn));
    form.reset();
    hint.textContent = 'تاریخ رو انتخاب کن.';
    render();
    notify('کپسولت بسته شد و توی این مرورگر موند.');
  });
  try {
    items = await api.listCapsules();
    render();
    form.inert = false;
  } catch (error) {
    html(list,'<p class="empty">'+esc(error.message)+'</p>');
  }
}

