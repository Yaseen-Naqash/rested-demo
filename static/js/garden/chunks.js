import { config } from './master-tile.js';
import { terrain, pathways, decorations, potentialPlots } from './layers.js';

export class Chunks {
  cached = new Map();
  pool = [];

  constructor(sprite) { this.sprite = sprite; }

  get(column,row) {
    const key = column + ':' + row;
    let surface = this.cached.get(key);
    if (surface) {
      this.cached.delete(key);
    } else {
      surface = this.pool.pop() ?? document.createElement('canvas');
      surface.width = config.sectorWidth;
      surface.height = config.sectorHeight;
      const ctx = surface.getContext('2d', {alpha:false});
      terrain(ctx,column,row);
      pathways(ctx,column,row);
      decorations(ctx,column,row,this.sprite);
      potentialPlots(ctx,column,row);
    }
    this.cached.set(key,surface);
    while (this.cached.size > config.maxChunks) {
      const oldest = this.cached.keys().next().value;
      this.pool.push(this.cached.get(oldest));
      this.cached.delete(oldest);
    }
    return surface;
  }
}

