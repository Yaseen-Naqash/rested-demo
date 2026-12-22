import { hash } from './master-tile.js';

function fill(ctx,color,x,y,w,h) {
  ctx.fillStyle = color;
  ctx.fillRect(x,y,w,h);
}

const sprites = {
  grave(ctx) {
    fill(ctx,'#101715',5,18,16,5);
    fill(ctx,'#292d31',6,16,14,5);
    fill(ctx,'#5d615b',7,15,12,2);
    fill(ctx,'#171c1e',8,7,10,9);
    fill(ctx,'#616764',10,4,6,2);
    fill(ctx,'#797c70',9,6,8,2);
    fill(ctx,'#41494b',10,8,7,7);
    fill(ctx,'#858570',12,9,2,4);
    fill(ctx,'#858570',11,10,4,1);
    fill(ctx,'#586140',5,17,4,2);
  },
  bench(ctx) {
    fill(ctx,'#141a18',4,19,19,4);
    fill(ctx,'#47342b',6,12,16,7);
    fill(ctx,'#957352',5,10,18,2);
    fill(ctx,'#6d4a36',5,13,18,2);
    fill(ctx,'#765244',6,16,16,2);
    fill(ctx,'#211d1e',7,18,2,4);
    fill(ctx,'#211d1e',20,18,2,4);
  },
  lantern(ctx) {
    fill(ctx,'#0e1617',9,21,11,3);
    fill(ctx,'#65523b',13,12,2,10);
    fill(ctx,'#69432d',10,7,8,7);
    fill(ctx,'#de8644',11,8,6,5);
    fill(ctx,'#ffe2a0',13,8,3,4);
    fill(ctx,'#222322',9,6,10,2);
    fill(ctx,'#584838',11,4,6,2);
    fill(ctx,'#b48455',13,3,2,1);
  },
  candle(ctx) {
    fill(ctx,'#dcc080',12,14,3,5);
    fill(ctx,'#ffb14f',12,10,3,4);
    fill(ctx,'#fff2b0',13,12,1,2);
  },
  flower(ctx) {
    fill(ctx,'#708631',10,17,7,1);
    fill(ctx,'#614a24',13,13,1,6);
    fill(ctx,'#be4d67',11,11,5,4);
    fill(ctx,'#ebb696',13,12,1,1);
  },
};

function tree(ctx, seed, palette, conical = false) {
  fill(ctx,'#101717',8,20,16,4);
  fill(ctx,'#593e31',13,13,3,9);
  fill(ctx,'#886045',13,17,1,4);
  for (let y = 1; y < 20; y += 1) {
    const radius = conical ? Math.floor(y / 2.5) + 1 : Math.sqrt(Math.max(0, 96-(y-10)**2));
    for (let x = Math.ceil(14-radius); x <= 14+radius; x += 1) {
      const color = palette[Math.floor(hash(x,y,seed) * palette.length)];
      if (hash(x,y,seed+7) > .12) fill(ctx,color,x,y,2,2);
    }
  }
}

export function makeAtlas() {
  const size = 28;
  const entries = {
    ...sprites,
    maple: ctx => tree(ctx,4,['#3d1c26','#572735','#702e3c','#914052','#a14e4f']),
    cypress: ctx => tree(ctx,7,['#162924','#263c2e','#334c39','#4c6446'],true),
    olive: ctx => tree(ctx,9,['#202e23','#333d29','#465439','#5b6741','#69724b']),
  };
  const canvas = document.createElement('canvas');
  canvas.width = size * Object.keys(entries).length;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const indices = new Map();
  Object.entries(entries).forEach(([name, draw], index) => {
    indices.set(name,index);
    ctx.save();
    ctx.translate(index * size,0);
    draw(ctx);
    ctx.restore();
  });
  return (ctx,name,x,y,scale=1) => {
    ctx.drawImage(canvas,indices.get(name)*size,0,size,size,Math.round(x-14*scale),Math.round(y-17*scale),size*scale,size*scale);
  };
}

