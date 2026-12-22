import { $, $$, fa } from '../core/ui.js';
import { read, save } from '../services/storage.js';

const seenKey = 'garden-guide-seen';

export function initWelcomeGuide() {
  const dialog = $('#welcome-guide');
  if (!dialog) return;
  const steps = $$('[data-guide-step]', dialog);
  const markers = $$('.guide-progress-marks b', dialog);
  const progress = $('[data-guide-progress]', dialog);
  const next = $('[data-guide-next]', dialog);
  const nextLabel = $('span', next);
  const previous = $('[data-guide-previous]', dialog);
  const skip = $('.guide-skip', dialog);
  let step = 0;

  function showStep(index) {
    step = index;
    steps.forEach((section, position) => { section.hidden = position !== index; });
    markers.forEach((marker, position) => marker.toggleAttribute('data-visited', position <= index));
    progress.textContent = fa.format(index + 1)+' از '+fa.format(steps.length);
    previous.hidden = index === 0;
    const finished = index === steps.length - 1;
    skip.hidden = finished;
    nextLabel.textContent = finished ? 'آماده‌م' : index === 0 ? 'با هم بریم' : 'ادامه';
    const heading = $('h2', steps[index]);
    dialog.setAttribute('aria-labelledby', heading.id);
    dialog.scrollTop = 0;
    if (dialog.open) heading.focus({preventScroll:true});
  }

  function open() {
    if ($('dialog[open]')) return;
    showStep(0);
    dialog.showModal();
    $('h2', steps[0]).focus({preventScroll:true});
    save(seenKey,true);
  }

  for (const button of $$('[data-open-guide]')) button.addEventListener('click', open);
  for (const element of $$('[data-guide-dismiss], [data-guide-link]',dialog)) {
    element.addEventListener('click', () => dialog.close());
  }
  previous.addEventListener('click', () => showStep(step - 1));
  next.addEventListener('click', () => {
    if (step < steps.length - 1) showStep(step + 1);
    else dialog.close();
  });
  if (!read(seenKey,false)) open();
}
