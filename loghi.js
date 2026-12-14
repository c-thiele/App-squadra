/*
  Loghi delle squadre avversarie, comuni a tutte le pagine dell'app.
  Un logo per ogni avversaria: vale per tutte le partite con quella squadra (andata e ritorno)
  e finisce da solo in Convocazioni, Rapporto di gara e Calci piazzati.
  Stanno nella tabella documenti, chiave "loghi_avversari": { "NOME AVVERSARIA": immagine (data URL) }.
  Le pagine Convocazioni e Rapporto ne tengono una copia sul dispositivo (Cloud.start con LOGHI_KEY);
  la Home li legge e li scrive direttamente nel database.
*/
const LOGHI_KEY = 'loghi_avversari';
const Loghi = {
  // "Vicenza Calcio", "VICENZA  CALCIO" e "Vicenza calcio." sono la stessa squadra.
  nome(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); },
  tutti(){ try { return JSON.parse(localStorage.getItem(LOGHI_KEY)) || {}; } catch(e){ return {}; } },
  get(avv){ const n = this.nome(avv); return (n && this.tutti()[n]) || null; },
  // Salva sul dispositivo (e poi online) il logo di un'avversaria; d = null lo toglie. true se salvato.
  set(avv, d){
    const n = this.nome(avv); if (!n) return false;
    const m = this.tutti(); if (d) m[n] = d; else delete m[n];
    try { localStorage.setItem(LOGHI_KEY, JSON.stringify(m)); } catch(e){ return false; }
    if (typeof Cloud !== 'undefined') Cloud.changed(LOGHI_KEY);
    return true;
  },
  // Immagine scelta dall'utente, rimpicciolita (lato lungo 400 px) per non riempire la memoria.
  riduci(file, max = 400){
    return new Promise((ok, ko) => {
      const r = new FileReader();
      r.onerror = ko;
      r.onload = () => {
        const im = new Image(); im.onerror = ko;
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/png'));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
};
