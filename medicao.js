/* Medição de visitas (Google Analytics 4) com aviso de cookies.
   Nada do Google é carregado antes de a pessoa clicar em "Aceitar".
   A escolha fica no navegador dela (vrt-medicao: sim | nao). Para mudar: botão [data-medicao] na política de privacidade. */
(function () {
  'use strict';
  var ID = 'G-3G3VDE2ZND';
  var CHAVE = 'vrt-medicao';
  if (/^\/(panico|manutencao|previa)(\/|$)/.test(location.pathname)) return;

  var ligado = false;
  function ler() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
  function gravar(v) { try { localStorage.setItem(CHAVE, v); } catch (e) {} }

  /* só o caminho e as etiquetas de campanha: qualquer outro parâmetro do endereço (código de indicação, por exemplo) não vai ao Google */
  function endereco() {
    var fora = [];
    new URLSearchParams(location.search).forEach(function (v, k) {
      if (/^utm_(source|medium|campaign|content|term)$/.test(k)) fora.push(k + '=' + encodeURIComponent(v));
    });
    return location.origin + location.pathname + (fora.length ? '?' + fora.join('&') : '');
  }
  function origem() {
    try { return document.referrer ? new URL(document.referrer).origin + new URL(document.referrer).pathname : ''; } catch (e) { return ''; }
  }

  function ligar() {
    window['ga-disable-' + ID] = false;
    if (ligado) return;
    ligado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', ID, {
      page_location: endereco(), page_referrer: origem(),
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: 60 * 60 * 24 * 180
    });
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }
  function desligar() {
    window['ga-disable-' + ID] = true;
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(n)) return;
      ['', '; domain=' + location.hostname, '; domain=.' + location.hostname.replace(/^www\./, '')].forEach(function (d) {
        document.cookie = n + '=; Max-Age=0; path=/' + d;
      });
    });
  }

  var CSS = '.vrt-ck{position:fixed;left:16px;bottom:16px;z-index:95;box-sizing:border-box;width:min(400px,calc(100vw - 32px));padding:18px;border-radius:20px;' +
    'background:#101414;color:#F2F5F3;border:1px solid rgba(255,255,255,.18);box-shadow:0 18px 44px -16px rgba(0,0,0,.7);font:400 15px/1.5 "Inter",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-align:left}' +
    '.vrt-ck p{margin:0 0 14px;color:#F2F5F3;font-size:15px;line-height:1.5}.vrt-ck a{color:#B8FF3C;text-decoration:underline;text-underline-offset:3px}' +
    '.vrt-ck div{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '.vrt-ck button{min-height:44px;margin:0;padding:10px 14px;border-radius:14px;border:1px solid #F2F5F3;background:transparent;color:#F2F5F3;font:600 15px/1.2 "Inter",system-ui,sans-serif;cursor:pointer}' +
    '.vrt-ck button:hover{background:#F2F5F3;color:#07090A}.vrt-ck :focus-visible{outline:3px solid #B8FF3C;outline-offset:3px}' +
    '.vrt-ck-on .vchat-dica{display:none!important}@media(max-width:599px){.vrt-ck{bottom:92px}}@media print{.vrt-ck{display:none}}';

  var caixa = null;
  function fechar() { if (caixa) { caixa.remove(); caixa = null; document.documentElement.classList.remove('vrt-ck-on'); } }
  function abrir(focar) {
    if (caixa) return;
    if (!document.getElementById('vrt-ck-css')) {
      var st = document.createElement('style'); st.id = 'vrt-ck-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    caixa = document.createElement('section');
    caixa.className = 'vrt-ck'; caixa.setAttribute('aria-label', 'Aviso de cookies');
    caixa.innerHTML = '<p>Podemos usar cookies do\u00a0Google Analytics para contar as\u00a0visitas e\u00a0melhorar o\u00a0site? ' +
      '<a href="/politica-de-privacidade.html#cookies">Saiba\u00a0mais</a></p>' +
      '<div><button type="button" data-v="nao">Recusar</button><button type="button" data-v="sim">Aceitar</button></div>';
    caixa.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-v');
      if (!v) return;
      gravar(v); fechar();
      if (v === 'sim') ligar(); else desligar();
    });
    document.body.appendChild(caixa);
    document.documentElement.classList.add('vrt-ck-on');
    if (focar) caixa.querySelector('button').focus();
  }

  function comecar() {
    var v = ler();
    if (v === 'sim') ligar(); else if (v !== 'nao') abrir(false);
    Array.prototype.forEach.call(document.querySelectorAll('[data-medicao]'), function (b) {
      b.addEventListener('click', function () { fechar(); abrir(true); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', comecar); else comecar();
})();
