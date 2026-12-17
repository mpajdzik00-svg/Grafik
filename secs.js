'use strict';
/*
 * Odczyt harmonogramu półrocznego z PDF wygenerowanego przez SECS.
 * Działa w przeglądarce (pdf.js) – plik nie jest nigdzie wysyłany, na serwer idą tylko odczytane godziny.
 * Układ PDF: strona = miesiąc („Miesiąc: Lipiec 2026”), wiersz numerów dni, kolumna nazwisk,
 * w czarnych kratkach liczba godzin: 16 w dniu rozpoczęcia służby, 8 w dniu zakończenia.
 */
const SECS = (function () {
  const PDFJS = window.PDFJS_BASE || 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
  let ladowanie = null;

  function zaladuj() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!ladowanie) {
      ladowanie = new Promise((ok, zle) => {
        const s = document.createElement('script');
        s.src = PDFJS + 'pdf.min.js';
        s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
        s.onerror = () => { ladowanie = null; zle(new Error('Nie udało się wczytać czytnika PDF. Sprawdź internet.')); };
        document.head.appendChild(s);
      });
    }
    return ladowanie;
  }

  const p2 = n => (n < 10 ? '0' : '') + n;
  const mediana = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  const cyfry = t => /^\d{1,2}$/.test(t);

  // Grupuje elementy w wiersze o podobnej wysokości (y).
  function wiersze(el, tol) {
    const out = [];
    el.slice().sort((a, b) => a.y - b.y).forEach(e => {
      const w = out.find(r => Math.abs(r.y - e.y) <= tol);
      if (w) { w.el.push(e); w.y = (w.y * (w.el.length - 1) + e.y) / w.el.length; } else out.push({ y: e.y, el: [e] });
    });
    return out;
  }

  function czytajStrone(el, nr, wynik) {
    const tekst = el.map(e => e.t).join(' ');
    const m = new RegExp('(' + MIES.join('|') + ')\\s*(\\d{4})', 'i').exec(tekst);
    if (!m) { wynik.ostrzezenia.push(`Strona ${nr}: nie znalazłem nazwy miesiąca – pominięta.`); return; }
    const mies = MIES.indexOf(m[1].toLowerCase()) + 1, rok = Number(m[2]);

    // Wiersz nagłówka: liczby 1, 2, 3 … ułożone od lewej do prawej.
    let naglowek = null;
    wiersze(el.filter(e => cyfry(e.t)), 2).forEach(w => {
      const s = w.el.slice().sort((a, b) => a.x - b.x);
      let n = 0;
      while (n < s.length && Number(s[n].t) === n + 1) n++;
      if (n >= 28 && (!naglowek || n > naglowek.n)) naglowek = { n, y: w.y, kol: s.slice(0, n) };
    });
    if (!naglowek) { wynik.ostrzezenia.push(`Strona ${nr} (${m[1]} ${rok}): nie znalazłem wiersza z numerami dni – pominięta.`); return; }
    const kol = naglowek.kol.map(e => ({ d: Number(e.t), x: e.x + e.w / 2 }));
    const szer = mediana(kol.slice(1).map((k, i) => k.x - kol[i].x));
    const x0 = kol[0].x - szer * 0.6;
    const dzien = x => {
      let best = null;
      kol.forEach(k => { if (!best || Math.abs(k.x - x) < Math.abs(best.x - x)) best = k; });
      return best && Math.abs(best.x - x) < szer * 0.6 ? best.d : null;
    };

    // Wiersze nazwisk: tekst na lewo od pierwszej kolumny, poniżej nagłówka.
    const pod = el.filter(e => e.y > naglowek.y + 2);
    const nazwy = wiersze(pod.filter(e => e.x + e.w / 2 < x0 && !/^\d+\.?$/.test(e.t)), 3)
      .map(w => ({ y: w.y, nazwa: w.el.sort((a, b) => a.x - b.x).map(e => e.t).join(' ').replace(/\s+/g, ' ').trim() }))
      .filter(w => w.nazwa.length > 2 && !/^(lp|nazwisko|sporządził|oznaczenia|razem|suma|podpis)/i.test(w.nazwa));
    if (!nazwy.length) { wynik.ostrzezenia.push(`Strona ${nr}: nie znalazłem nazwisk.`); return; }
    const odstep = mediana(nazwy.slice(1).map((w, i) => w.y - nazwy[i].y)) || 12;
    const wiersz = y => {
      let best = null;
      nazwy.forEach(w => { if (!best || Math.abs(w.y - y) < Math.abs(best.y - y)) best = w; });
      return best && Math.abs(best.y - y) < odstep * 0.6 ? best : null;
    };

    const ostatniDzien = new Date(Date.UTC(rok, mies, 0)).getUTCDate();
    const od = `${rok}-${p2(mies)}-01`, doo = `${rok}-${p2(mies)}-${p2(Math.min(naglowek.n, ostatniDzien))}`;
    if (!wynik.od || od < wynik.od) wynik.od = od;
    if (!wynik.do || doo > wynik.do) wynik.do = doo;
    wynik.miesiace.push(`${m[1]} ${rok}`);

    nazwy.forEach(w => { if (!wynik.osoby[w.nazwa]) wynik.osoby[w.nazwa] = {}; });
    pod.filter(e => e.x + e.w / 2 >= x0).forEach(e => {
      const d = dzien(e.x + e.w / 2), w = wiersz(e.y);
      if (!d || !w) return;
      const data = `${rok}-${p2(mies)}-${p2(d)}`;
      if (cyfry(e.t)) {
        const g = Number(e.t);
        if (g > 24) return;
        wynik.osoby[w.nazwa][data] = (wynik.osoby[w.nazwa][data] || 0) + g;
      } else {
        wynik.ostrzezenia.push(`${w.nazwa}, ${p2(d)}.${p2(mies)}: „${e.t}” – pominięte.`);
      }
    });
  }

  async function czytaj(plik) {
    const lib = await zaladuj();
    const pdf = await lib.getDocument({ data: await plik.arrayBuffer() }).promise;
    const wynik = { od: null, do: null, miesiace: [], osoby: {}, ostrzezenia: [] };
    for (let n = 1; n <= pdf.numPages; n++) {
      const strona = await pdf.getPage(n);
      const vp = strona.getViewport({ scale: 1 });
      const tc = await strona.getTextContent();
      const el = [];
      tc.items.forEach(i => {
        const t = (i.str || '').trim();
        if (!t) return;
        const p = vp.convertToViewportPoint(i.transform[4], i.transform[5]);
        el.push({ t, x: p[0], y: p[1], w: i.width || 0 });
      });
      czytajStrone(el, n, wynik);
    }
    if (!wynik.miesiace.length) throw new Error('To nie wygląda na harmonogram z SECS: nie znalazłem żadnego miesiąca z tabelą dni.');
    return {
      od: wynik.od, do: wynik.do, miesiace: wynik.miesiace, ostrzezenia: wynik.ostrzezenia,
      osoby: Object.keys(wynik.osoby).map(n => ({
        nazwa: n, dni: wynik.osoby[n], suma: Object.values(wynik.osoby[n]).reduce((a, b) => a + b, 0)
      }))
    };
  }

  return { czytaj };
})();
