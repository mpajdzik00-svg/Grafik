// Połączenie z zapleczem (Google Apps Script).
// WKLEJ TUTAJ adres aplikacji internetowej z Apps Script (Wdróż → Zarządzaj wdrożeniami → Adres URL):
const API_URL = 'https://script.google.com/macros/s/AKfycbwpJJAl-WWsT1RirbQadKSVfEbuPvm2y876lrqjJLsOTcbAo_UBBNCED9Rv3PI4AC0xgA/exec';

const Api = {
  skonfigurowane() {
    return !!window.DEMO_API || /^https:\/\/script\.google\.com\//.test(API_URL);
  },
  async call(action, token, data) {
    if (window.DEMO_API) return window.DEMO_API(action, token, data || {});
    const res = await fetch(API_URL, {
      method: 'POST',
      // text/plain nie wywołuje zapytania wstępnego CORS, którego Apps Script nie obsługuje
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token, data: data || {} })
    });
    if (!res.ok) throw new Error('Serwer odpowiedział błędem ' + res.status);
    return res.json();
  }
};
