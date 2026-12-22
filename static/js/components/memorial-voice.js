import { $, $$, asset, fa } from '../core/ui.js';

const barHeights = [16, 29, 48, 37, 65, 87, 42, 27, 44, 75, 58, 31, 61, 93, 82, 44, 27, 48, 72, 94, 58, 39, 67, 45, 28, 17];
const secondsFormat = new Intl.NumberFormat('fa-IR', {minimumIntegerDigits:2});

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return fa.format(Math.floor(whole / 60))+':'+secondsFormat.format(whole % 60);
}

export function voicePlayer(voice) {
  if (!voice) return '';
  return `<div class="memorial-voice" data-memorial-voice>
    <audio preload="metadata"></audio>
    <button type="button" class="voice-toggle" aria-label="پخش صدا"></button>
    <div class="voice-body">
      <div class="voice-label">
        <strong>${voice.sample ? 'خوانش نمونه (ساختگی)' : 'صدای به‌یادمانده'}</strong>
        <span class="voice-clock" dir="ltr"></span>
      </div>
      <div class="voice-timeline" dir="ltr">
        <div class="voice-wave" aria-hidden="true">${barHeights.map(height => '<b style="--bar-height:'+height+'%"></b>').join('')}</div>
        <input type="range" min="0" max="1" value="0" step="0.01" aria-label="زمان پخش صدا" disabled>
      </div>
    </div>
    <p class="voice-error" role="status" hidden></p>
  </div>`;
}

export function bindVoicePlayer(root, voice) {
  if (!root) return;
  const audio = $('audio', root);
  const toggle = $('.voice-toggle', root);
  const seek = $('input', root);
  const clock = $('.voice-clock', root);
  const bars = $$('.voice-wave b', root);
  const error = $('.voice-error', root);
  const localUrl = voice.blob ? URL.createObjectURL(voice.blob) : null;

  function updateTime() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    seek.disabled = !duration;
    seek.max = duration || 1;
    seek.value = audio.currentTime;
    clock.textContent = formatTime(audio.currentTime)+(duration ? ' / '+formatTime(duration) : '');
    seek.setAttribute('aria-valuetext', formatTime(audio.currentTime));
    const played = duration ? Math.round(audio.currentTime / duration * bars.length) : 0;
    bars.forEach((bar, index) => bar.classList.toggle('played', index < played));
  }

  function updatePlayback() {
    const playing = !audio.paused && !audio.ended;
    root.toggleAttribute('data-playing', playing);
    toggle.setAttribute('aria-label', playing ? 'مکث صدا' : 'پخش صدا');
  }

  function showError() {
    error.hidden = false;
    error.textContent = 'این فایل صدا پخش نشد.';
  }

  for (const event of ['timeupdate', 'loadedmetadata', 'durationchange']) audio.addEventListener(event, updateTime);
  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, updatePlayback);
  audio.addEventListener('error', showError);
  toggle.addEventListener('click', async () => {
    if (!audio.paused && !audio.ended) {
      audio.pause();
      return;
    }
    error.hidden = true;
    try { await audio.play(); }
    catch (failure) { if (failure.name !== 'AbortError') showError(); }
  });
  seek.addEventListener('input', () => { audio.currentTime = Number(seek.value); });
  document.addEventListener('play', event => { if (event.target !== audio) audio.pause(); }, true);
  window.addEventListener('pagehide', event => {
    if (localUrl && !event.persisted) URL.revokeObjectURL(localUrl);
  });
  audio.src = localUrl ?? asset(voice.file);
  updateTime();
}
