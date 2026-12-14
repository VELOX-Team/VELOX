import '@fontsource/vazirmatn/200.css';
import '@fontsource/vazirmatn/300.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import './styles.css';

import { createRoot } from 'react-dom/client';
import { React, html } from './lib/html.js';
import App from './App.js';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('VELOX runtime error:', error, info);
  }
  render() {
    if (this.state.error) {
      return html`<div class="page"><div class="wrap">
        <div class="empty">
          <b style=${{ display: 'block', marginBottom: 8, color: 'var(--w)' }}>مشکلی در نمایش سایت پیش آمد.</b>
          صفحه را دوباره باز کنید؛ اگر مشکل ادامه داشت، اینترنت و اتصال به سرور را بررسی کنید.
          <br/><br/>
          <button class="btn" onClick=${() => location.reload()}>بارگذاری دوباره</button>
        </div>
      </div></div>`;
    }
    return this.props.children;
  }
}

window.__VELOX_BOOT__ = true;

createRoot(document.getElementById('root')).render(
  html`<${ErrorBoundary}><${App}/></${ErrorBoundary}>`
);
