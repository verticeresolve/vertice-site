// Vai no <head> de todas as páginas do site, menos /panico/ e /manutencao/. No nível 3 leva ao aviso.
// Sem resposta em 4 s, o site segue normal. Pergunta no máximo uma vez por minuto por visita.
(function () {
  if (/^\/(panico|manutencao)(\/|$)/.test(location.pathname)) return;
  var ir = function () { location.replace('/manutencao/'); };
  try {
    var g = JSON.parse(sessionStorage.getItem('vrt-estado') || 'null');
    if (g && Date.now() - g.t < 60000) { if (g.m) ir(); return; }
  } catch (e) {}
  var c = new AbortController(); setTimeout(function () { c.abort(); }, 4000);
  fetch('https://diurnaltapir-n8n.cloudfy.live/webhook/vrt-panico-estado', { signal: c.signal, credentials: 'omit' })
    .then(function (r) { return r.json(); })
    .then(function (r) {
      var m = r.manutencao === true;
      try { sessionStorage.setItem('vrt-estado', JSON.stringify({ t: Date.now(), m: m })); } catch (e) {}
      if (m) ir();
    }).catch(function () {});
})();
