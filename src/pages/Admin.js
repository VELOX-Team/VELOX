import { html, useState, useEffect } from '../lib/html.js';
import { SB, OFF, adminErr, BUCKET } from '../lib/supabase.js';
import { fmt, money, en, sortByName } from '../lib/utils.js';
import { resizeImage, storagePath } from '../lib/image.js';
import { publicUrl, ORDER } from '../data/cars.js';
import { Ic } from '../components/Icon.js';

const CATS = ['اسپرت', 'سوپراسپرت'];

const emptyForm = () => ({
  id: '',
  name: '',
  brand: '',
  category: 'اسپرت',
  price: '',
  hp: '',
  zero_to_100: '',
  top_speed: '',
  year: '',
  seats: '2',
  engine: '',
  tagline: '',
  description: '',
  published: true,
});

const rowToForm = (r) => {
  const sp = r.specs && typeof r.specs === 'object' ? r.specs : {};
  return {
    id: r.id || '',
    name: r.name || '',
    brand: sp.brand || '',
    category: CATS.includes(r.category) ? r.category : 'اسپرت',
    price: r.price == null ? '' : String(r.price),
    hp: sp.hp == null ? '' : String(sp.hp),
    zero_to_100: sp.zero_to_100 == null ? '' : String(sp.zero_to_100),
    top_speed: sp.top_speed == null ? '' : String(sp.top_speed),
    year: sp.year == null ? '' : String(sp.year),
    seats: sp.seats == null ? '2' : String(sp.seats),
    engine: sp.engine || '',
    tagline: sp.tagline || '',
    description: r.description || '',
    published: r.published !== false,
  };
};

const validate = (f, isCreate) => {
  const e = {};
  if (isCreate && !/^[a-z0-9][a-z0-9-]{1,39}$/.test(f.id))
    e.id = 'شناسه باید با حرف کوچک انگلیسی یا رقم شروع شود و فقط شامل حروف کوچک انگلیسی، رقم و خط تیره باشد (۲ تا ۴۰ کاراکتر).';
  if (f.name.trim().length < 2) e.name = 'نام خودرو باید حداقل ۲ کاراکتر باشد.';
  if (!f.brand.trim()) e.brand = 'برند را وارد کنید.';
  if (!CATS.includes(f.category)) e.category = 'دسته را انتخاب کنید.';

  const price = Number(f.price);
  if (!Number.isInteger(price) || price < 1 || price > 100000000000)
    e.price = 'قیمت باید عددی بین ۱ و ۱۰۰٬۰۰۰٬۰۰۰٬۰۰۰ باشد.';

  const hp = Number(f.hp);
  if (!Number.isInteger(hp) || hp < 1 || hp > 5000) e.hp = 'قدرت باید عددی بین ۱ و ۵۰۰۰ باشد.';

  const z = Number(f.zero_to_100);
  if (!Number.isFinite(z) || z < 0.5 || z > 60) e.zero_to_100 = 'شتاب ۰ تا ۱۰۰ باید بین ۰.۵ و ۶۰ ثانیه باشد.';

  const top = Number(f.top_speed);
  if (!Number.isInteger(top) || top < 50 || top > 600) e.top_speed = 'حداکثر سرعت باید بین ۵۰ و ۶۰۰ باشد.';

  const year = Number(f.year);
  if (!Number.isInteger(year) || year < 1950 || year > 2100) e.year = 'سال ساخت باید بین ۱۹۵۰ و ۲۱۰۰ باشد.';

  const seats = Number(f.seats);
  if (!Number.isInteger(seats) || seats < 1 || seats > 12) e.seats = 'ظرفیت باید بین ۱ و ۱۲ نفر باشد.';

  if (!f.engine.trim()) e.engine = 'پیشرانه را وارد کنید.';
  if (f.description.length > 2000) e.description = 'توضیحات حداکثر ۲۰۰۰ کاراکتر است.';
  return e;
};

const payload = (f) => ({
  name: f.name.trim(),
  category: f.category,
  price: Number(f.price),
  description: f.description.trim(),
  published: !!f.published,
  specs: {
    brand: f.brand.trim(),
    hp: Number(f.hp),
    zero_to_100: Number(f.zero_to_100),
    top_speed: Number(f.top_speed),
    engine: f.engine.trim(),
    year: Number(f.year),
    seats: Number(f.seats),
    tagline: f.tagline.trim(),
  },
});

const sortAdmin = (rows) =>
  [...rows].sort((a, b) => {
    const ia = ORDER.indexOf(a.id);
    const ib = ORDER.indexOf(b.id);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0);
  });

