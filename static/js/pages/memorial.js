import { $, $$, art, esc, fa, yearFa, html, jumpToHash, modal, notify, params, route } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { offer } from '../components/tributes.js';
import { pixelIcon } from '../core/icons.js';
import { bindTimelinePreview, lifeEvents, timelinePreview } from '../components/life-timeline.js';
import { bindMemorialAlbum, memorialAlbum } from '../components/photo-album.js';
import { bindVoicePlayer, voicePlayer } from '../components/memorial-voice.js';
import { getMemorialVoice } from '../services/memorial-voice-store.js';
import { bindCollectionShelf, collectionShelf, shelfCategories } from '../components/collection-shelf.js';
import { initPageParticles } from '../animations/page-particles.js';

const period = record => [record.born,record.died].filter(Boolean).map(year=>yearFa.format(year)).join(' تا ');

async function load(id) {
  if (params.get('preview')==='1') {
    const draft = await api.draft(id);
    if (draft) return draft;
  }
  return api.memorial(id);
}

export async function init() {
  const content = $('#memorial-content');
  const id = params.get('id') || 'm1';
  let record;
  try { record = await load(id); }
  catch (error) {
    html(content,'<div class="wrap section empty">'+esc(error.message)+' <a class="button" href="'+route('search')+'">فهرست یادبودها</a></div>');
    content.removeAttribute('aria-busy');
    return;
  }
  document.title = record.name+' | رستد';
  const events = lifeEvents(record);
  const timeline = timelinePreview(events);
  const photos = (record.gallery ?? []).filter(item => item.kind === 'photo');
  const gallery = memorialAlbum(photos);
  const localVoice = !record.voice && await getMemorialVoice(id).catch(() => null);
  const voice = localVoice ? {blob:localVoice} : record.voice;
  const categories = shelfCategories(record.collections ?? []);
  const collections = collectionShelf(categories);
  const biography = '<section class="panel panel-pad biography" id="biography"><div><h2><i data-icon="book"></i> زندگی‌نامه</h2><p>'+esc(record.biography || 'هنوز زندگی‌نامه‌ای ننوشته‌ایم.')+'</p></div><img src="'+art('controller')+'" alt="" width="480" height="240" loading="lazy"></section>';
  const sections = {biography,gallery,timeline,collections};
  const ordered = [...new Set([...(record.order ?? []),...Object.keys(sections)])].map(section=>sections[section] ?? '').join('');
  const pending = params.get('preview')==='1' && !record.published;
  const baseActions = pending ? '<a class="button" href="'+route('editor',{id})+'">برگشت به ویرایش</a>' :
    '<button type="button" class="button primary" data-tribute="memory"><i data-icon="edit"></i> افزودن خاطره</button><button type="button" class="button" data-tribute="candles"><i data-icon="candle"></i> روشن کردن شمع</button><button type="button" class="button" data-tribute="flowers"><i data-icon="flower"></i> گذاشتن گل</button><button type="button" class="button icon-button" data-share aria-label="اشتراک‌گذاری"><i data-icon="share"></i></button>';

  html(content,'<div class="falling-leaves" aria-hidden="true"></div>'+
    '<header class="memorial-cover"><div class="hero-embers" aria-hidden="true"></div><div class="wrap memorial-intro"><figure class="portrait"><img src="'+art(record.art)+'" alt="تصویر یادبود '+esc(record.name)+'" width="240" height="250"></figure><div class="memorial-name"><div class="eyebrow"><span class="diamond"></span> '+(pending ? 'پیش‌نمایش یادبود' : 'به یاد')+'</div><h1>'+esc(record.name)+'</h1><p>'+period(record)+' · '+esc(record.role)+'</p><blockquote>'+esc(record.quote)+'</blockquote>'+voicePlayer(voice)+'<div class="actions">'+baseActions+'</div></div></div></header>'+
    '<div class="wrap"><nav class="memorial-tabs panel" aria-label="بخش‌های یادبود">'+
    [['biography','زندگی‌نامه','book'],['life-timeline','خط زمانی','timeline'],['gallery','آلبوم عکس','gallery'],['collections','مجموعه‌ها','game'],['memories','خاطره‌ها','letter'],['tribute','ادای احترام','candle']].map(([anchor,title,icon])=>'<a href="#'+anchor+'"><i data-icon="'+icon+'"></i>'+title+'</a>').join('')+'</nav>'+
    '<div class="memorial-layout"><div class="memorial-sections">'+ordered+
    '<section class="panel panel-pad" id="memories"><h2><i data-icon="letter"></i> خاطره‌ها و پیام‌ها</h2><div id="tributes-list"></div>'+
    (pending ? '' : '<button type="button" class="button" data-tribute="contribute"><i data-icon="people"></i> درخواست همکاری</button>')+'</section></div>'+
    '<aside class="memorial-sidebar"><section class="panel panel-pad"><h2>اطلاعات یادبود</h2><dl class="facts"><div><dt>سال تولد</dt><dd>'+yearFa.format(record.born)+'</dd></div><div><dt>سال درگذشت</dt><dd>'+yearFa.format(record.died)+'</dd></div><div><dt>شهر</dt><dd>'+esc(record.city)+'</dd></div></dl>'+
    (record.plot ? '<a class="button" href="'+route('garden',{plot:record.plot})+'"><i data-icon="pin"></i> موقعیت در باغ</a>' : '')+
    '</section><section class="panel panel-pad"><h2>آدم‌های زندگی</h2><div class="people-list">'+(record.people?.map(name=>'<span><i data-icon="people"></i> '+esc(name)+'</span>').join('') || '<p>هنوز اسمی اینجا نیست.</p>')+'</div></section>'+
    '<section class="panel panel-pad" id="tribute"><h2>ادای احترام</h2><div class="tribute-totals"></div>'+(pending?'':'<div class="actions"><button type="button" class="button" data-tribute="candles"><i data-icon="candle"></i> شمع</button><button type="button" class="button" data-tribute="flowers"><i data-icon="flower"></i> گل</button></div>')+'</section></aside></div></div>');

  function updateTributes(updated) {
    html($('.tribute-totals'),'<span>'+pixelIcon('candle')+fa.format(updated.candles)+' شمع</span><span>'+pixelIcon('flower')+fa.format(updated.flowers)+' گل</span>');
    const messages = updated.tributes.filter(entry=>entry.text && entry.kind!=='contribute');
    html($('#tributes-list'),messages.length ? messages.map(entry=>`
      <article class="tribute-message">
        <header><h3>${esc(entry.author || 'بازدیدکنندهٔ باغ')}</h3>${entry.relation ? '<small>'+esc(entry.relation)+'</small>' : ''}</header>
        <p>${esc(entry.text)}</p>
      </article>`).join('') : '<p class="empty">هنوز کسی خاطره یا پیامی نذاشته.</p>');
  }

  updateTributes(record);
  bindVoicePlayer($('[data-memorial-voice]',content),voice);
  bindMemorialAlbum($('#gallery',content),photos);
  bindCollectionShelf($('#collections',content),categories);
  initPageParticles($('.memorial-cover',content), {
    emberX:{desktop:[40,50],mobile:[74,90]},
    emberY:[72,97],
    leafLanes:[[2,13],[15,34]],
  });
  bindTimelinePreview($('#life-timeline',content),events,{id,preview:params.get('preview')});
  content.removeAttribute('aria-busy');
  for (const button of $$('[data-tribute]',content)) button.addEventListener('click',()=>offer(id,button.dataset.tribute,async ()=>updateTributes(await api.memorial(id))));
  $('[data-share]',content)?.addEventListener('click',()=>{
    const url = route('memorial',{id});
    const {content:box} = modal('اشتراک‌گذاری یادبود','<label>پیوند یادبود<input readonly dir="ltr"></label><button type="button" class="button primary">کپی پیوند</button>');
    const input = $('input',box);
    input.value = url;
    $('button',box).addEventListener('click',async ()=>{
      try { await navigator.clipboard.writeText(url); notify('پیوند کپی شد.'); }
      catch { input.focus(); input.select(); notify('پیوند انتخاب شد.'); }
    });
  });
  jumpToHash();
}

