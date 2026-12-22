import { plotFromId, sectorPlots } from './master-tile.js';

export const statusLabels = {
  inactive: 'خارج از محدوده', available: 'قابل خرید', reserved: 'رزرو شده',
  owned: 'خریداری‌شده', published: 'یادبود فعال',
};

export class PlotLayer {
  constructor({ activeRegions, published, reserved, owned }) {
    this.regions = activeRegions;
    this.published = new Map(published.map(record => [record.plot, record]));
    this.reserved = new Set(reserved);
    this.owned = new Set(owned);
  }

  get(id) {
    const plot = plotFromId(id);
    return plot && this.describe(plot);
  }

  around(column, row) { return sectorPlots(column, row).map(plot => this.describe(plot)); }

  describe(plot) {
    const published = this.published.get(plot.id);
    const active = this.regions.some(region =>
      plot.column >= region.minColumn && plot.column <= region.maxColumn &&
      plot.row >= region.minRow && plot.row <= region.maxRow
    );
    let status = active ? 'available' : 'inactive';
    if (this.reserved.has(plot.id)) status = 'reserved';
    if (this.owned.has(plot.id)) status = 'owned';
    if (published) status = 'published';
    return { ...plot, status, memorial: published, price: 2900000 + (plot.slot % 3) * 250000 };
  }
}

