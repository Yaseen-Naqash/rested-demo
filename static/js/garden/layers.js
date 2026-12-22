import { config, hash, sectorDesign, sectorPlots } from './master-tile.js';

const { sectorWidth: w, sectorHeight: h } = config;

export function terrain(ctx,column,row) {
  ctx.fillStyle = '#202c24';
  ctx.fillRect(0,0,w,h);
  const tones = ['#222f27','#243128','#29342a','#303a2b','#192920','#1b241f'];
  for (let y = 0; y < h; y += 3) {
    for (let x = 0; x < w; x += 3) {
      const sample = hash(column*w+x,row*h+y);
      ctx.fillStyle = tones[Math.floor(sample * tones.length)];
      ctx.fillRect(x,y,sample < .18 ? 3 : 1,sample < .18 ? 2 : 1);
    }
  }
}

function paving(ctx,x,y,width,height,seed) {
  ctx.fillStyle = '#242525';
  ctx.fillRect(x,y,width,height);
  for (let j = 0; j < height; j += 5) {
    for (let i = 0; i < width; i += 8) {
      const sample = hash(i,j,seed);
      ctx.fillStyle = ['#464544','#4c4a49','#56534c','#514a49'][Math.floor(sample*4)];
      const offset = (j/5)%2 ? 3 : 0;
      const start = i-offset;
      ctx.fillRect(x+Math.max(0,start),y+j,Math.min(width,start+7)-Math.max(0,start),Math.min(4,height-j));
    }
  }
}

export function pathways(ctx,column,row) {
  const seed = Math.floor(hash(column,row)*10000);
  const design = sectorDesign(column,row);
  // One shared connector width at the seam, wider junctions inside each sector.
  paving(ctx,0,0,w,9,seed);
  paving(ctx,0,9,10,h-9,seed+5);
  paving(ctx,183,9,9,h-9,seed+17);
  paving(ctx,10,135,173,9,seed+23);
  if (design === 0) {
    paving(ctx,10,63,173,10,seed+13);
    paving(ctx,12,10,7,125,seed+11);
  }
  if (design === 1) {
    paving(ctx,143,9,11,101,seed+13);
    paving(ctx,105,109,49,10,seed+22);
    paving(ctx,105,119,10,16,seed+16);
  }
  if (design === 2 || design === 3) paving(ctx,86,9,18,126,seed+13);
  if (design === 3) {
    paving(ctx,10,82,173,13,seed+24);
    paving(ctx,68,31,56,41,seed+32);
    fountain(ctx,96,55,0);
  }
  if (design === 4) {
    paving(ctx,90,9,13,126,seed+17);
    paving(ctx,10,71,173,13,seed+24);
    for (let dy=-34; dy<=34; dy+=4) {
      const dx = Math.round(Math.sqrt(1225-dy*dy));
      paving(ctx,96-dx,67+dy,dx*2,4,seed+dy+36);
    }
    fountain(ctx,96,71,1);
  }
}

function fountain(ctx,x,y,large) {
  const edges = large ? [[-17,-15,34,32],[-22,-11,44,25],[-25,-6,50,16]]
    : [[-15,-11,30,25],[-20,-6,40,16]];
  for (const [dx,dy,w,h] of edges) {
    ctx.fillStyle = '#292a29';
    ctx.fillRect(x+dx,y+dy+4,w,h);
    ctx.fillStyle = '#8c8170';
    ctx.fillRect(x+dx,y+dy,w,h);
  }
  for (const [dx,dy,w,h] of edges) {
    ctx.fillStyle = '#1c393b';
    ctx.fillRect(x+dx+2,y+dy+2,w-4,h-4);
  }
  for (let i=0; i<48; i+=1) {
    const sx = Math.floor(hash(i,1)*37)-18;
    const sy = Math.floor(hash(i,2)*19)-8;
    if (sx*sx+2.6*sy*sy>340) continue;
    ctx.fillStyle = i%2 ? '#416759' : '#739188';
    ctx.fillRect(x+sx,y+sy,i%3+1,1);
  }
  ctx.fillStyle = '#9b9281';
  ctx.fillRect(x-4,y-8,8,11);
  ctx.fillStyle = '#8bbdc0';
  ctx.fillRect(x-1,y-(large ? 22 : 14),2,18);
}

