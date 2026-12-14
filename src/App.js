import { html, useState, useEffect, useMemo, useRef } from './lib/html.js';
import { SB, OFF, mapErr } from './lib/supabase.js';
import { fmt, idClean, PWOK, loadFav, parseRoute } from './lib/utils.js';
import { CARS, CATS } from './data/raw.js';
import { mapRows } from './data/cars.js';
import { Ic } from './components/Icon.js';
import { Card } from './components/Card.js';
import Home from './pages/Home.js';
import Catalog from './pages/Catalog.js';
import CarPage from './pages/CarPage.js';
import Compare from './pages/Compare.js';
import Favs from './pages/Favs.js';
import Login from './pages/Login.js';
import Signup from './pages/Signup.js';
import Profile from './pages/Profile.js';
import Admin from './pages/Admin.js';

export default function App() {
  const [route, setRoute] = useState(parseRoute(location.hash));
  const [cars, setCars] = useState(CARS);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('همه');
  const [sort, setSort] = useState('new');
  const [favs, setFavs] = useState(loadFav);
  const [cmp, setCmp] = useState([]);
  const [menu, setMenu] = useState(false);
  const [view, setView] = useState(0);
  const [tab, setTab] = useState(0);
  const [hs, setHs] = useState(0);
  const [sel, setSel] = useState('f296');
  const [toast, setToast] = useState('');
  const [pick, setPick] = useState(null);
  const [fl, setFl] = useState({ br: '', yf: '', yt: '', pmin: '', pmax: '' });
  const [showF, setShowF] = useState(false);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(null);

  const [su, setSu] = useState({ name: '', id: '', pw: '', pw2: '', ok: false });
  const [suE, setSuE] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [li, setLi] = useState({ id: '', pw: '' });
  const [liE, setLiE] = useState('');
  const [busy, setBusy] = useState(false);
  const fails = useRef({ n: 0, until: 0 });
  const [pf, setPf] = useState({ name: '', cur: '', pw: '', pw2: '' });
  const [pfE, setPfE] = useState({});

  const setF = (k, v) => setFl((f) => ({ ...f, [k]: v }));
  const nF = Object.values(fl).filter(Boolean).length;
  const resetF = () => setFl({ br: '', yf: '', yt: '', pmin: '', pmax: '' });

  const say = (m) => {
    setToast(m);
    clearTimeout(window.__veloxToast);
    window.__veloxToast = setTimeout(() => setToast(''), 2600);
  };

  const go = (r) => {
    location.hash = r;
  };

  const reloadCars = async () => {
    if (!SB) return;
    try {
      const { data, error } = await SB.from('cars').select('*').eq('published', true);
      if (error) throw error;
      setCars(data && data.length ? mapRows(data) : CARS);
    } catch (e) {
      setCars(CARS);
    }
  };

  /* Auth + admin flag (the admin UI is cosmetic; RLS is the real guard). */
  useEffect(() => {
    try {
      localStorage.removeItem('velox-user');
      localStorage.removeItem('velox-accts');
    } catch (e) {}

    if (!SB) {
      setAuthLoading(false);
      return;
    }
    let alive = true;

    const apply = async (s) => {
      const u = s && s.user;
      if (!u) {
        if (alive) {
          setUser(null);
          setIsAdmin(null);
          setAuthLoading(false);
        }
        return;
      }
      let name = (u.user_metadata && u.user_metadata.name) || (u.email || '').split('@')[0];
      try {
        const r = await SB.from('profiles').select('name').eq('id', u.id).maybeSingle();
        if (r.data && r.data.name) name = r.data.name;
      } catch (e) {}
      if (!alive) return;
      setUser({ id: u.id, email: u.email, name });
      setAuthLoading(false);
      setIsAdmin(null);
      try {
        const r = await SB.rpc('is_admin');
        if (alive) setIsAdmin(!r.error && r.data === true);
      } catch (e) {
        if (alive) setIsAdmin(false);
      }
    };

    SB.auth
      .getSession()
      .then((r) => apply(r.data.session))
      .catch(() => setAuthLoading(false));
    const { data } = SB.auth.onAuthStateChange((ev, s) => {
      setTimeout(() => apply(s), 0);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    reloadCars();
  }, []);

  /* Merge guest favorites into the database after login. */
  useEffect(() => {
    if (!SB || !user) return;
    let alive = true;
    (async () => {
      try {
        const r = await SB.from('favorites').select('car_id');
        if (r.error) return;
        const db = (r.data || []).map((x) => x.car_id);
        const local = favs.filter((id) => !db.includes(id));
        if (local.length) {
          await SB.from('favorites').upsert(
            local.map((id) => ({ user_id: user.id, car_id: id })),
            { onConflict: 'user_id,car_id', ignoreDuplicates: true }
          );
        }
        if (alive) setFavs((f) => [...new Set([...f, ...db])]);
      } catch (e) {}
    })();
    return () => {
      alive = false;
    };
  }, [user && user.id]);

  useEffect(() => {
    if (route === 'profile' && user) setPf({ name: user.name, cur: '', pw: '', pw2: '' });
    setPfE({});
  }, [route, user && user.id]);

  const setS = (k, v) => {
    setSu((x) => ({ ...x, [k]: v }));
    setSuE((e) => ({ ...e, [k]: '' }));
  };

  const setL = (k, v) => {
    setLi((x) => ({ ...x, [k]: v }));
    setLiE('');
  };

  const setP = (k, v) => {
    setPf((x) => ({ ...x, [k]: v }));
    setPfE((e) => ({ ...e, [k]: '' }));
  };

  const logout = async () => {
    try {
      SB && (await SB.auth.signOut());
    } catch (err) {}
    setUser(null);
    setIsAdmin(null);
    setFavs([]);
    say('از حساب خارج شدید');
    go('home');
  };

  const saveName = async () => {
    const name = pf.name.trim();
    if (name.length < 2) {
      setPfE({ name: 'نام خود را وارد کنید (حداقل ۲ حرف).' });
      return;
    }
    if (!SB) {
      say(OFF);
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const r = await SB.from('profiles').update({ name }).eq('id', user.id);
      setBusy(false);
      if (r.error) {
        setPfE({ name: 'ذخیره نشد؛ دوباره تلاش کنید.' });
        return;
      }
      setUser({ ...user, name });
      say('تغییرات پروفایل ذخیره شد');
    } catch (err) {
      setBusy(false);
      say(OFF);
    }
  };

  const changePw = async () => {
    const e = {};
    const f = fails.current;
    const now = Date.now();
    if (f.until > now) {
      setPfE({ cur: 'تلاش ناموفق زیاد بود؛ ' + fmt(Math.ceil((f.until - now) / 1000)) + ' ثانیه دیگر دوباره تلاش کنید.' });
      return;
    }
    if (!pf.cur) e.cur = 'رمز عبور فعلی را وارد کنید.';
    if (!PWOK(pf.pw)) e.pw = 'رمز جدید حداقل ۸ کاراکتر و شامل حرف انگلیسی و عدد باشد.';
    else if (pf.pw2 !== pf.pw) e.pw2 = 'تکرار رمز جدید با رمز جدید یکسان نیست.';
    setPfE(e);
    if (Object.keys(e).length) return;
    if (!SB) {
      say(OFF);
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const v = await SB.auth.signInWithPassword({ email: user.email, password: pf.cur });
      if (v.error) {
        setBusy(false);
        f.n++;
        if (f.n >= 5) {
          f.n = 0;
          f.until = Date.now() + 30000;
        }
        setPfE({ cur: 'رمز عبور فعلی درست نیست.' });
        return;
      }
      const r = await SB.auth.updateUser({ password: pf.pw });
      setBusy(false);
      if (r.error) {
        setPfE({ pw: mapErr(r.error.message) });
        return;
      }
      fails.current = { n: 0, until: 0 };
      setPf((x) => ({ ...x, cur: '', pw: '', pw2: '' }));
      setShowPw(false);
      say('رمز عبور تغییر کرد');
    } catch (err) {
      setBusy(false);
      say(OFF);
    }
  };

  const submitLi = async () => {
    const f = fails.current;
    const now = Date.now();
    if (f.until > now) {
      setLiE('تلاش ناموفق زیاد بود؛ ' + fmt(Math.ceil((f.until - now) / 1000)) + ' ثانیه دیگر دوباره تلاش کنید.');
      return;
    }
    /* Read the DOM value too: Chrome/Edge autofill sometimes fills the box
       without firing React's onChange, so state alone can be empty. */
    const emailEl = document.getElementById('li-id');
    const pwEl = document.getElementById('li-pw');
    const email = (emailEl ? emailEl.value : li.id).trim().toLowerCase();
    const password = pwEl ? pwEl.value : li.pw;
    if (!email || !password) {
      setLiE('ایمیل و رمز عبور را وارد کنید.');
      return;
    }
    if (!SB) {
      setLiE(OFF);
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const r = await SB.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (r.error) {
        f.n++;
        if (f.n >= 5) {
          f.n = 0;
          f.until = Date.now() + 30000;
        }
        setLiE(mapErr(r.error.message));
        return;
      }
      fails.current = { n: 0, until: 0 };
      if (emailEl) emailEl.value = '';
      if (pwEl) pwEl.value = '';
      setLi({ id: '', pw: '' });
      setShowPw(false);
      say('خوش آمدید');
      go('home');
    } catch (err) {
      setBusy(false);
      setLiE(OFF);
    }
  };

  const submitSu = async () => {
    const e = {};
    const val = (id, fallback) => {
      const el = document.getElementById(id);
      return el ? el.value : fallback;
    };
    const name = val('su-name', su.name).trim();
    const email = val('su-id', su.id).trim().toLowerCase();
    const pw = val('su-pw', su.pw);
    const pw2 = val('su-pw2', su.pw2);
    const okEl = document.getElementById('su-ok');
    const ok = okEl ? okEl.checked : su.ok;
    if (name.length < 2) e.name = 'نام خود را وارد کنید (حداقل ۲ حرف).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.id = 'یک ایمیل معتبر وارد کنید.';
    if (!PWOK(pw)) e.pw = 'رمز عبور حداقل ۸ کاراکتر و شامل حرف انگلیسی و عدد باشد.';
    if (pw2 !== pw) e.pw2 = 'تکرار رمز عبور با رمز عبور یکسان نیست.';
    if (!ok) e.ok = 'برای ادامه باید قوانین را بپذیرید.';
    setSuE(e);
    if (Object.keys(e).length) {
      const k = Object.keys(e)[0];
      const el = document.getElementById('su-' + k);
      el && el.focus();
      return;
    }
    if (!SB) {
      say(OFF);
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const r = await SB.auth.signUp({
        email,
        password: pw,
        options: { data: { name }, emailRedirectTo: location.origin + location.pathname },
      });
      setBusy(false);
      if (r.error) {
        setSuE({ id: mapErr(r.error.message) });
        return;
      }
      ['su-name', 'su-id', 'su-pw', 'su-pw2'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      if (okEl) okEl.checked = false;
      setSu({ name: '', id: '', pw: '', pw2: '', ok: false });
      setShowPw(false);
      if (r.data.session) {
        say('ثبت‌نام انجام شد؛ خوش آمدید ' + name);
        go('home');
      } else {
        say('ایمیل تأیید ارسال شد؛ لینک آن را بزنید و بعد وارد شوید.');
        go('login');
      }
    } catch (err) {
      setBusy(false);
      say(OFF);
    }
  };

  useEffect(() => {
    const h = () => {
      setRoute(parseRoute(location.hash));
      setMenu(false);
      setView(0);
      setTab(0);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('velox-fav', JSON.stringify(favs));
    } catch (e) {}
  }, [favs]);

  useEffect(() => {
    if (route !== 'home') return;
    const t = setInterval(() => setHs((x) => x + 1), 7000);
    return () => clearInterval(t);
  }, [route, hs]);

  const toggleFav = (c) => {
    const on = favs.includes(c.id);
    setFavs((f) => (on ? f.filter((x) => x !== c.id) : [...f, c.id]));
    if (SB && user) {
      (on
        ? SB.from('favorites').delete().eq('user_id', user.id).eq('car_id', c.id)
        : SB.from('favorites').insert({ user_id: user.id, car_id: c.id })
      ).then(
        () => {},
        () => {}
      );
    }
    say(on ? c.n + ' از علاقه‌مندی‌ها حذف شد' : c.n + ' به علاقه‌مندی‌ها افزوده شد');
  };

  const toggleCmp = (c) => {
    if (cmp.includes(c.id)) {
      setCmp(cmp.filter((x) => x !== c.id));
      say(c.n + ' از مقایسه حذف شد');
    } else if (cmp.length >= 3) say('حداکثر سه خودرو را می‌توان مقایسه کرد');
    else {
      setCmp([...cmp, c.id]);
      say(c.n + ' به مقایسه افزوده شد');
    }
  };

  const startPick = (back) => {
    setPick({ back });
    go('catalog');
    window.scrollTo(0, 0);
  };

  const choose = (c) => {
    const b = (pick && pick.back) || 'home';
    setPick(null);
    if (cmp.includes(c.id)) say(c.n + ' قبلاً به مقایسه افزوده شده است');
    else if (cmp.length >= 3) say('حداکثر سه خودرو را می‌توان مقایسه کرد');
    else {
      setCmp([...cmp, c.id]);
      say(c.n + ' به مقایسه افزوده شد');
    }
    go(b);
    setTimeout(() => {
      if (b === 'home') {
        const e = document.getElementById('cmpsec');
        if (e) e.scrollIntoView({ block: 'center' });
      }
    }, 250);
  };

  const open = (c) => (pick ? choose(c) : go('car-' + c.id));

  useEffect(() => {
    if (route !== 'catalog') setPick(null);
  }, [route]);

  const list = useMemo(() => {
    let r = cars.filter(
      (x) =>
        (cat === 'همه' || x.c === cat) &&
        (x.n + x.c + x.e).toLowerCase().includes(q.trim().toLowerCase()) &&
        (!fl.br || x.br === fl.br) &&
        (!fl.yf || x.y >= +fl.yf) &&
        (!fl.yt || x.y <= +fl.yt) &&
        (!fl.pmin || x.p >= +fl.pmin) &&
        (!fl.pmax || x.p <= +fl.pmax)
    );
    if (sort === 'pa') r = [...r].sort((a, b) => a.p - b.p);
    if (sort === 'pd') r = [...r].sort((a, b) => b.p - a.p);
    if (sort === 'hp') r = [...r].sort((a, b) => b.hp - a.hp);
    return r;
  }, [cars, q, cat, sort, fl]);

  const renderCard = (c) =>
    html`<${Card} key=${c.id} c=${c} favs=${favs} cmp=${cmp} onOpen=${open} onFav=${toggleFav} onCmp=${toggleCmp}/>`;

  const ctx = {
    cars, route, go, say, reloadCars,
    CATS, fmt, money: undefined,
    user, authLoading, isAdmin,
    favs, cmp, toggleFav, toggleCmp, startPick, open,
    q, setQ, cat, setCat, sort, setSort, fl, setF, resetF, nF, showF, setShowF,
    view, setView, tab, setTab, sel, setSel, hs, setHs,
    pick, setPick, list, renderCard,
    su, suE, setS, submitSu,
    li, liE, setL, submitLi, busy, showPw, setShowPw,
    pf, pfE, setP, saveName, changePw, logout,
  };

  const car = route.startsWith('car-') ? cars.find((x) => route === 'car-' + x.id) : null;
  let page;

  if (car) page = CarPage({ ...ctx, car });
  else if (route === 'catalog') page = Catalog(ctx);
  else if (route === 'compare') page = Compare(ctx);
  else if (route === 'favs') page = Favs(ctx);
  else if (route === 'login') page = Login(ctx);
  else if (route === 'signup') page = Signup(ctx);
  else if (route === 'profile') page = Profile(ctx);
  else if (route === 'admin') page = html`<${Admin} ctx=${ctx}/>`;
  else page = Home(ctx);

  const nav = [
    ['home', 'خانه'],
    ['catalog', 'خودروها'],
    ['compare', 'مقایسه'],
  ];
  if (isAdmin === true) nav.push(['admin', 'مدیریت']);
  const base = route.startsWith('car-') ? 'catalog' : route;

  return html`<div>
    <header class="">
      <div class="wrap bar">
        <button class="logo" aria-label="VELOX – صفحه اصلی" onClick=${() => go('home')}>VELOX</button>
        <nav aria-label="ناوبری اصلی" class=${menu ? 'open' : ''}>
          ${nav.map(([r, l]) => html`<button key=${r} aria-current=${base === r ? 'page' : null} class=${base === r ? 'on' : ''} onClick=${() => go(r)}>${l}</button>`)}
        </nav>
        <div class="ico">
          ${user
            ? html`<button class="su on" title="پروفایل من" aria-label="پروفایل من" onClick=${() => go('profile')}>${user.name.split(' ')[0]}</button>`
            : html`<button class="su ln" onClick=${() => go('login')}>ورود</button><button class="su" onClick=${() => go('signup')}>ثبت‌نام</button>`}
          <button class="ib" aria-label="جست‌وجو" onClick=${() => { go('catalog'); setTimeout(() => { const e = document.getElementById('cs'); e && e.focus(); }, 60); }}><${Ic} n="search"/></button>
          <button class="ib" aria-label=${'علاقه‌مندی‌ها' + (favs.length ? ' (' + fmt(favs.length) + ')' : '')} onClick=${() => go('favs')}><${Ic} n="heart"/>${favs.length ? html`<i>${fmt(favs.length)}</i>` : null}</button>
          <button class="ib burger" aria-label="منو" aria-expanded=${menu} onClick=${() => setMenu(!menu)}><${Ic} n="menu"/></button>
        </div>
      </div>
    </header>

    ${page}

    ${cmp.length > 0 && route !== 'compare'
      ? html`<div class="cmpbar">
          <span>${fmt(cmp.length)} خودرو برای مقایسه انتخاب شده</span>
          <button class="btn" onClick=${() => go('compare')}>مقایسه</button>
          <button class="rm" onClick=${() => { setCmp([]); say('مقایسه پاک شد'); }}>پاک کردن</button>
        </div>`
      : null}

    <div class="toast" role="status" aria-live="polite" style=${{ opacity: toast ? 1 : 0 }}>${toast}</div>

    <footer><div class="wrap">
      <span class="logo" style=${{ fontSize: 18 }}>VELOX</span>
      <span>© ۲۰۲۶ VELOX · مشخصات و قیمت‌ها نمونه و نمایشی هستند</span>
    </div></footer>
  </div>`;
}
