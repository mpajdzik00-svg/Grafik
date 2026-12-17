'use strict';
/* Grafik I zmiany – strona aplikacji (etap 2). Dane przychodzą z Apps Script przez api.js, PDF z SECS czyta secs.js. */

const KODY = {
  S: ['S', 'Służba', 'służba'],
  CW: ['W', 'Wolne (CW)', 'wolne'],
  WS: ['WS', 'Wolne na siłę', 'na siłę'],
  UW: ['UW', 'Urlop wypoczynkowy', 'wypocz.'],
  UD: ['UD', 'Urlop dodatkowy', 'dodatk.'],
  UZ: ['UZ', 'Urlop zaległy', 'zaległy'],
  OD: ['OD', 'Odbiór nadgodzin', 'odbiór'],
  UO: ['UO', 'Urlop okolicznościowy', 'okolicz.'],
  L4S: ['L4S', 'L4 w czasie służby (100%)', 'w służbie'],
  L4: ['L4', 'L4 poza służbą (80%)', 'chorob.'],
  SZK: ['SZK', 'Szkolenie', 'szkol.'],
  KRW: ['Krew', 'Krew (krwiodawstwo)', 'krwiodaw.'],
  DL: ['DL', 'Delegacja', 'deleg.'],
  IN: ['IN', 'Inne', 'inne'],
  N8: ['8?', 'Niepełna służba 8 h (SECS) – do ustalenia', 'do ustal.'],
  NS: ['S+', 'Cała służba zamiast 8 h (+16 h)', '+16 h'],
  NU: ['U8', 'Urlop 8 h zamiast niepełnej służby', 'urlop 8 h'],
  W: ['W', 'Wolne', 'wolne']
};
const PULE_UI = [['UW', 'Wypoczynkowy'], ['UD', 'Dodatkowy'], ['UZ', 'Zaległy'], ['UO', 'Okolicznościowy']];
const KODY_ZATW = ['CW', 'WS', 'UW', 'UD', 'UZ', 'OD', 'UO', 'KRW', 'IN'];
const KODY_ADMIN = ['S', 'CW', 'WS', 'UW', 'UD', 'UZ', 'OD', 'UO', 'L4S', 'L4', 'SZK', 'KRW', 'DL', 'IN', 'N8', 'NS', 'NU'];
const RODZAJE = [['UW', 'Urlop wypoczynkowy'], ['UD', 'Urlop dodatkowy'], ['UZ', 'Urlop zaległy'], ['OD', 'Odbiór nadgodzin'], ['IN', 'Inne']];
const PRIORYTETY = { 1: 'Chcę wolne', 2: 'Ważna data', 3: 'Wesele / impreza' };
const NAZWY_FUNKCJI = { DZ: 'Dowódca zmiany', ZDZ: 'Zastępca dowódcy zmiany', 'Dowódca': 'Dowódca', Centralista: 'Centralista', Ratownik: 'Ratownik', Kierowca: 'Kierowca' };
const GRUPY = { DZ: 'Dowódcy', ZDZ: 'Dowódcy', 'Dowódca': 'Dowódcy', Centralista: 'Centrala', Ratownik: 'Ratownicy', Kierowca: 'Kierowcy' };
const MIESIACE = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
const MIES_DOP = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const TYG = ['nd', 'pn', 'wt', 'śr', 'czw', 'pt', 'sob'];
const STATUSY = { oczekuje: 'oczekuje', zatwierdzony: 'zatwierdzony', odrzucony: 'odrzucony', anulowany: 'anulowany' };

const IKONY = {
  grafik: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  moje: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  wnioski: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  osoby: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.5-5 6.5-5s5.7 1.5 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.4.1 4.3 1.3 5 3.9"/>',
  ustawienia: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>'
};

const stan = { token: null, user: null, widok: 'grafik', rok: 0, mies: 0, dane: null, offline: null, oczekujace: 0, zakladka: 'oczekuje' };

/* ---------- drobiazgi ---------- */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
function esc(s) {
  return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function pamiec(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch (e) { return null; }
  return null;
}
function p2(n) { return (n < 10 ? '0' : '') + n; }
function dataUTC(d) { return new Date(d + 'T00:00:00Z'); }
function tydzien(d) { return TYG[dataUTC(d).getUTCDay()]; }
function krotka(d) { return String(Number(d.slice(8, 10))) + '.' + d.slice(5, 7); }
function pelna(d) { const t = dataUTC(d); return t.getUTCDate() + ' ' + MIES_DOP[t.getUTCMonth()] + ' ' + t.getUTCFullYear(); }
function dzisLokalnie() { const t = new Date(); return t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate()); }
function roznicaDni(a, b) { return Math.round((dataUTC(b) - dataUTC(a)) / 864e5); }
function dodajDni(d, n) { return new Date(dataUTC(d).getTime() + n * 864e5).toISOString().slice(0, 10); }
function sluzbyWZakresie(od, doo, kotwica) {
  const out = [];
  if (!od || !doo || doo < od) return out;
  let d = od;
  const przes = ((roznicaDni(kotwica, d) % 3) + 3) % 3;
  if (przes) d = dodajDni(d, 3 - przes);
  while (d <= doo) { out.push(d); d = dodajDni(d, 3); }
  return out;
}
function nazwaKodu(k) { return (KODY[k] || [k, k])[1]; }
function nazwaRodzaju(k) { const r = RODZAJE.find(x => x[0] === k); return r ? r[1] : k; }

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('widoczny');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('widoczny'), 2800);
}