export function decorations(ctx,column,row,sprite) {
  const layout = sectorDesign(column,row);
  const props = [[22,29],[166,36],[23,119],[166,115],[71,122],[117,116]];
  if (layout === 0) props.push([166,85],[24,80],[102,27]);
  if (layout === 2) props.push([110,49],[110,105]);
  if (layout === 4) props.push([46,106],[149,106]);
  for (const [index,[x,y]] of props.entries()) {
    const tree = ['maple','cypress','olive'][Math.floor(hash(column,row,index+83)*3)];
    sprite(ctx,tree,x,y,index<4 ? 1.13 : .85);
  }
  if (layout===4) {
    sprite(ctx,'maple',95,36,1.9);
    sprite(ctx,'olive',69,102,1.1);
    sprite(ctx,'cypress',124,105,1.25);
    sprite(ctx,'bench',76,106);
    sprite(ctx,'bench',119,106);
  } else {
    sprite(ctx,'bench',48,119);
    if (layout!==1) sprite(ctx,'bench',133,119);
  }
  sprite(ctx,'lantern',25,71);
  sprite(ctx,'lantern',168,71);
  if (layout >= 3) sprite(ctx,'lantern',96,110);
  for (let i = 0; i < 42; i += 1) {
    const x = 17 + Math.floor(hash(column*59+i,row,3)*156);
    const y = 18 + Math.floor(hash(column,row*73+i,8)*110);
    ctx.fillStyle = i % 4 ? '#596143' : '#773744';
    if (hash(x,y,i)<.52) {
      ctx.fillRect(x,y,2,1);
      if (i%6===0) ctx.fillRect(x+1,y-1,1,3);
    }
  }
}

export function potentialPlots(ctx,column,row) {
  for (const {x,y} of sectorPlots(column,row)) {
    ctx.fillStyle = '#151d1b';
    ctx.fillRect(x-9,y-7,19,17);
    ctx.fillStyle = '#424b45';
    ctx.fillRect(x-8,y-7,16,15);
    ctx.fillStyle = '#353c37';
    ctx.fillRect(x-7,y-5,14,12);
    ctx.fillStyle = '#50534a';
    ctx.fillRect(x-7,y-5,12,1);
    ctx.fillStyle = '#29312c';
    ctx.fillRect(x-4,y+3,10,2);
  }
}

const colors = { available:'#ba925f', reserved:'#869093', owned:'#a9606c', published:'#b1c47f' };
export function plotIndicators(ctx,plots,filter) {
  for (const plot of plots) {
    const {x,y,status} = plot;
    if (filter && status !== filter) {
      ctx.fillStyle = '#111614b8';
      ctx.fillRect(x-9,y-9,19,19);
    } else if (colors[status]) {
      ctx.strokeStyle = colors[status];
      ctx.strokeRect(x-8.5,y-7.5,17,16);
      ctx.fillStyle = colors[status];
      ctx.fillRect(x-7,y+6,3,1);
    }
  }
}

export function purchasedGraves(ctx,plots,filter,sprite,offerings) {
  for (const {x,y,memorial,status,id} of plots) {
    if (filter && status !== filter) continue;
    if (status === 'owned' || memorial) sprite(ctx,'grave',x,y);
    if (!memorial) continue;
    const items = offerings.get(id);
    sprite(ctx,'candle',x+6,y+3,.8);
    if (items?.flowers) sprite(ctx,'flower',x-6,y+5,.75);
  }
}

function glow(ctx,x,y,radius,opacity) {
  const light = ctx.createRadialGradient(x,y,0,x,y,radius);
  light.addColorStop(0,'rgba(249,161,67,' + opacity + ')');
  light.addColorStop(1,'rgba(249,161,67,0)');
  ctx.fillStyle = light;
  ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
}

export function atmosphere(ctx,column,row,time) {
  const flicker = .28 + Math.sin(time*.002+hash(column,row)*8)*.047;
  glow(ctx,25,61,23,flicker);
  glow(ctx,168,61,23,flicker);
  if (sectorDesign(column,row)>=3) glow(ctx,96,100,23,flicker);
}

export function highlight(ctx, plot, color) {
  if (!plot) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(plot.x-10,plot.y-10,20,20);
  ctx.lineWidth = 1;
}

