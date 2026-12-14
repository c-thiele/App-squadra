// Collegamento al database, comune a tutte le pagine dell'app.
// Facoltativo: scrivi qui i due valori di Supabase per non doverli inserire su ogni dispositivo.
const CFG = { u:'https://ezdclulpjijylpzwjwuk.supabase.co', k:'sb_publishable_dXB0pPDmk12Guzyz8oFGNA_OcbBSNbT' };
// Riduce qualsiasi link del progetto (anche quello della dashboard) alla forma https://xxxx.supabase.co
const pulisciUrl = u => {
  u = String(u || '').trim();
  const m = u.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i) || u.match(/([a-z0-9]+)\.supabase\.co/i);
  if (m) return 'https://' + m[1].toLowerCase() + '.supabase.co';
  return u.replace(/\/+$/, '').replace(/\/(rest|auth)\/v1.*$/, '');
};
// Valori scritti qui sopra, completati con quelli salvati sul dispositivo (la chiave, se qui manca).
const cfg = () => {
  let s = null; try { s = JSON.parse(localStorage.getItem('cfg') || 'null'); } catch(e){}
  const u = pulisciUrl(CFG.u || s?.u), k = (CFG.k || s?.k || '').trim();
  return u && k ? { u, k } : null;
};

/*
  Cloud: tiene allineati con il database alcuni dati delle pagine Convocazioni,
  Rapporto di gara e Calci piazzati, che quelle pagine salvano nella memoria del dispositivo.
  - All'avvio prende dal database i dati più recenti (o vi carica quelli del dispositivo, se più recenti o se il database è vuoto).
  - A ogni modifica salva sul dispositivo e, poco dopo, nel database.
  Se il database non è raggiungibile o non c'è l'accesso, la pagina continua a funzionare sul dispositivo.
*/
const Cloud = (() => {
  const META = 'sync_meta';
  let sb = null, on = false, ro = false, keys = [], why = '';
  const timers = {}, pending = new Set();
  const meta = () => { try { return JSON.parse(localStorage.getItem(META)) || {}; } catch(e){ return {}; } };
  const setMeta = (k, t) => { const m = meta(); m[k] = t; try { localStorage.setItem(META, JSON.stringify(m)); } catch(e){} };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('timeout')), ms))]);

  function banner(msg){
    let b = document.getElementById('cloudMsg');
    if (!b){
      b = document.createElement('div'); b.id = 'cloudMsg';
      b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:99;background:#7c2d12;color:#fff;font:600 13px/1.35 system-ui,sans-serif;padding:10px 12px;border-radius:10px;box-shadow:0 4px 14px #0005;display:flex;gap:10px;align-items:center';
      b.className = 'no-print';
      document.body.appendChild(b);
    }
    b.innerHTML = '<span style="flex:1"></span><button type="button" style="all:unset;cursor:pointer;font-size:18px;padding:0 4px">×</button>';
    b.firstChild.textContent = msg;
    b.lastChild.onclick = () => b.remove();
  }

  async function push(k){
    if (!on || ro) return;
    const v = localStorage.getItem(k), t = meta()[k] || Date.now();
    const { error } = await sb.from('documenti').upsert({ chiave:k, valore:v, aggiornato:t });
    if (error){ pending.add(k); banner('Salvataggio online non riuscito: i dati restano su questo dispositivo. (' + error.message + ')'); }
    else pending.delete(k);
  }

  return {
    get online(){ return on; },
    get readOnly(){ return ro; },
    get client(){ return sb; },
    get reason(){ return why; },

    // Da chiamare prima di avviare la pagina, con le chiavi di memoria da tenere allineate.
    async start(list){
      keys = list;
      try {
        const c = cfg();
        if (!c || !window.supabase){ why = 'nodb'; throw new Error('nessun database'); }
        sb = supabase.createClient(c.u, c.k);
        const { data:{ session } } = await withTimeout(sb.auth.getSession(), 6000);
        if (!session){ why = 'login'; throw new Error('accesso'); }
        const rr = await withTimeout(sb.rpc('sono_solo_lettura'), 6000); ro = rr.data === true;
        const { data, error } = await withTimeout(sb.from('documenti').select('chiave,valore,aggiornato').in('chiave', keys), 8000);
        if (error){ why = 'tabella'; throw error; }
        on = true;
        const m = meta();
        for (const k of keys){
          const row = (data || []).find(r => r.chiave === k), lt = m[k] || 0;
          const local = localStorage.getItem(k);
          if (row && (+row.aggiornato > lt || local == null)){
            try {
              if (row.valore == null) localStorage.removeItem(k); else localStorage.setItem(k, row.valore);
              setMeta(k, +row.aggiornato);
            } catch(e){ banner('Memoria del dispositivo piena: alcuni dati online non sono stati caricati.'); }
          } else if (local != null && (!row || lt > +row.aggiornato)){
            if (!lt) setMeta(k, Date.now());
            await push(k); // dati del dispositivo più recenti, o primo caricamento online
          }
        }
      } catch(e){
        on = false;
        if (why === 'login') banner('Non hai fatto l\'accesso: i dati restano su questo dispositivo. Entra dalla Home per salvarli online.');
        else if (why === 'tabella') banner('Il salvataggio online di questa pagina non è ancora attivo (manca la tabella "documenti"): i dati restano su questo dispositivo.');
        else if (why !== 'nodb') banner('Database non raggiungibile: lavori sui dati di questo dispositivo.');
      }
    },

    // Da chiamare dopo ogni modifica salvata in memoria.
    changed(k){
      setMeta(k, Date.now());
      if (!on || ro) return;
      clearTimeout(timers[k]);
      timers[k] = setTimeout(() => push(k), 900);
    },

    // Tutti i giocatori dal database (tabella giocatori). [] se non disponibile.
    // Ognuno ha "stato": '' se è in rosa, 'ospite' se è fuori rosa (aggiunto per qualche partita),
    // 'archiviato' se non fa più parte della rosa. Lo stato sta nella tabella documenti, chiave "rosa_stato".
    async giocatori(){
      if (!on) return [];
      const [{ data }, st] = await Promise.all([sb.from('giocatori').select('id,nome,ruolo').range(0, 9999), this.stati()]);
      return (data || []).map(g => ({ ...g, stato: st[g.id] || '' })).sort((a, b) => a.nome.localeCompare(b.nome));
    },
    async stati(){
      if (!on) return {};
      const { data } = await sb.from('documenti').select('valore').eq('chiave', 'rosa_stato');
      try { return JSON.parse(data?.[0]?.valore || '{}') || {}; } catch(e){ return {}; }
    },
    async partite(){
      if (!on) return [];
      const { data } = await sb.from('partite').select('*').range(0, 9999);
      return (data || []).sort((a, b) => (a.data || '').localeCompare(b.data || '') || (a.giornata || 0) - (b.giornata || 0));
    },
    // ospite = true: giocatore fuori rosa, aggiunto solo per qualche partita.
    async nuovoGiocatore(nome, ospite){
      if (!on || ro) return null;
      const g = { id: crypto.randomUUID().slice(0, 8), nome };
      const { error } = await sb.from('giocatori').insert(g);
      if (error){ banner('Giocatore non salvato nella rosa: ' + error.message); return null; }
      if (ospite && !await this.setStato(g.id, 'ospite')) banner('Giocatore salvato, ma non segnato come fuori rosa.');
      return { ...g, stato: ospite ? 'ospite' : '' };
    },
    // Cambia lo stato di un giocatore ('' = in rosa, 'ospite', 'archiviato'). true se salvato.
    async setStato(id, v){
      if (!on || ro) return false;
      const st = await this.stati(); if (v) st[id] = v; else delete st[id];
      const { error } = await sb.from('documenti').upsert({ chiave:'rosa_stato', valore:JSON.stringify(st), aggiornato:Date.now() });
      if (error){ banner('Modifica della rosa non salvata: ' + error.message); return false; }
      return true;
    },
    banner
  };
})();

// Confronto nomi: "Mario Rossi" e "ROSSI" sono lo stesso giocatore se il cognome è unico in rosa.
function normName(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function matchGiocatore(name, gs, used){
  const n = normName(name); if (!n) return null;
  const free = gs.filter(g => !used.has(g.id));
  let hit = free.filter(g => normName(g.nome) === n);
  if (hit.length === 1) return hit[0];
  const words = n.split(' ');
  hit = free.filter(g => { const w = normName(g.nome).split(' '); return words.every(x => w.includes(x)); });
  return hit.length === 1 ? hit[0] : null;
}