function okno(html) {
  zamknijOkno();
  const tlo = document.createElement('div');
  tlo.className = 'tlo-okna';
  tlo.innerHTML = '<div class="okno" role="dialog" aria-modal="true">' + html + '</div>';
  tlo.addEventListener('click', e => { if (e.target === tlo) zamknijOkno(); });
  document.body.appendChild(tlo);
  return tlo.firstElementChild;
}
function zamknijOkno() { $$('.tlo-okna').forEach(x => x.remove()); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') zamknijOkno(); });

/* ---------- połączenie z serwerem ---------- */
let wToku = 0;
async function wywolaj(akcja, dane, opcje) {
  opcje = opcje || {};
  wToku++;
  $('#pasek').className = 'trwa';
  try {
    let r = await Api.call(akcja, stan.token, dane || {});
    if (!r.ok && r.potwierdz) {
      if (!confirm(r.error + '\n\nZapisać mimo to?')) return { ok: false, anulowano: true };
      r = await Api.call(akcja, stan.token, Object.assign({}, dane, { potwierdz: true }));
    }
    if (!r.ok && r.kod === 'auth' && akcja !== 'login') wyloguj(r.error);
    return r;
  } catch (e) {
    return { ok: false, siec: true, error: 'Brak połączenia z serwerem. Sprawdź internet. Jeśli działa, sprawdź wdrożenie Apps Script: adres /exec w api.js i dostęp „Każdy”.' };
  } finally {
    wToku--;
    if (!wToku) $('#pasek').className = '';
  }
}

/* ---------- start, logowanie ---------- */
function domyslnyMiesiac() {
  const t = new Date();
  let r = t.getFullYear(), m = t.getMonth() + 2;
  if (t.getDate() > 25) m++;
  while (m > 12) { m -= 12; r++; }
  return [r, m];
}

function start() {
  stan.token = pamiec('grafik_token');
  try { stan.user = JSON.parse(pamiec('grafik_user') || 'null'); } catch (e) { stan.user = null; }
  const dm = domyslnyMiesiac();
  stan.rok = dm[0];
  stan.mies = dm[1];
  if (stan.token && stan.user) pokazAplikacje(); else pokazLogowanie();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

function pokazLogowanie(komunikat) {
  $('#app').innerHTML = `
    <main><div class="logowanie karta">
      <div class="znak">I</div>
      <h1>Grafik I zmiany</h1>
      <p class="pod">Zaloguj się nazwiskiem i PIN-em</p>
      ${Api.skonfigurowane() ? '' : '<div class="info zle">Brak adresu serwera. Uzupełnij API_URL w pliku api.js.</div>'}
      <form id="f-login">
        <label class="pole">Nazwisko<input id="l-nazwisko" autocomplete="username" autocapitalize="words" required></label>
        <label class="pole">PIN<input id="l-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="current-password" required></label>
        <div class="blad" id="l-blad">${esc(komunikat || '')}</div>
        <button class="btn" style="width:100%">Zaloguj</button>
      </form>
      <p class="cichy" style="text-align:center;margin:14px 0 0">Nie masz PIN-u? Poproś administratora zmiany.</p>
    </div></main>`;
  $('#f-login').onsubmit = async e => {
    e.preventDefault();
    const b = $('#f-login button');
    b.disabled = true;
    const r = await wywolaj('login', { nazwisko: $('#l-nazwisko').value, pin: $('#l-pin').value });
    b.disabled = false;
    if (!r.ok) { $('#l-blad').textContent = r.error; return; }
    zapiszSesje(r.token, r.user);
    stan.widok = 'grafik';
    pokazAplikacje();
  };
}

function zapiszSesje(token, user) {
  stan.token = token;
  stan.user = user;
  pamiec('grafik_token', token);
  pamiec('grafik_user', JSON.stringify(user));
}

function wyloguj(komunikat) {
  stan.token = null;
  stan.user = null;
  stan.dane = null;
  pamiec('grafik_token', null);
  pamiec('grafik_user', null);
  zamknijOkno();
  pokazLogowanie(komunikat);
}

function czyAdmin() { return stan.user && stan.user.rola === 'admin'; }

function pokazAplikacje() {
  const widoki = [['grafik', 'Grafik'], ['moje', 'Moje']];
  if (czyAdmin()) widoki.push(['wnioski', 'Wnioski'], ['osoby', 'Osoby'], ['ustawienia', 'Ustawienia']);
  $('#app').innerHTML = `
    <header>
      <h1>Grafik I zmiany</h1>
      <div class="kto">${esc(stan.user.nazwa)}<br><span style="opacity:.75">${czyAdmin() ? 'administrator' : esc(NAZWY_FUNKCJI[stan.user.funkcja] || '')}</span></div>
    </header>
    <main id="tresc"></main>
    <nav>${widoki.map(w => `<button data-w="${w[0]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IKONY[w[0]]}</svg>${w[1]}${w[0] === 'wnioski' ? '<span class="licznik ukryj" id="n-licznik"></span>' : ''}</button>`).join('')}</nav>`;
  $$('nav button').forEach(b => { b.onclick = () => przejdz(b.dataset.w); });
  przejdz(widoki.some(w => w[0] === stan.widok) ? stan.widok : 'grafik');
  if (czyAdmin()) odswiezLicznik();
}

function przejdz(widok) {
  stan.widok = widok;
  zamknijOkno();
  $$('nav button').forEach(b => b.classList.toggle('aktywny', b.dataset.w === widok));
  window.scrollTo(0, 0);
  ({ grafik: widokGrafik, moje: widokMoje, wnioski: widokWnioski, osoby: widokOsoby, ustawienia: widokUstawienia })[widok]();
}

async function odswiezLicznik() {
  const r = await wywolaj('wnioski', { status: 'oczekuje' });
  if (!r.ok) return;
  stan.oczekujace = r.wnioski.length;
  const l = $('#n-licznik');
  if (l) { l.textContent = stan.oczekujace; l.classList.toggle('ukryj', !stan.oczekujace); }
}

/* ---------- GRAFIK ---------- */
function widokGrafik() {
  $('#tresc').innerHTML = `
    <div class="naglowek-miesiaca bez-druku">
      <button id="g-pop" aria-label="Poprzedni miesiąc">‹</button>
      <h2>${MIESIACE[stan.mies - 1]} ${stan.rok}</h2>
      <button id="g-nast" aria-label="Następny miesiąc">›</button>
    </div>
    <div id="g-tresc"><div class="karta cichy">Wczytuję grafik…</div></div>`;
  $('#g-pop').onclick = () => zmienMiesiac(-1);
  $('#g-nast').onclick = () => zmienMiesiac(1);
  if (stan.dane && stan.dane.rok === stan.rok && stan.dane.miesiac === stan.mies) rysujGrafik();
  wczytajMiesiac();
}

function zmienMiesiac(o) {
  stan.mies += o;
  if (stan.mies < 1) { stan.mies = 12; stan.rok--; }
  if (stan.mies > 12) { stan.mies = 1; stan.rok++; }
  widokGrafik();
}

async function wczytajMiesiac() {
  const rok = stan.rok, mies = stan.mies;
  const klucz = 'grafik_m_' + rok + '-' + p2(mies);
  const r = await wywolaj('miesiac', { rok, miesiac: mies });
  if (rok !== stan.rok || mies !== stan.mies || stan.widok !== 'grafik') return;
  if (r.ok) {
    stan.dane = r;
    stan.offline = null;
    pamiec(klucz, JSON.stringify({ t: Date.now(), d: r }));
  } else if (r.siec && pamiec(klucz)) {
    const c = JSON.parse(pamiec(klucz));
    stan.dane = c.d;
    stan.offline = c.t;
  } else {
    if (!r.anulowano && $('#g-tresc')) $('#g-tresc').innerHTML = `<div class="info zle">${esc(r.error)}</div>`;
    return;
  }
  rysujGrafik();
}

function rysujGrafik() {
  const d = stan.dane;
  const el = $('#g-tresc');
  if (!el) return;
  let h = '';
  if (stan.offline) h += `<div class="info uwaga bez-druku">Brak połączenia – grafik zapisany ${new Date(stan.offline).toLocaleString('pl-PL')}.</div>`;
  const ostatni = d.dni[d.dni.length - 1];
  if (ostatni && ostatni >= d.dzis) {
    if (!d.poTerminie) {
      const ile = roznicaDni(d.dzis, d.termin);
      h += `<div class="info bez-druku">Wnioski na ${MIESIACE[d.miesiac - 1].toLowerCase()} przyjmowane do <b>${krotka(d.termin)}</b> (${ile === 0 ? 'dziś' : ile === 1 ? 'jutro' : 'za ' + ile + ' dni'}). Kliknij swoją kratkę, żeby poprosić o wolne.</div>`;
    } else {
      h += `<div class="info uwaga bez-druku">Termin na ${MIESIACE[d.miesiac - 1].toLowerCase()} minął ${krotka(d.termin)} – nowe wnioski będą oznaczone jako spóźnione.</div>`;
    }
  }
  h += `<div class="rzad bez-druku" style="margin-bottom:10px">
      <button class="btn maly" id="g-urlop">+ Dłuższe wolne / urlop</button>
      <span class="rozciagnij"></span>
      <button class="btn drugi maly" id="g-druk">Drukuj / PDF</button>
    </div>`;
  h += `<div class="druk-tytul">Grafik I zmiany – ${MIESIACE[d.miesiac - 1]} ${d.rok}</div>`;
  h += '<div class="tabela-wrap"><table class="grafik"><thead><tr><th class="osoba">Osoba</th>';
  d.dni.forEach(x => { h += `<th class="${x === d.dzis ? 'dzis' : ''}">${krotka(x)}<span class="tyg">${tydzien(x)}</span></th>`; });
  h += '</tr></thead><tbody>';
  let grupa = null;
  d.osoby.forEach(o => {
    const g = GRUPY[o.funkcja] || 'Inni';
    if (g !== grupa) {
      grupa = g;
      h += `<tr class="grupa"><td>${esc(g)}</td><td colspan="${d.dni.length}"></td></tr>`;
    }
    const tytul = o.nazwa + ' – ' + (NAZWY_FUNKCJI[o.funkcja] || o.funkcja);
    h += `<tr class="${o.ja ? 'ja' : ''}"><td class="osoba" title="${esc(tytul)}">${esc(o.nazwa)}${o.funkcja === 'DZ' || o.funkcja === 'ZDZ' ? '<small>' + o.funkcja + '</small>' : ''}</td>`;
    d.dni.forEach(x => { h += komorka(o, x, d.komorki[o.id][x], d.admin); });
    h += '</tr>';
  });
  const sumy = [['Na służbie', 'razem', 'razem'], ['Dowódcy', 'dowodcy', 'dowódcy'], ['Kierowcy', 'kierowcy', 'kierowcy'],
    ['Centrala', 'centrala', 'centrala'], ['Ratownicy', 'ratownicy', 'ratownicy']];
  sumy.forEach((s, i) => {
    h += `<tr class="suma${i === 0 ? ' pierwsza' : ''}"><td class="osoba">${s[0]}</td>`;
    d.dni.forEach(x => {
      const ob = d.obsada[x];
      const brak = ob.braki.some(b => b.indexOf(s[2]) === 0 || (s[1] === 'dowodcy' && b.indexOf('brak DZ') === 0));
      let txt = ob[s[1]];
      if (s[1] === 'ratownicy' && ob.ratownicyRazem > ob.ratownicy) txt = ob.ratownicy + '+' + (ob.ratownicyRazem - ob.ratownicy);
      if (i === 0 && ob.doUstalenia) txt += '+' + ob.doUstalenia + '?';
      let tyt = i === 0 && ob.braki.length ? 'Braki: ' + ob.braki.join(', ') : (s[1] === 'ratownicy' ? 'Ratownicy + nadwyżka dowódców i kierowców' : '');
      if (i === 0 && ob.doUstalenia) tyt += (tyt ? '. ' : '') + ob.doUstalenia + ' niepełnych służb do ustalenia' + (ob.okGdyPrzyjda ? ' – jeśli przyjdą, obsada będzie pełna' : '');
      const kl = brak ? (ob.okGdyPrzyjda ? 'niepewne' : 'brak') : '';
      h += `<td class="${kl}" title="${esc(tyt)}">${txt}</td>`;
    });
    h += '</tr>';
  });
  h += '</tbody></table></div>';
  h += `<div class="legenda">
      <span><span class="pr k-S">S</span>służba</span>
      <span><span class="pr k-W">W</span>wolne (CW)</span>
      <span><span class="pr k-WS">WS</span>wolne na siłę</span>
      <span><span class="pr k-UW">UW</span>urlop</span>
      <span><span class="pr k-OD">OD</span>odbiór</span>
      <span><span class="pr k-L4">L4</span>zwolnienie</span>
      <span><span class="pr k-SZK">SZK</span>szkolenie</span>
      <span><span class="pr k-KRW">Krew</span>krwiodawstwo</span>
      <span><span class="pr p-1">1</span><span class="pr p-2">2</span><span class="pr p-3">3</span>wniosek i jego ważność</span>
      <span><span class="pr p-U">U?</span>wniosek o urlop</span>
      <span><span class="pr k-N8">8?</span>niepełna służba 8 h</span>
      <span><span class="pr k-NS">S+</span>cała służba (+16 h)</span>
      <span><span class="pr k-NU">U8</span>urlop 8 h</span>
      <span><b>!</b> spóźniony</span>
    </div>`;
  el.innerHTML = h;
  $('#g-urlop').onclick = () => oknoUrlopu();
  $('#g-druk').onclick = () => window.print();
  $('table.grafik').onclick = e => {
    const td = e.target.closest('td.klik');
    if (td) klikKomorki(td.dataset.o, td.dataset.d);
  };
}

function komorka(o, x, c, admin) {
  const klik = admin || o.ja;
  let kl = 'k k-' + c.k;
  let tekst = (KODY[c.k] || [c.k])[0];
  let tytul = nazwaKodu(c.k);
  if (c.p !== undefined && c.p !== null && (c.k === 'S' || c.k === 'N8')) {
    kl += ' p-' + c.p;
    tekst = c.p === 'U' ? 'U?' : (c.p === 'N' ? '8?' : String(c.p));
    tytul = c.p === 'U' ? 'Wniosek o urlop' : (c.p === 'N' ? 'Wniosek: ' + nazwaKodu(c.rodz || '') : 'Wniosek: ' + PRIORYTETY[c.p]);
    if (c.kom) tytul += ' – ' + c.kom;
  }
  if (c.n) tytul += ' – ' + c.n;
  return `<td class="${kl}${klik ? ' klik' : ''}" data-o="${esc(o.id)}" data-d="${x}" title="${esc(tytul)}">${esc(tekst)}${c.sp ? '<span class="sp">!</span>' : ''}${c.n ? '<span class="nt"></span>' : ''}</td>`;
}

function klikKomorki(oid, x) {
  const d = stan.dane;
  const o = d.osoby.find(z => z.id === oid);
  const c = d.komorki[oid][x];
  if (d.admin) return oknoAdmina(o, x, c);
  if (!o.ja) return;
  if (c.wid) return oknoMojegoWniosku(c, x);
  if (c.k === 'N8') {
    if (x < d.dzis) return toast('Ten dzień już minął.');
    return oknoNiepelnej(x);
  }
  if (c.k !== 'S') {
    const el = okno(`<h3>${tydzien(x)} ${pelna(x)}</h3><p class="pod">${esc(nazwaKodu(c.k))}</p>${c.n ? '<p>' + esc(c.n) + '</p>' : ''}<button class="btn drugi" style="width:100%">Zamknij</button>`);
    $('button', el).onclick = zamknijOkno;
    return;
  }
  if (x < d.dzis) return toast('Ten dzień już minął.');
  oknoWniosku(x);
}

function oknoWniosku(x) {
  let prio = 1;
  const lim = stan.dane.limity || {}, uz = stan.dane.mojePriorytety || {};
  const zostalo = n => (lim[n] ? lim[n] - (uz[n] || 0) : null);
  const el = okno(`
    <h3>Wolne: ${tydzien(x)} ${pelna(x)}</h3>
    <p class="pod">Wniosek o wolne na tę służbę</p>
    ${stan.dane.poTerminie ? '<div class="info uwaga">Termin minął – wniosek zostanie oznaczony jako spóźniony.</div>' : ''}
    <div class="wybor">${[1, 2, 3].map(n => {
      const z = zostalo(n);
      return `<button type="button" data-p="${n}" class="${n === 1 ? 'wybrany' : ''}" ${z !== null && z <= 0 ? 'disabled' : ''}><b><span class="badge p-${n}">${n}</span></b>${PRIORYTETY[n]}${z !== null ? `<span class="limit">${z > 0 ? 'zostało ' + z + ' w miesiącu' : 'limit wykorzystany'}</span>` : ''}</button>`;
    }).join('')}</div>
    <label class="pole">Komentarz (opcjonalnie)<textarea id="w-kom" rows="2" maxlength="300"></textarea></label>
    <div class="blad" id="w-blad"></div>
    <div class="rzad"><button class="btn drugi" id="w-anuluj">Anuluj</button><button class="btn rozciagnij" id="w-wyslij">Wyślij wniosek</button></div>`);
  $$('.wybor button', el).forEach(b => {
    b.onclick = () => { prio = Number(b.dataset.p); $$('.wybor button', el).forEach(z => z.classList.toggle('wybrany', z === b)); };
  });
  $('#w-anuluj', el).onclick = zamknijOkno;
  $('#w-wyslij', el).onclick = async () => {
    const b = $('#w-wyslij', el);
    b.disabled = true;
    const r = await wywolaj('zlozWniosek', { typ: 'dzien', data: x, priorytet: prio, komentarz: $('#w-kom', el).value });
    b.disabled = false;
    if (!r.ok) { $('#w-blad', el).textContent = r.error; return; }
    zamknijOkno();
    toast(r.spozniony ? 'Wniosek zapisany jako spóźniony.' : 'Wniosek zapisany.');
    wczytajMiesiac();
  };
}

function oknoNiepelnej(x) {
  const el = okno(`
    <h3>Niepełna służba: ${tydzien(x)} ${pelna(x)}</h3>
    <p class="pod">SECS zaplanował Ci tu tylko 8 h. Zgłoś, jak ją rozliczasz – administrator zatwierdzi.</p>
    <div class="kody" style="grid-template-columns:1fr 1fr">
      <button type="button" class="k-NS" data-r="NS">Cała służba<small>24 h, +16 h nadgodzin</small></button>
      <button type="button" class="k-NU" data-r="NU">Urlop 8 h<small>1 dzień urlopu wypocz.</small></button>
    </div>
    <label class="pole">Komentarz (opcjonalnie)<textarea id="n-kom" rows="2" maxlength="300"></textarea></label>
    <div class="blad" id="n-blad"></div>
    <button class="btn drugi" id="n-anuluj" style="width:100%">Anuluj</button>`);
  $('#n-anuluj', el).onclick = zamknijOkno;
  $$('[data-r]', el).forEach(b => {
    b.onclick = async () => {
      const r = await wywolaj('zlozWniosek', { typ: 'n8', data: x, rodzaj: b.dataset.r, komentarz: $('#n-kom', el).value });
      if (!r.ok) { $('#n-blad', el).textContent = r.error; return; }
      zamknijOkno();
      toast('Zgłoszone. Czeka na zatwierdzenie.');
      wczytajMiesiac();
    };
  });
}

function oknoMojegoWniosku(c, x) {
  const opis = c.p === 'U'
    ? `Wniosek o dłuższe wolne: ${esc(nazwaRodzaju(c.rodz))}, ${krotka(c.od)}–${krotka(c.do)}`
    : (c.p === 'N' ? `Niepełna służba – zgłoszone: ${esc(nazwaKodu(c.rodz))}` : `Wniosek o wolne, ważność <span class="badge p-${c.p}">${c.p}</span> ${PRIORYTETY[c.p]}`);
  const el = okno(`
    <h3>${tydzien(x)} ${pelna(x)}</h3>
    <p class="pod">${opis}</p>
    <p><span class="chip oczekuje">czeka na decyzję</span> ${c.sp ? '<span class="chip spozniony">spóźniony</span>' : ''}</p>
    ${c.kom ? '<p>„' + esc(c.kom) + '”</p>' : ''}
    <div class="blad" id="mw-blad"></div>
    <div class="rzad"><button class="btn drugi" id="mw-zamknij">Zamknij</button><button class="btn czerwony rozciagnij" id="mw-anuluj">Anuluj wniosek</button></div>`);
  $('#mw-zamknij', el).onclick = zamknijOkno;
  $('#mw-anuluj', el).onclick = async () => {
    if (!confirm('Anulować ten wniosek?')) return;
    const r = await wywolaj('anulujWniosek', { id: c.wid });
    if (!r.ok) { $('#mw-blad', el).textContent = r.error; return; }
    zamknijOkno();
    toast('Wniosek anulowany.');
    wczytajMiesiac();
  };
}

function oknoUrlopu() {
  const dzis = (stan.dane && stan.dane.dzis) || dzisLokalnie();
  const kotwica = (stan.dane && stan.dane.kotwica) || '2027-01-03';
  const el = okno(`
    <h3>Dłuższe wolne / urlop</h3>
    <p class="pod">Wniosek obejmie wszystkie służby zmiany w wybranym okresie.</p>
    <div class="rzad">
      <label class="pole rozciagnij">Od<input type="date" id="u-od" min="${dzis}"></label>
      <label class="pole rozciagnij">Do<input type="date" id="u-do" min="${dzis}"></label>
    </div>
    <label class="pole">Rodzaj<select id="u-rodz">${RODZAJE.map(r => `<option value="${r[0]}">${r[1]}</option>`).join('')}</select></label>
    <div class="info" id="u-ile">Wybierz daty.</div>
    <label class="pole">Komentarz (opcjonalnie)<textarea id="u-kom" rows="2" maxlength="300"></textarea></label>
    <div class="blad" id="u-blad"></div>
    <div class="rzad"><button class="btn drugi" id="u-anuluj">Anuluj</button><button class="btn rozciagnij" id="u-wyslij">Wyślij wniosek</button></div>`);
  const policz = () => {
    const od = $('#u-od', el).value, doo = $('#u-do', el).value, rodz = $('#u-rodz', el).value;
    if (od && !doo) $('#u-do', el).value = od;
    const n = sluzbyWZakresie(od, $('#u-do', el).value, kotwica).length;
    let t = 'Wybierz daty.';
    if (od && $('#u-do', el).value) {
      if (!n) t = 'W tym okresie zmiana nie ma służby.';
      else if (rodz === 'OD') t = `Obejmuje <b>${n}</b> ${n === 1 ? 'służbę' : n < 5 ? 'służby' : 'służb'} = <b>${24 * n} h</b> odbioru.`;
      else if (rodz === 'IN') t = `Obejmuje <b>${n}</b> ${n === 1 ? 'służbę' : n < 5 ? 'służby' : 'służb'}.`;
      else t = `Obejmuje <b>${n}</b> ${n === 1 ? 'służbę' : n < 5 ? 'służby' : 'służb'} = <b>${3 * n} dni</b> urlopu.`;
    }
    $('#u-ile', el).innerHTML = t;
  };
  ['#u-od', '#u-do', '#u-rodz'].forEach(s => { $(s, el).onchange = policz; });
  $('#u-anuluj', el).onclick = zamknijOkno;
  $('#u-wyslij', el).onclick = async () => {
    const b = $('#u-wyslij', el);
    b.disabled = true;
    const r = await wywolaj('zlozWniosek', { typ: 'zakres', od: $('#u-od', el).value, do: $('#u-do', el).value, rodzaj: $('#u-rodz', el).value, komentarz: $('#u-kom', el).value });
    b.disabled = false;
    if (!r.ok) { $('#u-blad', el).textContent = r.error; return; }
    zamknijOkno();
    toast('Wniosek zapisany: ' + r.sluzby + ' ' + (r.sluzby === 1 ? 'służba' : r.sluzby < 5 ? 'służby' : 'służb') + '.');
    if (stan.widok === 'grafik') wczytajMiesiac(); else przejdz(stan.widok);
  };
}

function przyciskKodu(k, typ) {
  return `<button type="button" class="k-${k}" data-${typ}="${k}">${esc(KODY[k][0])}<small>${esc(KODY[k][2])}</small></button>`;
}

function oknoAdmina(o, x, c) {
  let h = `<h3>${esc(o.nazwa)}</h3>
    <p class="pod">${tydzien(x)} ${pelna(x)} · teraz: <b>${esc(nazwaKodu(c.k))}</b>${c.n ? ' · ' + esc(c.n) : ''}</p>`;
  if (c.wid && c.p === 'N') {
    h += `<div class="info">Niepełna służba 8 h z SECS. Strażak zgłasza: <b>${esc(nazwaKodu(c.rodz))}</b>${c.kom ? '<br>„' + esc(c.kom) + '”' : ''}</div>
      <div class="rzad" style="margin-bottom:8px"><button class="btn zielony rozciagnij" data-z="${esc(c.rodz)}">Zatwierdź: ${esc(KODY[c.rodz][0])}</button></div>`;
  } else if (c.k === 'N8') {
    h += `<div class="info uwaga">Niepełna służba: SECS zaplanował tylko 8 h. Rozstrzygnij, jak ją rozliczyć.</div>
      <div class="kody" style="grid-template-columns:1fr 1fr">${przyciskKodu('NS', 'u')}${przyciskKodu('NU', 'u')}</div>`;
  } else if (c.wid) {
    const opis = c.p === 'U'
      ? `Wniosek o dłuższe wolne (${esc(nazwaRodzaju(c.rodz))}) ${krotka(c.od)}–${krotka(c.do)}. Decyzja obejmie cały okres.`
      : `Wniosek o wolne, ważność <span class="badge p-${c.p}">${c.p}</span> ${PRIORYTETY[c.p]}`;
    h += `<div class="info">${opis}${c.sp ? ' · <b>spóźniony</b>' : ''}${c.kom ? '<br>„' + esc(c.kom) + '”' : ''}</div>
      <p class="cichy" style="margin:0 0 6px">Zatwierdź jako:</p>
      <div class="kody">${KODY_ZATW.map(k => przyciskKodu(k, 'z')).join('')}</div>
      <div class="rzad" style="margin-bottom:14px">
        <input id="a-powod" class="rozciagnij" maxlength="200" placeholder="Powód odrzucenia (opcjonalnie)" style="padding:10px;border:1px solid #c8ccd6;border-radius:8px;font-size:16px;min-width:0">
        <button class="btn czerwony maly" id="a-odrzuc">Odrzuć</button>
      </div>`;
  }
  h += `<p class="cichy" style="margin:0 0 6px">${c.wid ? 'Albo wpisz w grafiku bez wniosku:' : 'Wpisz w grafiku:'}</p>
    <div class="kody">${KODY_ADMIN.map(k => przyciskKodu(k, 'u')).join('')}</div>
    <label class="pole">Notatka (opcjonalnie)<input id="a-notatka" maxlength="200" value="${esc(c.n || '')}"></label>
    ${o.ja && (c.k === 'S' || c.k === 'N8') && !c.wid && x >= stan.dane.dzis ? `<button class="btn drugi" id="a-moj" style="width:100%;margin-bottom:8px">${c.k === 'N8' ? 'Zgłoś własne rozliczenie' : 'Złóż własny wniosek o wolne'}</button>` : ''}
    <div class="blad" id="a-blad"></div>
    <button class="btn drugi" id="a-zamknij" style="width:100%">Zamknij</button>`;
  const el = okno(h);
  const po = (r, msg) => {
    if (!r.ok) { if (!r.anulowano) $('#a-blad', el).textContent = r.error; return; }
    zamknijOkno();
    toast(msg);
    wczytajMiesiac();
    odswiezLicznik();
  };
  $('#a-zamknij', el).onclick = zamknijOkno;
  if ($('#a-moj', el)) $('#a-moj', el).onclick = () => (c.k === 'N8' ? oknoNiepelnej(x) : oknoWniosku(x));
  $$('[data-z]', el).forEach(b => {
    b.onclick = async () => {
      const r = await wywolaj('decyzja', { id: c.wid, akcja: 'zatwierdz', kod: b.dataset.z });
      po(r, 'Zatwierdzono: ' + nazwaKodu(b.dataset.z) + '.');
    };
  });
  if ($('#a-odrzuc', el)) {
    $('#a-odrzuc', el).onclick = async () => {
      const r = await wywolaj('decyzja', { id: c.wid, akcja: 'odrzuc', powod: $('#a-powod', el).value });
      po(r, 'Wniosek odrzucony.');
    };
  }
  $$('[data-u]', el).forEach(b => {
    b.onclick = async () => {
      const r = await wywolaj('ustawKod', { osobaId: o.id, data: x, kod: b.dataset.u, notatka: $('#a-notatka', el).value });
      po(r, 'Zapisano: ' + nazwaKodu(b.dataset.u) + '.');
    };
  });
}

/* ---------- MOJE ---------- */
async function widokMoje() {
  const u = stan.user;
  $('#tresc').innerHTML = `
    <div class="karta" id="m-saldo"><h2>Mój urlop</h2><div class="cichy">Wczytuję…</div></div>
    <div class="karta">
      <div class="rzad" style="margin-bottom:4px"><h2 class="rozciagnij" style="margin:0">Moje wnioski</h2><button class="btn maly" id="m-urlop">+ Dłuższe wolne</button></div>
      <div id="m-lista" class="cichy">Wczytuję…</div>
    </div>
    <div class="karta">
      <h2>Mój profil</h2>
      <p style="margin-top:0">${esc(u.nazwa)} · ${esc(NAZWY_FUNKCJI[u.funkcja] || u.funkcja)}${czyAdmin() ? ' · administrator' : ''}</p>
      <form id="f-pin">
        <label class="pole">Obecny PIN<input type="password" inputmode="numeric" maxlength="6" id="p-stary" autocomplete="current-password" required></label>
        <label class="pole">Nowy PIN (4–6 cyfr)<input type="password" inputmode="numeric" maxlength="6" id="p-nowy" autocomplete="new-password" required></label>
        <label class="pole">Powtórz nowy PIN<input type="password" inputmode="numeric" maxlength="6" id="p-nowy2" autocomplete="new-password" required></label>
        <div class="blad" id="p-blad"></div>
        <button class="btn">Zmień PIN</button>
      </form>
      <button class="btn drugi" id="m-wyloguj" style="margin-top:12px;width:100%">Wyloguj</button>
    </div>`;
  $('#m-urlop').onclick = () => oknoUrlopu();
  $('#m-wyloguj').onclick = () => { if (confirm('Wylogować?')) wyloguj(); };
  $('#f-pin').onsubmit = async e => {
    e.preventDefault();
    if ($('#p-nowy').value !== $('#p-nowy2').value) { $('#p-blad').textContent = 'Nowe PIN-y się różnią.'; return; }
    const r = await wywolaj('zmienPin', { stary: $('#p-stary').value, nowy: $('#p-nowy').value });
    if (!r.ok) { $('#p-blad').textContent = r.error; return; }
    zapiszSesje(r.token, stan.user);
    $('#f-pin').reset();
    $('#p-blad').textContent = '';
    toast('PIN zmieniony.');
  };
  wywolaj('mojeSaldo', {}).then(s => { if (stan.widok === 'moje') rysujSaldo(s); });
  const r = await wywolaj('mojeWnioski', {});
  if (stan.widok !== 'moje') return;
  const el = $('#m-lista');
  if (!r.ok) { el.innerHTML = `<div class="info zle">${esc(r.error)}</div>`; return; }
  if (!r.wnioski.length) { el.innerHTML = 'Nie masz jeszcze żadnych wniosków. Kliknij swoją kratkę w grafiku, żeby poprosić o wolne.'; return; }
  el.classList.remove('cichy');
  el.innerHTML = r.wnioski.map(w => `
    <div class="wiersz">
      <div class="tresc">
        <div class="tytul">${opisTerminu(w)}</div>
        <div style="margin:3px 0"><span class="chip ${w.status}">${STATUSY[w.status] || w.status}</span>
          ${w.spozniony ? '<span class="chip spozniony">spóźniony</span>' : ''}
          ${w.status === 'zatwierdzony' && w.kod ? '<span class="cichy">jako ' + esc(nazwaKodu(w.kod)) + '</span>' : ''}</div>
        ${w.komentarz ? '<div class="cichy">„' + esc(w.komentarz) + '”</div>' : ''}
        ${w.status === 'odrzucony' && w.powod ? '<div class="cichy">Powód: ' + esc(w.powod) + '</div>' : ''}
      </div>
      ${w.status === 'oczekuje' ? `<button class="btn drugi maly" data-anuluj="${esc(w.id)}">Anuluj</button>` : ''}
    </div>`).join('');
  $$('[data-anuluj]', el).forEach(b => {
    b.onclick = async () => {
      if (!confirm('Anulować ten wniosek?')) return;
      const x = await wywolaj('anulujWniosek', { id: b.dataset.anuluj });
      if (!x.ok) { toast(x.error); return; }
      toast('Wniosek anulowany.');
      stan.dane = null;
      widokMoje();
    };
  });
}

function rysujSaldo(r) {
  const el = $('#m-saldo');
  if (!el) return;
  if (!r.ok) { el.innerHTML = '<h2>Mój urlop</h2><div class="info zle">' + esc(r.error) + '</div>'; return; }
  let h = '<h2>Mój urlop</h2>';
  r.lata.forEach(l => {
    const kafle = PULE_UI.filter(p => l.salda[p[0]].pula !== null || l.salda[p[0]].uzyte || l.salda[p[0]].oczekuje).map(p => {
      const s = l.salda[p[0]];
      const sl = s.zostalo !== null ? Math.floor(s.zostalo / r.dniZaSluzbe) : null;
      return `<div class="kafel">
        <div class="cichy">${p[1]} ${l.rok}</div>
        <div class="liczba">${s.zostalo !== null ? s.zostalo : '–'}<small> ${s.zostalo !== null ? 'dni' : ''}</small></div>
        <div class="cichy">${s.pula !== null ? `z ${s.pula} · ${sl} ${sl === 1 ? 'służba' : sl > 1 && sl < 5 ? 'służby' : 'służb'}` : 'pula nieustawiona'}${s.uzyte ? ' · wykorzystane ' + s.uzyte : ''}${s.oczekuje ? ' · czeka ' + s.oczekuje : ''}</div>
      </div>`;
    });
    h += kafle.length ? `<div class="kafle">${kafle.join('')}</div>` : `<p class="cichy">Na ${l.rok} administrator nie wpisał jeszcze puli urlopu.</p>`;
  });
  h += `<p class="cichy" style="margin:8px 0 0">Jedna służba 24 h = ${r.dniZaSluzbe} dni urlopu, urlop 8 h = 1 dzień.</p>`;
  el.innerHTML = h;
}

function opisTerminu(w) {
  if (w.typ === 'n8') return `${tydzien(w.od)} ${pelna(w.od)} · niepełna służba: ${esc(nazwaKodu(w.rodzaj))}`;
  if (w.typ === 'dzien') return `${tydzien(w.od)} ${pelna(w.od)} <span class="badge p-${w.priorytet}">${w.priorytet}</span>`;
  return `${krotka(w.od)}–${krotka(w.do)}.${w.do.slice(0, 4)} · ${esc(nazwaRodzaju(w.rodzaj))}`;
}

/* ---------- WNIOSKI (admin) ---------- */
async function widokWnioski() {
  $('#tresc').innerHTML = `
    <div class="zakladki">
      <button data-z="oczekuje" class="${stan.zakladka === 'oczekuje' ? 'aktywny' : ''}">Do decyzji</button>
      <button data-z="wszystkie" class="${stan.zakladka === 'wszystkie' ? 'aktywny' : ''}">Historia</button>
    </div>
    <div id="wn-lista"><div class="karta cichy">Wczytuję…</div></div>`;
  $$('.zakladki button').forEach(b => { b.onclick = () => { stan.zakladka = b.dataset.z; widokWnioski(); }; });
  const r = await wywolaj('wnioski', { status: stan.zakladka });
  if (stan.widok !== 'wnioski') return;
  const el = $('#wn-lista');
  if (!r.ok) { el.innerHTML = `<div class="info zle">${esc(r.error)}</div>`; return; }
  if (stan.zakladka === 'oczekuje') {
    stan.oczekujace = r.wnioski.length;
    const l = $('#n-licznik');
    if (l) { l.textContent = stan.oczekujace; l.classList.toggle('ukryj', !stan.oczekujace); }
  }
  if (!r.wnioski.length) { el.innerHTML = '<div class="karta cichy">Brak wniosków.</div>'; return; }
  let h = '';
  let grupa = null;
  r.wnioski.forEach(w => {
    const g = stan.zakladka === 'oczekuje' ? (w.typ !== 'zakres' ? `${tydzien(w.od)} ${pelna(w.od)}` : 'Dłuższe wolne od ' + pelna(w.od)) : null;
    if (g && g !== grupa) {
      if (grupa !== null) h += '</div>';
      grupa = g;
      h += `<div class="karta"><h2>${g}</h2>`;
    } else if (!g && grupa === null) {
      grupa = '';
      h += '<div class="karta">';
    }
    h += wierszWniosku(w);
  });
  h += '</div>';
  el.innerHTML = h;
  $$('[data-zatw]', el).forEach(b => {
    b.onclick = async () => {
      const kod = $('select[data-kod="' + b.dataset.zatw + '"]', el).value;
      const x = await wywolaj('decyzja', { id: b.dataset.zatw, akcja: 'zatwierdz', kod });
      if (!x.ok) { if (!x.anulowano) toast(x.error); return; }
      toast('Zatwierdzono.');
      stan.dane = null;
      widokWnioski();
    };
  });
  $$('[data-odrz]', el).forEach(b => {
    b.onclick = async () => {
      const powod = prompt('Powód odrzucenia (opcjonalnie):', '');
      if (powod === null) return;
      const x = await wywolaj('decyzja', { id: b.dataset.odrz, akcja: 'odrzuc', powod });
      if (!x.ok) { toast(x.error); return; }
      toast('Odrzucono.');
      stan.dane = null;
      widokWnioski();
    };
  });
  $$('[data-cofnij]', el).forEach(b => {
    b.onclick = async () => {
      if (!confirm('Cofnąć zatwierdzenie? Wpisy znikną z grafiku.')) return;
      const x = await wywolaj('anulujWniosek', { id: b.dataset.cofnij });
      if (!x.ok) { toast(x.error); return; }
      toast('Cofnięto.');
      stan.dane = null;
      widokWnioski();
    };
  });
}

function wierszWniosku(w) {
  const oczek = w.status === 'oczekuje';
  const domyslny = w.typ === 'zakres' ? w.rodzaj : 'CW';
  let h = `<div class="wiersz"><div class="tresc">
    <div class="tytul">${esc(w.osoba)} ${w.typ === 'dzien' ? `<span class="badge p-${w.priorytet}">${w.priorytet}</span> <span class="cichy">${PRIORYTETY[w.priorytet]}</span>` : ''}</div>
    ${stan.zakladka !== 'oczekuje' || w.typ !== 'dzien' ? '<div>' + opisTerminu(w) + (w.sluzby ? ' · ' + w.sluzby + ' sł.' : '') + '</div>' : ''}
    <div style="margin:3px 0">${!oczek ? `<span class="chip ${w.status}">${STATUSY[w.status]}</span> ` : ''}${w.spozniony ? '<span class="chip spozniony">spóźniony</span> ' : ''}
      ${w.status === 'zatwierdzony' && w.kod ? '<span class="cichy">jako ' + esc(nazwaKodu(w.kod)) + '</span>' : ''}
      ${!oczek && w.decyzjaKto ? '<span class="cichy"> · ' + esc(w.decyzjaKto) + ', ' + esc(String(w.decyzjaKiedy).slice(0, 16)) + '</span>' : ''}</div>
    ${w.komentarz ? '<div class="cichy">„' + esc(w.komentarz) + '”</div>' : ''}
    ${w.status === 'odrzucony' && w.powod ? '<div class="cichy">Powód: ' + esc(w.powod) + '</div>' : ''}
    ${oczek && w.brakiPo && w.brakiPo.length ? '<div class="info zle" style="margin:6px 0 0">Po zatwierdzeniu zabraknie: ' + esc(w.brakiPo.join('; ')) + '</div>' : ''}
    ${oczek && w.typ === 'n8' ? `<div class="rzad" style="margin-top:8px">
        <span class="cichy">Zgłasza: <b>${esc(nazwaKodu(w.rodzaj))}</b></span>
        <select data-kod="${esc(w.id)}" class="ukryj"><option value="${esc(w.rodzaj)}" selected></option></select>
        <button class="btn zielony maly" data-zatw="${esc(w.id)}">Zatwierdź</button>
        <button class="btn czerwony maly" data-odrz="${esc(w.id)}">Odrzuć</button>
      </div>` : ''}
    ${oczek && w.typ !== 'n8' ? `<div class="rzad" style="margin-top:8px">
        <select data-kod="${esc(w.id)}" style="padding:8px;border:1px solid #c8ccd6;border-radius:8px;min-height:36px">${KODY_ZATW.map(k => `<option value="${k}" ${k === domyslny ? 'selected' : ''}>${esc(nazwaKodu(k))}</option>`).join('')}</select>
        <button class="btn zielony maly" data-zatw="${esc(w.id)}">Zatwierdź</button>
        <button class="btn czerwony maly" data-odrz="${esc(w.id)}">Odrzuć</button>
      </div>` : ''}
    </div>
    ${w.status === 'zatwierdzony' ? `<button class="btn drugi maly" data-cofnij="${esc(w.id)}">Cofnij</button>` : ''}
  </div>`;
  return h;
}

/* ---------- OSOBY (admin) ---------- */
async function widokOsoby() {
  if (stan.osobyZakladka === 'urlopy') return widokUrlopy();
  $('#tresc').innerHTML = `
    <div class="zakladki"><button class="aktywny">Lista</button><button id="o-urlopy">Pule urlopów</button></div>
    <div class="karta">
      <div class="rzad" style="margin-bottom:4px"><h2 class="rozciagnij" style="margin:0">Osoby na zmianie</h2><button class="btn maly" id="o-dodaj">+ Dodaj osobę</button></div>
      <div id="o-lista" class="cichy">Wczytuję…</div>
    </div>`;
  $('#o-dodaj').onclick = () => oknoOsoby(null);
  $('#o-urlopy').onclick = () => { stan.osobyZakladka = 'urlopy'; widokOsoby(); };
  const r = await wywolaj('osoby', {});
  if (stan.widok !== 'osoby') return;
  const el = $('#o-lista');
  if (!r.ok) { el.innerHTML = `<div class="info zle">${esc(r.error)}</div>`; return; }
  stan.osoby = r.osoby;
  el.classList.remove('cichy');
  const akt = r.osoby.filter(o => o.aktywna), wyl = r.osoby.filter(o => !o.aktywna);
  const wiersz = o => `
    <div class="wiersz">
      <div class="tresc">
        <div class="tytul">${esc(o.nazwisko)} ${esc(o.imie)} ${o.rola === 'admin' ? '<span class="chip zatwierdzony">admin</span>' : ''}</div>
        <div class="cichy">${esc(NAZWY_FUNKCJI[o.funkcja] || o.funkcja)}
          ${!o.maPin ? ' · <span class="chip odrzucony">brak PIN-u</span>' : ''}
          ${o.zablokowany ? ' · <span class="chip odrzucony">zablokowany</span>' : ''}</div>
      </div>
      <button class="btn drugi maly" data-pin="${esc(o.id)}">PIN</button>
      <button class="btn drugi maly" data-edytuj="${esc(o.id)}">Edytuj</button>
    </div>`;
  el.innerHTML = `<p class="cichy" style="margin:0 0 4px">${akt.length} aktywnych · ${akt.filter(o => !o.maPin).length} bez PIN-u</p>` +
    akt.map(wiersz).join('') + (wyl.length ? '<h2 style="margin-top:16px">Wyłączone</h2>' + wyl.map(wiersz).join('') : '');
  $$('[data-edytuj]', el).forEach(b => { b.onclick = () => oknoOsoby(r.osoby.find(o => o.id === b.dataset.edytuj)); });
  $$('[data-pin]', el).forEach(b => { b.onclick = () => nadajPin(r.osoby.find(o => o.id === b.dataset.pin)); });
}

function oknoOsoby(o) {
  const nowa = !o;
  o = o || { nazwisko: '', imie: '', funkcja: 'Ratownik', rola: 'strazak', aktywna: true };
  const el = okno(`
    <h3>${nowa ? 'Nowa osoba' : 'Edycja: ' + esc(o.nazwisko)}</h3>
    <p class="pod">${nowa ? 'Po zapisaniu nadaj PIN przyciskiem „PIN”.' : 'Wyłączona osoba znika z grafiku, ale jej historia zostaje.'}</p>
    <label class="pole">Nazwisko<input id="e-nazwisko" value="${esc(o.nazwisko)}" maxlength="60"></label>
    <label class="pole">Imię<input id="e-imie" value="${esc(o.imie)}" maxlength="60"></label>
    <label class="pole">Funkcja na służbie<select id="e-funkcja">${Object.keys(NAZWY_FUNKCJI).map(f => `<option value="${esc(f)}" ${f === o.funkcja ? 'selected' : ''}>${NAZWY_FUNKCJI[f]}</option>`).join('')}</select></label>
    <label class="pole">Uprawnienia<select id="e-rola"><option value="strazak">Strażak</option><option value="admin" ${o.rola === 'admin' ? 'selected' : ''}>Administrator</option></select></label>
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" id="e-aktywna" ${o.aktywna ? 'checked' : ''} style="width:20px;height:20px"> Aktywna na zmianie</label>
    <div class="blad" id="e-blad"></div>
    <div class="rzad"><button class="btn drugi" id="e-anuluj">Anuluj</button><button class="btn rozciagnij" id="e-zapisz">Zapisz</button></div>`);
  $('#e-anuluj', el).onclick = zamknijOkno;
  $('#e-zapisz', el).onclick = async () => {
    const r = await wywolaj('zapiszOsobe', {
      id: o.id, nazwisko: $('#e-nazwisko', el).value, imie: $('#e-imie', el).value, funkcja: $('#e-funkcja', el).value,
      rola: $('#e-rola', el).value, aktywna: $('#e-aktywna', el).checked
    });
    if (!r.ok) { $('#e-blad', el).textContent = r.error; return; }
    zamknijOkno();
    toast('Zapisano.');
    stan.dane = null;
    widokOsoby();
  };
}

async function widokUrlopy() {
  const rokTeraz = new Date().getFullYear();
  stan.rokUrlopow = stan.rokUrlopow || rokTeraz;
  $('#tresc').innerHTML = `
    <div class="zakladki"><button id="o-lista">Lista</button><button class="aktywny">Pule urlopów</button></div>
    <div class="karta">
      <div class="rzad" style="margin-bottom:8px">
        <h2 class="rozciagnij" style="margin:0">Pule urlopów (dni)</h2>
        <select id="u-rok" style="padding:8px;border:1px solid #c8ccd6;border-radius:8px;min-height:36px">
          ${[rokTeraz - 1, rokTeraz, rokTeraz + 1].map(r => `<option ${r === stan.rokUrlopow ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
      </div>
      <p class="cichy" style="margin-top:0">Przepisz pule z SECS. Pod polem: wykorzystane (zatwierdzone wpisy) i ile zostało. Puste pole = bez kontroli puli.</p>
      <div id="u-tabela" class="cichy">Wczytuję…</div>
    </div>`;
  $('#o-lista').onclick = () => { stan.osobyZakladka = 'lista'; widokOsoby(); };
  $('#u-rok').onchange = e => { stan.rokUrlopow = Number(e.target.value); widokUrlopy(); };
  const r = await wywolaj('urlopy', { rok: stan.rokUrlopow });
  if (stan.widok !== 'osoby') return;
  const el = $('#u-tabela');
  if (!r.ok) { el.innerHTML = `<div class="info zle">${esc(r.error)}</div>`; return; }
  el.classList.remove('cichy');
  el.innerHTML = `<div class="tabela-wrap" style="max-height:none"><table class="pule"><thead><tr><th class="osoba">Osoba</th>${PULE_UI.map(p => `<th>${p[0]}<span class="tyg">${p[1].toLowerCase()}</span></th>`).join('')}</tr></thead><tbody>
    ${r.osoby.map(o => `<tr><td class="osoba">${esc(o.nazwa)}</td>${PULE_UI.map(p => {
      const s = o.salda[p[0]];
      return `<td><input data-o="${esc(o.id)}" data-p="${p[0]}" inputmode="decimal" value="${s.pula === null ? '' : s.pula}" maxlength="5">
        <span class="stan">${s.uzyte || s.oczekuje || s.pula !== null ? `wyk. ${s.uzyte}${s.zostalo !== null ? ' · <b class="' + (s.zostalo < 0 ? 'minus' : '') + '">zost. ' + s.zostalo + '</b>' : ''}${s.oczekuje ? ' · czeka ' + s.oczekuje : ''}` : ''}</span></td>`;
    }).join('')}</tr>`).join('')}
    </tbody></table></div>
    <div class="blad" id="u-blad"></div>
    <button class="btn" id="u-zapisz">Zapisz pule na ${r.rok}</button>`;
  $('#u-zapisz').onclick = async () => {
    const pule = {};
    $$('input[data-o]', el).forEach(i => { (pule[i.dataset.o] = pule[i.dataset.o] || {})[i.dataset.p] = i.value; });
    const x = await wywolaj('zapiszUrlopy', { rok: r.rok, pule });
    if (!x.ok) { $('#u-blad').textContent = x.error; return; }
    toast(x.zmian ? 'Zapisano zmian: ' + x.zmian + '.' : 'Bez zmian.');
    widokUrlopy();
  };
}

async function nadajPin(o) {
  if (!confirm(`Nadać nowy PIN dla: ${o.nazwisko} ${o.imie}?${o.maPin ? ' Obecny PIN przestanie działać.' : ''}`)) return;
  const r = await wywolaj('nowyPin', { id: o.id });
  if (!r.ok) { toast(r.error); return; }
  const el = okno(`
    <h3>PIN dla: ${esc(o.nazwisko)} ${esc(o.imie)}</h3>
    <div class="pin-duzy">${esc(r.pin)}</div>
    <p class="pod" style="text-align:center">Przekaż go osobiście. PIN widać tylko teraz – w arkuszu jest zapisany w postaci zaszyfrowanej. Osoba może go zmienić w zakładce „Moje”.</p>
    <button class="btn" style="width:100%">Gotowe</button>`);
  $('button', el).onclick = () => { zamknijOkno(); widokOsoby(); };
}

/* ---------- USTAWIENIA (admin) ---------- */
async function widokUstawienia() {
  $('#tresc').innerHTML = '<div class="karta cichy">Wczytuję…</div>';
  const r = await wywolaj('ustawienia', {});
  if (stan.widok !== 'ustawienia') return;
  if (!r.ok) { $('#tresc').innerHTML = `<div class="info zle">${esc(r.error)}</div>`; return; }
  const u = r.ustawienia;
  const pole = (k, et, typ, uw) => `<label class="pole">${et}<input id="s-${k}" type="${typ}" value="${esc(u[k])}" ${typ === 'number' ? 'min="0" max="31" inputmode="numeric"' : ''}>${uw ? '<span style="font-size:12px">' + uw + '</span>' : ''}</label>`;
  $('#tresc').innerHTML = `
    <div class="karta" id="imp">
      <h2>Harmonogram z SECS</h2>
      <p class="cichy" style="margin-top:0">Wczytaj PDF harmonogramu półrocznego pobrany z SECS. Plik jest czytany na tym urządzeniu – do arkusza trafiają tylko godziny. Białe kratki zostaną wpisane jako W (CW), samo „8” jako niepełna służba do ustalenia. Twoje ręczne wpisy i zatwierdzone wnioski zostaną bez zmian.</p>
      <label class="btn" style="display:inline-flex;align-items:center;cursor:pointer">Wybierz plik PDF<input type="file" id="imp-plik" accept="application/pdf,.pdf" class="ukryj"></label>
      <div id="imp-wynik"></div>
    </div>
    <div class="karta">
      <h2>Ustawienia zmiany</h2>
      ${pole('kotwica', 'Dowolny dzień służby I zmiany', 'date', 'Od tej daty liczy się cykl 24/48 (co trzeci dzień).')}
      ${pole('termin_dzien', 'Wnioski na miesiąc przyjmowane do dnia (miesiąca poprzedniego)', 'number', 'Po tym dniu wnioski są oznaczane jako spóźnione.')}
      <h2 style="margin-top:16px">Minimalna obsada służby</h2>
      <div class="rzad">
        <div class="rozciagnij">${pole('min_razem', 'Razem', 'number')}</div>
        <div class="rozciagnij">${pole('min_dowodcy', 'Dowódcy', 'number')}</div>
        <div class="rozciagnij">${pole('min_kierowcy', 'Kierowcy', 'number')}</div>
      </div>
      <div class="rzad">
        <div class="rozciagnij">${pole('min_centrala', 'Centrala', 'number')}</div>
        <div class="rozciagnij">${pole('min_ratownicy', 'Ratownicy', 'number')}</div>
        <div class="rozciagnij"></div>
      </div>
      <p class="cichy">Kierowcy i dowódcy ponad minimum liczą się jako ratownicy. Gdy ktoś ma funkcję DZ lub ZDZ, na każdej służbie musi być jeden z nich.</p>
      <h2 style="margin-top:16px">Wnioski i urlopy</h2>
      <div class="rzad">
        <div class="rozciagnij">${pole('limit_p3', 'Limit „3” na miesiąc', 'number')}</div>
        <div class="rozciagnij">${pole('limit_p2', 'Limit „2” na miesiąc', 'number')}</div>
        <div class="rozciagnij">${pole('dni_za_sluzbe', 'Dni urlopu za służbę', 'number')}</div>
      </div>
      <p class="cichy">Limit 0 = bez limitu. Limit liczy wnioski oczekujące i zatwierdzone jednej osoby w jednym miesiącu.</p>
      <div class="blad" id="s-blad"></div>
      <button class="btn" id="s-zapisz">Zapisz ustawienia</button>
    </div>
    <div class="karta">
      <div class="rzad"><h2 class="rozciagnij" style="margin:0">Dziennik zmian</h2><button class="btn drugi maly" id="s-dziennik">Pokaż</button></div>
      <div id="s-log"></div>
    </div>`;
  $('#imp-plik').onchange = e => { if (e.target.files[0]) importujSecs(e.target.files[0], u.kotwica); e.target.value = ''; };
  $('#s-zapisz').onclick = async () => {
    const nowe = {};
    Object.keys(u).forEach(k => { if ($('#s-' + k)) nowe[k] = $('#s-' + k).value; });
    const x = await wywolaj('zapiszUstawienia', { ustawienia: nowe });
    if (!x.ok) { $('#s-blad').textContent = x.error; return; }
    $('#s-blad').textContent = '';
    stan.dane = null;
    toast('Ustawienia zapisane.');
  };
  $('#s-dziennik').onclick = async () => {
    const x = await wywolaj('dziennik', {});
    if (!x.ok) { toast(x.error); return; }
    $('#s-log').innerHTML = x.wpisy.length ? x.wpisy.map(w => `
      <div class="wiersz"><div class="tresc">
        <div><b>${esc(w.akcja)}</b> · ${esc(w.obiekt)}</div>
        <div class="cichy">${esc(w.czas)} · ${esc(w.kto)}${w.przed || w.po ? ' · ' + esc(w.przed) + ' → ' + esc(w.po) : ''}</div>
      </div></div>`).join('') : '<p class="cichy">Pusto.</p>';
  };
}

/* ---------- IMPORT Z SECS (admin) ---------- */
function normTxt(s) {
  return String(s || '').trim().toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
}

function dopasujOsobe(nazwaPdf, osoby) {
  const n = normTxt(nazwaPdf);
  let t = osoby.filter(o => normTxt(o.nazwisko + ' ' + o.imie) === n || normTxt(o.imie + ' ' + o.nazwisko) === n);
  if (t.length === 1) return t[0];
  t = osoby.filter(o => normTxt(o.nazwisko) === n.split(' ')[0]);
  return t.length === 1 ? t[0] : null;
}

async function importujSecs(plik, kotwica) {
  const el = $('#imp-wynik');
  el.innerHTML = '<p class="cichy">Czytam PDF…</p>';
  if (typeof SECS === 'undefined') { el.innerHTML = '<div class="info zle">Brak pliku secs.js na stronie – wgraj go na GitHub.</div>'; return; }
  let pdf;
  try { pdf = await SECS.czytaj(plik); } catch (e) { el.innerHTML = `<div class="info zle">${esc(e.message)}</div>`; return; }
  const ro = await wywolaj('osoby', {});
  if (!ro.ok) { el.innerHTML = `<div class="info zle">${esc(ro.error)}</div>`; return; }
  const aktywne = ro.osoby.filter(o => o.aktywna);
  const dniSl = sluzbyWZakresie(pdf.od, pdf.do, kotwica);
  const uzyte = {};
  const wiersze = pdf.osoby.map(x => {
    const o = dopasujOsobe(x.nazwa, aktywne);
    let s = 0, cw = 0, n8 = 0;
    dniSl.forEach(d => {
      const nast = dodajDni(d, 1);
      const p16 = (x.dni[d] || 0) > 0, k8 = nast > pdf.do ? p16 : (x.dni[nast] || 0) > 0;
      if (p16) s++; else if (k8) n8++; else cw++;
    });
    if (o) uzyte[o.id] = true;
    return { x, o, s, cw, n8 };
  });
  const brak = aktywne.filter(o => !uzyte[o.id]);
  const ok = wiersze.filter(w => w.o);
  let h = `<div class="info" style="margin-top:12px"><b>${esc(pdf.miesiace[0])} – ${esc(pdf.miesiace[pdf.miesiace.length - 1])}</b> · ${pdf.osoby.length} osób w pliku · ${dniSl.length} dni służby zmiany</div>`;
  if (pdf.ostrzezenia.length) h += `<div class="info uwaga">${pdf.ostrzezenia.map(esc).join('<br>')}</div>`;
  h += `<div class="tabela-wrap" style="max-height:none;margin-bottom:10px"><table class="pule"><thead><tr><th class="osoba">W pliku SECS</th><th>Osoba w aplikacji</th><th>Godziny</th><th>Służby</th><th>W</th><th>8?</th></tr></thead><tbody>
    ${wiersze.map(w => `<tr><td class="osoba">${esc(w.x.nazwa)}</td><td style="text-align:left;padding:0 8px">${w.o ? esc(w.o.nazwisko + ' ' + w.o.imie) : '<span class="chip odrzucony">brak na liście – pominięta</span>'}</td><td>${w.x.suma}</td><td>${w.s}</td><td>${w.cw}</td><td>${w.n8 || ''}</td></tr>`).join('')}
    </tbody></table></div>`;
  if (brak.length) h += `<div class="info uwaga">Nie ma w pliku: ${brak.map(o => esc((o.nazwisko + ' ' + o.imie).trim())).join(', ')}. Ich grafik zostaje bez zmian – uzupełnij go ręcznie.</div>`;
  if (wiersze.some(w => !w.o)) h += `<p class="cichy">Osobę „brak na liście” dodaj w zakładce Osoby (nazwisko i imię jak w SECS) i wczytaj plik jeszcze raz.</p>`;
  h += ok.length ? `<button class="btn zielony" id="imp-zapisz" style="width:100%">Zapisz harmonogram dla ${ok.length} osób</button>` : '';
  el.innerHTML = h;
  if (!ok.length) return;
  $('#imp-zapisz').onclick = async () => {
    if (!confirm(`Zapisać harmonogram ${pdf.od} – ${pdf.do} dla ${ok.length} osób?`)) return;
    const b = $('#imp-zapisz');
    b.disabled = true;
    b.textContent = 'Zapisuję…';
    const r = await wywolaj('importHarmonogram', { od: pdf.od, do: pdf.do, osoby: ok.map(w => ({ osobaId: w.o.id, dni: w.x.dni })) });
    if (!r.ok) { b.disabled = false; b.textContent = 'Spróbuj ponownie'; toast(r.error); return; }
    const w = r.wynik;
    stan.dane = null;
    el.innerHTML = `<div class="info" style="margin-top:12px"><b>Zapisano harmonogram.</b> Służby: ${w.sluzby}, wolne (W): ${w.cw}, niepełne do ustalenia: ${w.n8}.${w.zatwierdzone ? ' Wnioski zatwierdzone automatycznie: ' + w.zatwierdzone + '.' : ''}${w.zachowane ? ' Ręcznych wpisów pozostawionych bez zmian: ' + w.zachowane + '.' : ''}${w.poza ? ' Uwaga: ' + w.poza + ' kratek „16” poza cyklem zmiany – sprawdź datę w Ustawieniach.' : ''}</div>`;
  };
}

start();
