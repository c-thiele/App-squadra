// Tema dell'app: Bianconero (predefinito) o Notturna. La scelta resta su questo dispositivo.
(function(){
  var K = 'tema', html = document.documentElement;
  var COL = { chiaro: '#0d0d0e', notte: '#0e141b' };
  var get = function(){ try { return localStorage.getItem(K) === 'notte' ? 'notte' : 'chiaro'; } catch(e){ return 'chiaro'; } };
  function apply(t){
    if (t === 'notte') html.setAttribute('data-tema', 'notte'); else html.removeAttribute('data-tema');
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = COL[t];
    var b = document.querySelectorAll('.tema-btn');
    for (var i = 0; i < b.length; i++) paint(b[i], t);
  }
  var SOLE = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>';
  var LUNA = '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/><path d="M16.5 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>';
  function paint(b, t){
    var n = t === 'notte';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (n ? SOLE : LUNA) + '</svg>';
    b.title = n ? 'Passa al tema Bianconero' : 'Passa al tema Notturna';
    b.setAttribute('aria-label', b.title);
  }
  function set(t){ try { localStorage.setItem(K, t); } catch(e){} apply(t); }
  function button(){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tema-btn';
    b.onclick = function(){ set(get() === 'notte' ? 'chiaro' : 'notte'); };
    paint(b, get()); return b;
  }
  // Mette il pulsante nel posto giusto della pagina (in Home la testata viene ridisegnata spesso).
  function place(){
    var pg = html.getAttribute('data-pg'), box;
    if (pg === 'home') box = document.querySelector('.hero');
    else if (pg === 'conv') box = document.querySelector('.topnav');
    else if (pg === 'rapp') box = document.querySelector('.appbar-row');
    if (box && !box.querySelector('.tema-btn')) box.appendChild(button());
  }
  apply(get());
  // In stampa sempre chiaro
  var prima = null;
  addEventListener('beforeprint', function(){ prima = get(); if (prima === 'notte') apply('chiaro'); });
  addEventListener('afterprint', function(){ if (prima) apply(prima); prima = null; });
  addEventListener('storage', function(e){ if (e.key === K) apply(get()); });
  document.addEventListener('DOMContentLoaded', function(){
    place();
    new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
  });
  window.Tema = { set: set, get: get };
})();
