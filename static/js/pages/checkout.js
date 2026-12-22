import { $, bindForm, fa, html, params, route } from '../core/ui.js';
import { api } from '../services/api-client.js';
import { PlotLayer, statusLabels } from '../garden/plots.js';
import { sectionOf } from '../garden/master-tile.js';

export async function init() {
  const box = $('#checkout-content');
  const id = params.get('plot') ?? '';
  const plot = new PlotLayer(await api.garden()).get(id);
  const back = '<a class="button" href="'+route('garden',{plot:plot?.id})+'">برگشت به باغ <i data-icon="map"></i></a>';
  if (plot?.status !== 'available') {
    html(box,'<h2>قطعه در دسترس نیست</h2><p>'+(plot ? 'وضعیت قطعه: '+statusLabels[plot.status] : 'از نقشهٔ باغ یه قطعهٔ قابل خرید انتخاب کن.')+'</p>'+back);
    return;
  }
  html(box,'<h2>قطعهٔ <bdi dir="ltr">'+plot.label+'</bdi></h2><p>بخش '+sectionOf(plot.column,plot.row)+' · '+fa.format(plot.price)+' تومان آزمایشی</p>'+
    '<form class="form-grid"><label>نتیجهٔ شبیه‌سازی<select name="mode"><option value="success">خرید موفق</option><option value="fail">خرید ناموفق</option></select></label><p class="feedback" role="status"></p>'+
    '<div class="actions"><button type="submit" class="button primary">ثبت خرید آزمایشی</button>'+back+'</div></form>');
  bindForm($('form',box),async ({mode})=>{
    await api.purchase(plot.id,mode);
    html(box,'<h2 tabindex="-1">خرید آزمایشی ثبت شد</h2><p>قطعه توی فهرست پیشخوانت هست.</p><div class="actions"><a class="button primary" href="'+route('dashboard#plots')+'">دیدن قطعه‌های من</a>'+back+'</div>');
    $('h2',box).focus();
  });
}

