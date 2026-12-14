// Pulsante "Installa sul PC": compare solo quando il browser (Chrome o Edge)
// permette di installare l'app e sparisce una volta installata.
(function(){
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  let richiesta = null, box = null;
  const tel = matchMedia('(pointer: coarse)').matches && innerWidth < 900;
  const css = document.createElement('style');
  css.textContent = '#installa-app{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;align-items:center;gap:8px;background:#14532d;color:#fff;border-radius:12px;padding:8px 8px 8px 14px;box-shadow:0 10px 26px -10px rgba(0,0,0,.45);font:600 14px system-ui,sans-serif}'
    + '#installa-app button{margin:0;border:0;border-radius:8px;padding:8px 12px;font:inherit;cursor:pointer}'
    + '#installa-app .si{background:#fff;color:#14532d}#installa-app .no{background:transparent;color:#fff;opacity:.8;padding:8px}'
    + '@media print{#installa-app{display:none}}';
  document.head.appendChild(css);
  function chiudi(){ if (box) { box.remove(); box = null; } }
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    richiesta = e;
    if (box || sessionStorage.getItem('installa-nascosto')) return;
    box = document.createElement('div');
    box.id = 'installa-app';
    box.innerHTML = '<span>' + (tel ? 'Usa l\'app dalla schermata Home' : 'Usa l\'app come programma') + '</span><button class="si" type="button">' + (tel ? 'Installa sul telefono' : 'Installa sul PC') + '</button><button class="no" type="button" aria-label="Non ora">✕</button>';
    box.querySelector('.si').onclick = async () => {
      chiudi();
      richiesta.prompt();
      await richiesta.userChoice;
      richiesta = null;
    };
    box.querySelector('.no').onclick = () => { sessionStorage.setItem('installa-nascosto', '1'); chiudi(); };
    document.body.appendChild(box);
  });
  addEventListener('appinstalled', chiudi);
})();
