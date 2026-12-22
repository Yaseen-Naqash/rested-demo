import { $, art, asset, esc, modal } from '../core/ui.js';

export function mediaMarkup(item) {
  const title = esc(item.title);
  if (item.kind==='audio') return '<audio controls preload="none" aria-label="'+title+'" src="'+esc(asset(item.file))+'"></audio>';
  if (item.kind==='video') return '<video controls preload="none" playsinline aria-label="'+title+'" poster="'+art(item.art)+'" src="'+esc(asset(item.file))+'"></video>';
  return '<img src="'+art(item.art)+'" width="510" height="510" alt="'+title+'">';
}

export function openMedia(item) {
  const {dialog,content} = modal(item.title,mediaMarkup(item));
  const media = $('audio,video',content);
  if (media) dialog.addEventListener('close',()=>media.pause(),{once:true});
}

