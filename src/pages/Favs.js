import { html } from '../lib/html.js';

export default function Favs(ctx) {
  const { cars, favs, go, renderCard } = ctx;
  const l = cars.filter((x) => favs.includes(x.id));

  return html`<div class="page"><div class="wrap">
    <h2 style=${{ fontSize: 34, marginBottom: 30 }}><em>علاقه‌مندی‌ها</em></h2>
    ${l.length
      ? html`<div class="grid">${l.map(renderCard)}</div>`
      : html`<div class="empty">هنوز خودرویی ذخیره نکرده‌اید.<br/><br/>
          <button class="btn" onClick=${() => go('catalog')}>مشاهده خودروها</button>
        </div>`}
  </div></div>`;
}
