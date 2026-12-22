import { config } from './master-tile.js';

export class Camera {
  x = config.centralX;
  y = config.centralY;
  zoom = 1;
  targetZoom = 1;
  vx = 0;
  vy = 0;
  width = 1;
  height = 1;

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.base = Math.sqrt(width * height / config.viewArea);
  }

  get scale() { return this.base * this.zoom; }

  worldAt(x,y) { return [this.x + (x-this.width/2)/this.scale, this.y + (y-this.height/2)/this.scale]; }

  zoomBy(factor, point) {
    this.targetZoom = Math.max(config.minZoom, Math.min(config.maxZoom, this.targetZoom * factor));
    this.anchor = point && [...point, ...this.worldAt(...point)];
  }

  center(x = config.centralX, y = config.centralY) {
    this.x = x;
    this.y = y;
    this.vx = this.vy = 0;
    this.anchor = null;
  }

  drag(dx,dy, withInertia) {
    this.x -= dx / this.scale;
    this.y -= dy / this.scale;
    this.anchor = null;
    this.vx = withInertia ? Math.max(-35, Math.min(35, -dx / this.scale)) : 0;
    this.vy = withInertia ? Math.max(-35, Math.min(35, -dy / this.scale)) : 0;
  }

  update(dt, moving, reducedMotion) {
    if (Math.abs(this.targetZoom - this.zoom) > 0.0001) {
      this.zoom += (this.targetZoom - this.zoom) * (reducedMotion ? 1 : Math.min(1, dt * .22));
      if (this.anchor) {
        const [px,py,wx,wy] = this.anchor;
        this.x = wx - (px - this.width / 2) / this.scale;
        this.y = wy - (py - this.height / 2) / this.scale;
      }
    }
    if (!moving && !reducedMotion) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx = Math.abs(this.vx) < .02 ? 0 : this.vx * .80 ** dt;
      this.vy = Math.abs(this.vy) < .02 ? 0 : this.vy * .80 ** dt;
    }
  }
}

