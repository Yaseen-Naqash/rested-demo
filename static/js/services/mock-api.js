import { gallery, gardenSeed, initialFarewell, initialLegacy, initialNotifications, initialPurchases, memorials, users } from '../mock-data/catalog.js';
import { PlotLayer } from '../garden/plots.js';
import { read, save } from './storage.js';
import { capsules } from './capsule-store.js';

const wait = (ms = 170) => new Promise(resolve => setTimeout(resolve,ms));
const mergedPurchases = () => read('purchases', initialPurchases);
const drafts = () => read('drafts', []);
const normalize = value => String(value ?? '').toLocaleLowerCase('fa').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ').trim();
const byId = id => [...memorials, ...drafts().filter(record => record.published)].find(m => m.id === id);
const tributes = () => read('tributes', {});

function gardenData() {
  const owned = new Set([...gardenSeed.owned,...mergedPurchases().map(item => item.plot)]);
  const published = [...memorials,...drafts().filter(record => record.published && owned.has(record.plot))];
  return { ...gardenSeed, owned:[...owned], published };
}

export const mockApi = {
  ...capsules,
  async search(query='', category='') {
    await wait();
    const text = normalize(query);
    return [...memorials,...drafts().filter(record => record.published)].filter(record =>
      (!category || record.category === category) && normalize([record.name,record.city,record.role,record.quote,record.plot].join(' ')).includes(text)
    );
  },
  async memorial(id) {
    await wait();
    const record = byId(id);
    if (!record) throw new Error('این یادبود پیدا نشد.');
    const extra = tributes()[id] ?? [];
    return {...record, candles:record.candles+extra.filter(t=>t.kind==='candles').length, flowers:record.flowers+extra.filter(t=>t.kind==='flowers').length, tributes:[...extra,...record.tributes]};
  },
  async totals() {
    await wait();
    const records = [...memorials,...drafts().filter(record => record.published)];
    const offerings = Object.values(tributes()).flat();
    return {
      gardenMemorials:gardenData().published.length,
      people:records.filter(record=>record.died).length,
      tributes:records.reduce((sum,m)=>sum+m.candles+m.flowers,0)+offerings.filter(t=>t.kind==='candles' || t.kind==='flowers').length,
      capsules:await capsules.capsuleCount().catch(()=>null),
    };
  },
  async tribute(id, kind, message, flower, attribution = {}) {
    await wait(340);
    if (!byId(id)) throw new Error('این یادبود پیدا نشد.');
    const state = tributes();
    const author = String(attribution.author ?? '').trim().slice(0,60) || 'بازدیدکنندهٔ باغ';
    const relation = String(attribution.relation ?? '').trim().slice(0,45);
    const entry = {kind, flower, text:String(message ?? '').trim().slice(0,400), author, relation};
    save('tributes',{...state,[id]:[entry,...(state[id] ?? [])]});
    return entry;
  },
  async garden() { await wait(); return gardenData(); },
  async offerings() { return tributes(); },
  async purchase(id, mode) {
    await wait(650);
    const plot = new PlotLayer(gardenData()).get(id);
    if (!plot || plot.status !== 'available') throw new Error('این قطعه در دسترس نیست.');
    if (mode === 'fail') throw new Error('پرداخت آزمایشی ناموفق بود. می‌توانی دوباره امتحان کنی.');
    const item = {id:crypto.randomUUID(),plot:id,price:plot.price,date:new Intl.DateTimeFormat('fa-IR').format(new Date())};
    save('purchases',[item,...mergedPurchases()]);
    return item;
  },
  async draft(id) { await wait(); return drafts().find(d=>d.id===id); },
  async saveDraft(record) {
    await wait(250);
    const { name,city,role,quote,biography,born,died,id,visibility,timeline,collections,order,contributors,plot,mediaIds } = record;
    const next = {
      id:id || 'demo-'+crypto.randomUUID(), name,city,role,quote,biography,born,died,visibility,timeline,collections,order,contributors,plot,mediaIds,
      art:'mountains', category:'', candles:0, flowers:0, people:[], tributes:[], gallery:gallery.filter(item=>(mediaIds ?? []).includes(item.id)),
      published:visibility==='public',
    };
    if (plot && (!gardenData().owned.includes(plot) || gardenData().published.some(item=>item.plot===plot && item.id!==id))) {
      throw new Error('این قطعه برای یادبود در دسترس نیست.');
    }
    save('drafts',[next,...drafts().filter(d=>d.id!==next.id)]);
    return next;
  },
  async farewell() { await wait(); return read('farewell',initialFarewell); },
  async saveFarewell(record) {
    await wait(220);
    const next = {...record,id:record.id || crypto.randomUUID()};
    save('farewell',[next,...read('farewell',initialFarewell).filter(item=>item.id!==next.id)]);
    return next;
  },
  async deleteFarewell(id) { await wait(); return save('farewell',read('farewell',initialFarewell).filter(item=>item.id!==id)); },
  async legacy() { await wait(); return {items:read('legacy-items',initialLegacy),recipient:read('legacy-recipient','')}; },
  async saveLegacy(items,recipient) { await wait(); save('legacy-items',items); save('legacy-recipient',recipient); return {items,recipient}; },
  async dashboard() {
    await wait();
    return {
      profile: read('profile',users[0]), plots:[...new Set(gardenData().owned)], drafts:drafts(),
      farewell:read('farewell',initialFarewell), legacy:read('legacy-items',initialLegacy),
      notifications:initialNotifications, purchases:mergedPurchases(), contributions:Object.entries(tributes()).flatMap(([id, entries])=>entries.map(entry=>({...entry,id,name:byId(id)?.name}))),
    };
  },
  async preferences(options) { await wait(); return save('profile',{...users[0],...options}); },
  async accountStep(step) { await wait(360); return { step, demo:true }; },
};

