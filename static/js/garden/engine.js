import { Camera } from './camera.js';
import { Chunks } from './chunks.js';
import { attachControls } from './interactions.js';
import { atmosphere, highlight, plotIndicators, purchasedGraves } from './layers.js';
import { config, nearbyPlot, plotPosition, sectorAt } from './master-tile.js';
import { makeAtlas } from './sprites.js';

export function startGarden(canvas,{layer,offerings,onSelect,onCamera}) {
  const ctx = canvas.getContext('2d',{alpha:false});
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sprite = makeAtlas();
  const chunks = new Chunks(sprite);
  const camera = new Camera();
  const {sectorWidth,sectorHeight} = config;
  let previous = 0;
  let frame = 0;
  let visible = true;
  let dirty = true;
  let pick;
  let hover;
  let filter = '';
  let lastSector = '';
  let lastZoom = -1;
  let ratio = 1;

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function invalidate() { dirty = true; schedule(); }

  function resize() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    ratio = Math.min(devicePixelRatio,1.25,1450/width);
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    camera.resize(width,height);
    invalidate();
  }

  function select(plot, focus = false) {
    pick = plot;
    if (focus && plot) camera.center(...plotPosition(plot));
    onSelect(plot);
    invalidate();
  }

  const controls = attachControls(canvas,camera,{
    reducedMotion,invalidate,
    onPick(point) {
      const plot = nearbyPlot(...point);
      const record = plot && layer.describe(plot);
      if (record && (!filter || record.status === filter)) select(record);
    },
    onHover(point) {
      const next = point && nearbyPlot(...point);
      if (hover?.id === next?.id) return;
      hover = next && layer.describe(next);
      invalidate();
    },
  });

  function draw(now) {
    frame = 0;
    if (!visible || document.hidden) { previous = 0; return; }
    const dt = previous ? Math.min((now-previous)/16.67,2.4) : 1;
    const moving = controls.move(dt);
    const easing = Math.abs(camera.targetZoom-camera.zoom)>.0001 || camera.vx || camera.vy;
    if (!dirty && !moving && !easing && now-previous < 40) { schedule(); return; }
    previous = now;
    camera.update(dt,moving,reducedMotion);
    dirty = false;
    const [left,top] = camera.worldAt(0,0);
    const [right,bottom] = camera.worldAt(camera.width,camera.height);
    const [firstColumn,firstRow] = sectorAt(left,top);
    const [lastColumn,lastRow] = sectorAt(right,bottom);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle = '#202c24';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const scale = camera.scale*ratio;
    for (let row=firstRow; row<=lastRow; row+=1) {
      for (let col=firstColumn; col<=lastColumn; col+=1) {
        const x = Math.round((col*sectorWidth-left)*scale);
        const y = Math.round((row*sectorHeight-top)*scale);
        ctx.setTransform(scale,0,0,scale,x,y);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(chunks.get(col,row),0,0,sectorWidth+1/scale,sectorHeight+1/scale);
        const plots = layer.around(col,row);
        plotIndicators(ctx,plots,filter);
        purchasedGraves(ctx,plots,filter,sprite,offerings);
        atmosphere(ctx,col,row,reducedMotion ? 0 : now);
        if (hover?.column===col && hover.row===row && (!filter || hover.status===filter)) highlight(ctx,hover,'#b7bda2');
        if (pick?.column===col && pick.row===row) highlight(ctx,pick,'#ffd092');
      }
    }
    const [column,row] = sectorAt(camera.x,camera.y);
    const sector = column + ':' + row;
    const zoom = Math.round(camera.zoom*100);
    if (sector !== lastSector || zoom !== lastZoom) {
      lastSector = sector;
      lastZoom = zoom;
      onCamera({column,row,zoom});
    }
    if (!reducedMotion || moving || easing) schedule();
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) invalidate();
  }).observe(canvas);
  document.addEventListener('visibilitychange',invalidate);
  resize();
  return {
    select,
    setFilter(value) { filter = value; invalidate(); },
    control(action) {
      if (action === 'in') camera.zoomBy(1.25);
      if (action === 'out') camera.zoomBy(.8);
      if (action === 'center') camera.center();
      if (action === 'reset') { camera.targetZoom = 1; camera.anchor = null; }
      invalidate();
    },
  };
}