export default function Admin({ ctx }) {
  const { user, isAdmin, authLoading, go, say, reloadCars } = ctx;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [rowErr, setRowErr] = useState('');
  const [mode, setMode] = useState('list');
  const [form, setForm] = useState(emptyForm());
  const [formErr, setFormErr] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [framesOk, setFramesOk] = useState(true);

  const load = async () => {
    if (!SB) {
      setLoadErr(OFF);
      return;
    }
    setLoading(true);
    setLoadErr('');
    try {
      const [listRes, probe] = await Promise.all([
        SB.from('cars').select('*'),
        SB.from('cars').select('frames').limit(1),
      ]);
      if (listRes.error) setLoadErr(adminErr(listRes.error));
      else setRows(sortAdmin(listRes.data || []));
      setFramesOk(!probe.error);
    } catch (e) {
      setLoadErr(OFF);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin === true) load();
  }, [isAdmin]);

  const setField = (k, v) => {
    setForm((x) => ({ ...x, [k]: v }));
    setFormErr((e) => ({ ...e, [k]: '' }));
  };

  const openCreate = () => {
    setForm(emptyForm());
    setFormErr({});
    setRowErr('');
    setMode('create');
    window.scrollTo(0, 0);
  };

  const openEdit = (r) => {
    setForm(rowToForm(r));
    setFormErr({});
    setRowErr('');
    setMode('edit');
    window.scrollTo(0, 0);
  };

  const backToList = async () => {
    setMode('list');
    setFormErr({});
    setRowErr('');
    await load();
  };

  const save = async () => {
    const e = validate(form, mode === 'create');
    setFormErr(e);
    if (Object.keys(e).length) return;
    if (!SB) {
      say(OFF);
      return;
    }
    setSaving(true);
    setRowErr('');
    const body = payload(form);
    let error = null;
    try {
      if (mode === 'create') {
        const r = await SB.from('cars').insert({ id: form.id, ...body });
        error = r.error;
        if (!error) {
          setMode('edit');
          say('خودرو ایجاد شد؛ اکنون می‌توانید عکس اضافه کنید.');
        }
      } else {
        const r = await SB.from('cars').update(body).eq('id', form.id);
        error = r.error;
        if (!error) say('تغییرات ذخیره شد');
      }
    } catch (err) {
      error = err;
    }
    setSaving(false);
    if (error) {
      setRowErr(adminErr(error));
      return;
    }
    await load();
    reloadCars();
  };

  const togglePublished = async (r) => {
    if (!SB) return;
    setRowErr('');
    const res = await SB.from('cars').update({ published: !r.published }).eq('id', r.id);
    if (res.error) {
      setRowErr(adminErr(res.error));
      return;
    }
    await load();
    reloadCars();
    say(r.published ? 'خودرو از انتشار خارج شد' : 'خودرو منتشر شد');
  };

  const deleteCar = async (r) => {
    if (!SB) return;
    if (!window.confirm('خودروی «' + r.name + '» حذف شود؟ این کار قابل بازگشت نیست.')) return;
    setRowErr('');
    const res = await SB.from('cars').delete().eq('id', r.id);
    if (res.error) {
      setRowErr(adminErr(res.error));
      return;
    }
    const files = [...(r.photos || []), ...(r.frames || [])];
    if (files.length) {
      try {
        await SB.storage.from(BUCKET).remove(files);
      } catch (e) {}
    }
    if (mode === 'edit' && form.id === r.id) setMode('list');
    await load();
    reloadCars();
    say('خودرو حذف شد');
  };

  const uploadFiles = async (r, kind, files, at) => {
    if (!SB || !files || !files.length) return;
    if (kind === 'frames' && !framesOk) {
      setRowErr('ستون frames هنوز ساخته نشده است؛ ابتدا SQL موجود در supabase/admin-setup.sql را اجرا کنید.');
      return;
    }
    setRowErr('');
    setUploading(r.id + ':' + kind);
    const list = sortByName(files);
    const paths = [];
    try {
      for (const f of list) {
        const blob = await resizeImage(f, kind === 'frames' ? 1280 : 1800);
        if (!blob) continue;
        if (blob.size > 3 * 1024 * 1024) {
          setRowErr('حجم فایل بیشتر از ۳ مگابایت است.');
          continue;
        }
        const path = storagePath(r.id, kind);
        const up = await SB.storage.from(BUCKET).upload(path, blob, {
          contentType: 'image/jpeg',
          cacheControl: '31536000',
          upsert: false,
        });
        if (up.error) {
          setRowErr(adminErr(up.error));
          continue;
        }
        paths.push(path);
      }
      if (!paths.length) return;

      const old = Array.isArray(r[kind]) ? r[kind] : [];
      let next;
      if (kind === 'frames') next = paths;
      else if (at != null) next = old.map((p, i) => (i === at ? paths[0] : p));
      else next = [...old, ...paths];

      const res = await SB.from('cars').update({ [kind]: next }).eq('id', r.id);
      if (res.error) {
        await SB.storage.from(BUCKET).remove(paths);
        setRowErr(adminErr(res.error));
        return;
      }

      const removed = kind === 'frames' ? old : at != null ? [old[at]] : [];
      if (removed.filter(Boolean).length) {
        try {
          await SB.storage.from(BUCKET).remove(removed.filter(Boolean));
        } catch (e) {}
      }
      await load();
      reloadCars();
      say(kind === 'frames' ? 'فریم‌های ۳۶۰ درجه ذخیره شد' : fmt(paths.length) + ' تصویر ذخیره شد');
    } catch (e) {
      setRowErr(adminErr(e));
    } finally {
      setUploading('');
    }
  };

  const removeFiles = async (r, kind, i) => {
    if (!SB) return;
    setRowErr('');
    const old = Array.isArray(r[kind]) ? r[kind] : [];
    const drop = i == null ? old : [old[i]];
    const next = i == null ? [] : old.filter((_, k) => k !== i);
    const res = await SB.from('cars').update({ [kind]: next }).eq('id', r.id);
    if (res.error) {
      setRowErr(adminErr(res.error));
      return;
    }
    if (drop.filter(Boolean).length) {
      try {
        await SB.storage.from(BUCKET).remove(drop.filter(Boolean));
      } catch (e) {}
    }
    await load();
    reloadCars();
    say('حذف شد');
  };

  const makeCover = async (r, i) => {
    if (!SB || i === 0) return;
    setRowErr('');
    const old = Array.isArray(r.photos) ? r.photos : [];
    const next = [old[i], ...old.filter((_, k) => k !== i)];
    const res = await SB.from('cars').update({ photos: next }).eq('id', r.id);
    if (res.error) {
      setRowErr(adminErr(res.error));
      return;
    }
    await load();
    reloadCars();
    say('تصویر اصلی تغییر کرد');
  };

  const numField = (k, label, opts = {}) => html`<div class=${'fld' + (formErr[k] ? ' bad' : '')}>
    <label for=${'ad-' + k}>${label}</label>
    <input id=${'ad-' + k} type="text" inputmode=${opts.decimal ? 'decimal' : 'numeric'} value=${form[k]}
      aria-invalid=${!!formErr[k]}
      onInput=${(ev) => setField(k, en(ev.target.value).replace(opts.decimal ? /[^\d.]/g : /[^\d]/g, ''))}/>
    ${formErr[k] ? html`<div class="err" role="alert">${formErr[k]}</div>` : null}
  </div>`;

  const textField = (k, label, opts = {}) => html`<div class=${'fld' + (formErr[k] ? ' bad' : '')}>
    <label for=${'ad-' + k}>${label}</label>
    <input id=${'ad-' + k} type="text" value=${form[k]} maxlength=${opts.max || 200}
      disabled=${!!opts.disabled}
      aria-invalid=${!!formErr[k]}
      onInput=${(ev) => setField(k, ev.target.value)}/>
    ${formErr[k] ? html`<div class="err" role="alert">${formErr[k]}</div>` : null}
    ${opts.hint ? html`<div class="hint">${opts.hint}</div>` : null}
  </div>`;

  const photoBlock = (r) => {
    const photos = Array.isArray(r.photos) ? r.photos : [];
    const frames = Array.isArray(r.frames) ? r.frames : [];
    const busyKey = uploading === r.id + ':photos';
    const busyFrames = uploading === r.id + ':frames';
    return html`<div class="adm-media">
      <h3>عکس‌های خودرو <span class="muted">(${fmt(photos.length)})</span></h3>
      <div class="adm-photos">
        ${photos.map((p, i) => html`<div class="adm-photo" key=${p + i}>
          <img src=${publicUrl(p)} alt=${'عکس ' + fmt(i + 1)} loading="lazy"/>
          <div class="adm-photo-btns">
            <button type="button" title="تصویر اصلی" aria-label="انتخاب به‌عنوان تصویر اصلی" onClick=${() => makeCover(r, i)}>★</button>
            <label title="جایگزینی" aria-label="جایگزینی عکس">⟳
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden
                onChange=${(e) => { uploadFiles(r, 'photos', e.target.files, i); e.target.value = ''; }}/>
            </label>
            <button type="button" title="حذف" aria-label="حذف عکس" onClick=${() => removeFiles(r, 'photos', i)}>✕</button>
          </div>
          ${i === 0 ? html`<span class="adm-cover">کاور</span>` : null}
        </div>`)}
        <label class="adm-add">
          ${busyKey ? 'در حال بارگذاری…' : 'افزودن عکس'}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
            onChange=${(e) => { uploadFiles(r, 'photos', e.target.files); e.target.value = ''; }}/>
        </label>
      </div>
      ${photos.length ? html`<button type="button" class="rm" onClick=${() => removeFiles(r, 'photos')}>حذف همه عکس‌ها</button>` : null}

      <h3 style=${{ marginTop: 26 }}>فریم‌های ۳۶۰° <span class="muted">(${fmt(frames.length)})</span></h3>
      ${!framesOk
        ? html`<p class="adm-note">ستون frames هنوز در دیتابیس ساخته نشده است. برای فعال‌شدن این بخش، SQL موجود در فایل <b>supabase/admin-setup.sql</b> را در Supabase → SQL Editor اجرا کنید.</p>`
        : html`<div class="adm-photos">
            ${frames.slice(0, 12).map((p, i) => html`<div class="adm-photo" key=${p + i}>
              <img src=${publicUrl(p)} alt=${'فریم ' + fmt(i + 1)} loading="lazy"/>
            </div>`)}
            <label class="adm-add">
              ${busyFrames ? 'در حال بارگذاری…' : frames.length ? 'جایگزینی فریم‌ها' : 'افزودن فریم‌ها'}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
                onChange=${(e) => { uploadFiles(r, 'frames', e.target.files); e.target.value = ''; }}/>
            </label>
          </div>
          ${frames.length ? html`<button type="button" class="rm" onClick=${() => removeFiles(r, 'frames')}>حذف همه فریم‌ها</button>` : null}
          <p class="hint">۲۴ تا ۷۲ عکس از دور تا دور خودرو با فاصله زاویه برابر؛ فایل‌ها را شماره‌گذاری کنید (۰۱، ۰۲، …).</p>`}
    </div>`;
  };

  if (authLoading) {
    return html`<div class="page"><div class="wrap"><p class="muted" role="status">در حال بررسی دسترسی…</p></div></div>`;
  }
  if (!user) {
    return html`<div class="page"><div class="wrap"><div class="auth" style=${{ textAlign: 'center' }}>
      <h2 style=${{ marginBottom: 12 }}>برای مدیریت <em>وارد شوید</em></h2>
      <p class="muted" style=${{ marginBottom: 24 }}>این بخش فقط برای مدیر سایت است.</p>
      <button class="btn" onClick=${() => go('login')}>ورود</button>
    </div></div></div>`;
  }
  if (isAdmin === null) {
    return html`<div class="page"><div class="wrap"><p class="muted" role="status">در حال بررسی دسترسی…</p></div></div>`;
  }
  if (isAdmin === false) {
    return html`<div class="page"><div class="wrap"><div class="auth" style=${{ textAlign: 'center' }}>
      <h2 style=${{ marginBottom: 12 }}>دسترسی <em>ندارید</em></h2>
      <p class="muted" style=${{ marginBottom: 24 }}>این صفحه فقط برای مدیر سایت است.</p>
      <button class="btn ghost" onClick=${() => go('home')}>بازگشت به خانه</button>
    </div></div></div>`;
  }

  if (mode === 'list') {
    return html`<div class="page"><div class="wrap">
      <div class="adm-head">
        <div>
          <div class="eyebrow">Admin</div>
          <h2 style=${{ marginTop: 6 }}>مدیریت <em>خودروها</em></h2>
          <p class="muted">همه خودروها، شامل پیش‌نویس‌ها.</p>
        </div>
        <button class="btn" onClick=${openCreate}><${Ic} n="plus"/>خودروی جدید</button>
      </div>

      ${loadErr ? html`<div class="adm-note" role="alert">${loadErr} <button class="rm" onClick=${load}>تلاش دوباره</button></div>` : null}
      ${rowErr ? html`<div class="adm-note" role="alert">${rowErr}</div>` : null}
      ${loading ? html`<p class="muted" role="status">در حال بارگذاری…</p>` : null}

      ${!loading && !rows.length && !loadErr
        ? html`<div class="empty">هنوز خودرویی ثبت نشده است.<br/><br/><button class="btn" onClick=${openCreate}>ساخت اولین خودرو</button></div>`
        : null}

      ${rows.length
        ? html`<div class="adm-list">
            ${rows.map((r) => html`<div class="adm-row" key=${r.id}>
              <div class="adm-row-main">
                <b>${r.name}</b>
                <span class="muted">${r.id} · ${r.category} · ${money(r.price)}</span>
              </div>
              <div class="adm-row-meta">
                <span class=${'adm-badge' + (r.published ? ' on' : '')}>${r.published ? 'منتشرشده' : 'پیش‌نویس'}</span>
                <span class="muted">${fmt((r.photos || []).length)} عکس</span>
              </div>
              <div class="adm-row-actions">
                <button class="btn ghost sm" onClick=${() => openEdit(r)}>ویرایش</button>
                <button class="btn ghost sm" onClick=${() => togglePublished(r)}>${r.published ? 'خروج از انتشار' : 'انتشار'}</button>
                <button class="rm" onClick=${() => deleteCar(r)}>حذف</button>
              </div>
            </div>`)}
          </div>`
        : null}
    </div></div>`;
  }

  const current = rows.find((r) => r.id === form.id);

  return html`<div class="page"><div class="wrap">
    <div class="adm-head">
      <div>
        <div class="eyebrow">Admin</div>
        <h2 style=${{ marginTop: 6 }}>${mode === 'create' ? 'خودروی' : 'ویرایش'} <em>${mode === 'create' ? 'جدید' : form.name}</em></h2>
      </div>
      <button class="btn ghost" onClick=${backToList}>بازگشت به فهرست</button>
    </div>

    ${rowErr ? html`<div class="adm-note" role="alert">${rowErr}</div>` : null}

    <div class="adm-form">
      <div class="adm-grid">
        ${textField('id', 'شناسه (id)', { disabled: mode !== 'create', max: 40, hint: mode === 'create' ? 'حروف کوچک انگلیسی، رقم و خط تیره؛ بعد از ساخت قابل تغییر نیست.' : 'شناسه بعد از ساخت قابل تغییر نیست.' })}
        ${textField('name', 'نام خودرو', { max: 120 })}
        ${textField('brand', 'برند', { max: 80 })}
        <div class=${'fld' + (formErr.category ? ' bad' : '')}>
          <label for="ad-category">دسته</label>
          <select id="ad-category" value=${form.category} onChange=${(e) => setField('category', e.target.value)}>
            ${CATS.map((c) => html`<option key=${c} value=${c}>${c}</option>`)}
          </select>
          ${formErr.category ? html`<div class="err" role="alert">${formErr.category}</div>` : null}
        </div>
        ${numField('price', 'قیمت ($)')}
        ${numField('hp', 'قدرت (hp)')}
        ${numField('zero_to_100', 'شتاب ۰–۱۰۰ (ثانیه)', { decimal: true })}
        ${numField('top_speed', 'حداکثر سرعت (km/h)')}
        ${numField('year', 'سال ساخت')}
        ${numField('seats', 'ظرفیت (نفر)')}
        ${textField('engine', 'پیشرانه', { max: 120 })}
        ${textField('tagline', 'شعار کوتاه (اختیاری)', { max: 120 })}
      </div>

      <div class=${'fld' + (formErr.description ? ' bad' : '')}>
        <label for="ad-description">توضیحات</label>
        <textarea id="ad-description" rows="5" maxlength="2000" value=${form.description}
          onInput=${(e) => setField('description', e.target.value)}></textarea>
        ${formErr.description ? html`<div class="err" role="alert">${formErr.description}</div>` : html`<div class="hint">${fmt(form.description.length)} / ۲۰۰۰ کاراکتر</div>`}
      </div>

      <label class="chk adm-check">
        <input type="checkbox" checked=${form.published} onChange=${(e) => setField('published', e.target.checked)}/>
        <span>منتشر شود (در سایت نمایش داده شود)</span>
      </label>

      <div class="adm-actions">
        <button class="btn" disabled=${saving} onClick=${save}>${saving ? 'در حال ذخیره…' : 'ذخیره'}</button>
        <button class="btn ghost" onClick=${backToList}>انصراف</button>
      </div>
    </div>

    ${mode === 'edit' && current ? photoBlock(current) : null}
    ${mode === 'create' ? html`<p class="adm-note">پس از ذخیره، امکان بارگذاری عکس و فریم ۳۶۰ درجه فعال می‌شود.</p>` : null}
  </div></div>`;
}
