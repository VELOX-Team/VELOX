import { html } from '../lib/html.js';
import { money } from '../lib/utils.js';
import { Ic } from './Icon.js';
import { Pic } from './Pic.js';

export function Card({ c, favs, cmp, onOpen, onFav, onCmp }) {
  const fav = favs.includes(c.id);
  const inCmp = cmp.includes(c.id);
  return html`<article class="card" key=${c.id}>
    <div class="pic" onClick=${() => onOpen(c)}>
      <${Pic} c=${c}/>
      <button
        class=${'cb h' + (fav ? ' on' : '')}
        aria-pressed=${fav}
        aria-label=${'علاقه‌مندی ' + c.n}
        onClick=${(e) => {
          e.stopPropagation();
          onFav(c);
        }}
      ><${Ic} n="heart"/></button>
    </div>
    <div class="cinfo" onClick=${() => onOpen(c)} role="link" tabindex="0" onKeyDown=${(e) => e.key === 'Enter' && onOpen(c)}>
      <div><h3>${c.n}</h3><div class="sp">${c.hp} HP · ${c.s}s 0-100</div></div>
      <${Ic} n="arrow"/>
    </div>
    <div class="cft">
      <span class="price">${money(c.p)}</span>
      <label class="chk"><input type="checkbox" checked=${inCmp} onChange=${() => onCmp(c)}/>مقایسه</label>
    </div>
  </article>`;
}
