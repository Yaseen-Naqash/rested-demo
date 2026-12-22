import { $ } from '../core/ui.js';

function random(min,max) { return min + Math.random()*(max-min); }

export function initPageParticles(hero, {emberX, emberY = [28,92], leafLanes = [[2,34],[65,97]]} = {}) {
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const leaves = $('.falling-leaves');
  const embers = $('.hero-embers', hero);
  if (!leaves || !embers) return;
  const narrow = matchMedia('(max-width: 640px)');
  function fitEmbers() {
    const streams = narrow.matches ? 17 : 28;
    const horizontal = emberX ? emberX[narrow.matches ? 'mobile' : 'desktop'] : [7,narrow.matches ? 87 : 61];
    const lights = document.createDocumentFragment();
    for (let i=0;i<streams;i+=1) {
      const ember = document.createElement('b');
      ember.style.setProperty('--x',random(...horizontal)+'%');
      ember.style.setProperty('--y',random(...emberY)+'%');
      ember.style.setProperty('--size',(i%5===0 ? 4 : i%2+2)+'px');
      ember.style.setProperty('--speed',random(5,11)+'s');
      ember.style.setProperty('--delay',-random(0,10)+'s');
      ember.style.setProperty('--drift',random(-40,52)+'px');
      lights.append(ember);
    }
    embers.replaceChildren(lights);
  }
  fitEmbers();
  narrow.addEventListener('change',fitEmbers);
  const heroVisibility = new IntersectionObserver(([entry]) => {
    hero.classList.toggle('scene-offscreen',!entry.isIntersecting);
  });
  heroVisibility.observe(hero);

  let height = 0;
  let count = 0;
  function fitLeaves() {
    leaves.style.setProperty('--leaf-top',hero.getBoundingClientRect().top+window.scrollY+'px');
    const nextHeight = Math.round(leaves.getBoundingClientRect().height);
    if (!nextHeight || Math.abs(nextHeight-height)<30) return;
    height = nextHeight;
    leaves.style.setProperty('--fall-distance',height+'px');
    const nextCount = Math.max(12,Math.min(50,Math.round(height/window.innerHeight*(narrow.matches ? 5 : 6))));
    if (nextCount === count) return;
    count = nextCount;
    const tracks = document.createDocumentFragment();
    for (let i=0;i<count;i+=1) {
      const track = document.createElement('span');
      const leaf = document.createElement('b');
      const duration = Math.max(24,height/random(47,76));
      // Phase the tracks along the whole page so leaves are already passing the footer on entry.
      track.style.setProperty('--duration',duration+'s');
      track.style.setProperty('--phase',-(i/count)*duration+'s');
      track.style.setProperty('--lane',random(...leafLanes[i%leafLanes.length])+'%');
      track.style.setProperty('--size',random(narrow.matches ? 8 : 10,narrow.matches ? 17 : 22)+'px');
      track.style.setProperty('--wind',random(-33,33)+'px');
      track.style.setProperty('--sway',random(3.2,6.1)+'s');
      track.style.setProperty('--hue',random(-13,13)+'deg');
      track.append(leaf);
      tracks.append(track);
    }
    leaves.replaceChildren(tracks);
  }

  const pageSize = new ResizeObserver(fitLeaves);
  pageSize.observe(document.body);
  window.addEventListener('resize',()=>{height=0; count=0; fitLeaves();},{passive:true});
  fitLeaves();
}

