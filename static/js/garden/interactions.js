const directions = {
  ArrowLeft:[-1,0], a:[-1,0], ArrowRight:[1,0], d:[1,0],
  ArrowUp:[0,-1], w:[0,-1], ArrowDown:[0,1], s:[0,1],
};

export function attachControls(canvas,camera,{onPick,onHover,invalidate,reducedMotion}) {
  const pointers = new Map();
  const keys = new Set();
  let dragged = false;
  let origin;
  const point = event => {
    const box = canvas.getBoundingClientRect();
    return [event.clientX-box.left,event.clientY-box.top];
  };
  const pinch = points => {
    const [[ax,ay],[bx,by]] = [...points.values()];
    return [Math.hypot(ax-bx,ay-by), [(ax+bx)/2,(ay+by)/2]];
  };
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) {
      origin = point(event);
      dragged = false;
      camera.vx = camera.vy = 0;
    }
    pointers.set(event.pointerId,point(event));
    if (pointers.size === 2) dragged = true;
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({preventScroll:true});
  });
  canvas.addEventListener('pointermove', event => {
    const p = point(event);
    const previous = pointers.get(event.pointerId);
    if (!previous) {
      if (!pointers.size) onHover(camera.worldAt(...p));
      return;
    }
    if (!dragged && Math.hypot(p[0]-origin[0],p[1]-origin[1]) < 5) return;
    dragged = true;
    canvas.classList.add('dragging');
    if (pointers.size === 2) {
      const [old,oldCenter] = pinch(pointers);
      pointers.set(event.pointerId,p);
      const [next,center] = pinch(pointers);
      camera.drag(center[0]-oldCenter[0],center[1]-oldCenter[1],false);
      if (old > 4) camera.zoomBy(next/old,center);
    } else {
      camera.drag(p[0]-previous[0],p[1]-previous[1],!reducedMotion);
      pointers.set(event.pointerId,p);
    }
    invalidate();
  });
  const end = event => {
    if (!pointers.delete(event.pointerId)) return;
    if (!pointers.size) {
      canvas.classList.remove('dragging');
      if (!dragged && event.type === 'pointerup') onPick(camera.worldAt(...point(event)));
      invalidate();
    }
  };
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,end);
  canvas.addEventListener('pointerleave', () => onHover(null));
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    camera.zoomBy(Math.exp(-Math.max(-180,Math.min(180,event.deltaY))*.002),point(event));
    invalidate();
  }, {passive:false});
  canvas.addEventListener('keydown', event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (directions[key]) keys.add(key);
    else if (key === '+' || key === '=') camera.zoomBy(1.16);
    else if (key === '-') camera.zoomBy(1/1.16);
    else if (key === 'Home') camera.center();
    else return;
    event.preventDefault();
    invalidate();
  });
  canvas.addEventListener('keyup',event => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
  canvas.addEventListener('blur',() => keys.clear());
  return {
    move(dt) {
      let x = 0;
      let y = 0;
      for (const key of keys) { x += directions[key][0]; y += directions[key][1]; }
      const length = Math.hypot(x,y);
      if (length) camera.drag(-x/length*5*dt,-y/length*5*dt,false);
      return pointers.size > 0 || length > 0;
    },
  };
}

