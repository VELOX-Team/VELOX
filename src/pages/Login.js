import { html } from '../lib/html.js';
import { idClean } from '../lib/utils.js';

export default function Login(ctx) {
  const { user, go, li, liE, busy, showPw, setShowPw, setL, submitLi } = ctx;

  return html`<div class="page"><div class="wrap">
    ${user
      ? html`<div class="auth" style=${{ textAlign: 'center' }}>
          <div class="eyebrow">Welcome</div>
          <h2 style=${{ margin: '8px 0 12px' }}>${user.name}، <em>خوش آمدید</em></h2>
          <p class="muted" style=${{ marginBottom: 24 }}>شما وارد حساب خود شده‌اید.</p>
          <button class="btn" onClick=${() => go('catalog')}>مشاهده خودروها</button>
        </div>`
      : html`<form class="auth" autoComplete="on" noValidate onSubmit=${(e) => { e.preventDefault(); submitLi(); }}>
          <div class="eyebrow">Sign in</div>
          <h2 style=${{ marginTop: 6 }}>ورود به <em>حساب کاربری</em></h2>
          <p class="muted">اگر قبلا ثبت‌نام کرده‌اید، وارد شوید.</p>

          <div class=${'fld' + (liE ? ' bad' : '')}>
            <label for="li-id">ایمیل</label>
            <input id="li-id" name="email" type="email" inputMode="email" autoComplete="username"
              defaultValue=${li.id} maxlength="254" aria-invalid=${!!liE}
              onInput=${(ev) => setL('id', idClean(ev.target.value))}
              style=${{ direction: 'ltr', textAlign: 'left' }}/>
          </div>

          <div class=${'fld' + (liE ? ' bad' : '')}>
            <label for="li-pw">رمز عبور</label>
            <div class="pwrow">
              <input id="li-pw" name="password" type=${showPw ? 'text' : 'password'} autoComplete="current-password"
                defaultValue=${li.pw} aria-invalid=${!!liE} maxlength="128"
                onInput=${(ev) => setL('pw', ev.target.value)}
                style=${{ direction: 'ltr', textAlign: 'left' }}/>
              <button type="button" onClick=${() => setShowPw(!showPw)} aria-label="نمایش یا پنهان کردن رمز">${showPw ? 'پنهان' : 'نمایش'}</button>
            </div>
            ${liE ? html`<div class="err" role="alert">${liE}</div>` : null}
          </div>

          <button class="btn" type="submit" disabled=${busy} aria-busy=${busy}>
            ${busy ? html`<span class="sp" aria-hidden="true"></span>در حال ورود…` : 'ورود'}
          </button>
          <p class="note">حساب ندارید؟ <button class="lnk" type="button" onClick=${() => go('signup')}>ثبت‌نام کنید</button></p>
          <p class="note">اطلاعات حساب شما روی سرور نگهداری می‌شود.</p>
        </form>`}
  </div></div>`;
}
