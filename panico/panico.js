// Botão do pânico: a senha nunca sai do aparelho. Vai só o resumo PBKDF2, e o banco guarda o bcrypt dele.
(function () {
  'use strict';
  var API = 'https://diurnaltapir-n8n.cloudfy.live/webhook/vrt-panico';
  var $ = function (id) { return document.getElementById(id); };
  var token = (/^#t=([0-9a-f]{64})$/.exec(location.hash) || [])[1] || '';
  history.replaceState(null, '', location.pathname); // tira o link do histórico
  var tela = '', ocupado = false, relogio = null;
  var MOTIVOS = {
    link: 'Este link venceu ou já foi usado. Peça outro no WhatsApp.',
    travado: 'O botão está travado por 1 hora, por 3 erros. Se for urgente, use o roteiro à mão.',
    desligado: 'O botão do pânico está desligado. Nada mudou.',
    fora_do_ar: 'O banco não respondeu. Nada mudou.',
    email_falhou: 'O e-mail com o código não saiu. Confira o endereço e tente de novo.',
    email: 'Confira o e-mail.', envios: 'Muitos envios. Peça outro link no WhatsApp.',
    tarde: 'Já passou dos 60 segundos. Para desfazer, mande #panico voltar no WhatsApp.'
  };
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  function embaralhar(senha) {
    var e = new TextEncoder();
    return crypto.subtle.importKey('raw', e.encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('vertice-panico-v1'), iterations: 600000 }, k, 256);
    }).then(hex);
  }
  function chamar(dados) {
    dados.token = token;
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 25000);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, motivo: 'rede' }; })
      .then(function (r) { clearTimeout(t); return r; });
  }
  function campos(lista) {
    ['senha', 'nova', 'nova2', 'email', 'codigo'].forEach(function (c) { $('c-' + c).hidden = lista.indexOf(c) < 0; $(c).value = ''; });
    $('c-mostrar').hidden = lista.indexOf('senha') < 0 && lista.indexOf('nova') < 0;
    $('form').hidden = false; $('erro').textContent = '';
    $(lista[0]).focus();
  }
  function dizer(t, x) { $('titulo').textContent = t; $('texto').textContent = x; }
  function fim(t, x) { $('form').hidden = true; $('cancelar').hidden = true; clearInterval(relogio); dizer(t, x); }
  function frase(oque) { return oque ? oque.charAt(0).toUpperCase() + oque.slice(1) : ''; }
  function abrir(r) {
    tela = r.tela;
    if (tela === 'confirmar') { dizer(frase(r.oque), 'Digite a senha e o código que chegou no seu e-mail.'); campos(['senha', 'codigo']); $('enviar').textContent = 'Confirmar'; }
    if (tela === 'criar') { dizer('Crie a sua senha', 'Use uma frase que só você sabe. Não a guarde neste celular e não a mande a ninguém.'); campos(['nova', 'nova2', 'email']); $('enviar').textContent = 'Receber o código'; }
    if (tela === 'ativar') { dizer('Digite o código', 'Ele acabou de sair para o seu e-mail.'); campos(['codigo']); $('enviar').textContent = 'Gravar a senha'; }
    if (tela === 'trocar') { $('r-senha').textContent = 'Senha atual'; dizer('Troque a sua senha', 'O código está no seu e-mail.'); campos(['senha', 'nova', 'nova2', 'codigo']); $('enviar').textContent = 'Trocar a senha'; }
  }
  function falhou(r) {
    if (r.motivo === 'nao_confere') { $('erro').textContent = 'Senha ou código não confere. ' + (r.restam === 1 ? 'Resta 1 tentativa.' : 'Restam ' + r.restam + ' tentativas.'); return; }
    if (r.motivo === 'link' || r.motivo === 'travado' || r.motivo === 'desligado') return fim('Nada mudou', MOTIVOS[r.motivo]);
    if (r.motivo === 'rede') { $('erro').textContent = 'Sem resposta. Não sei se o pedido chegou: mande #panico status no WhatsApp antes de repetir.'; return; }
    $('erro').textContent = MOTIVOS[r.motivo] || 'Não deu certo. Peça outro link no WhatsApp.';
  }
  function contar(r) {
    var fimEm = Date.now() + r.segundos * 1000;
    $('form').hidden = true; $('cancelar').hidden = false; $('cancelar').disabled = false;
    $('titulo').textContent = frase(r.oque);
    var passo = function () {
      var s = Math.ceil((fimEm - Date.now()) / 1000);
      if (s <= 0) return fim('Pronto', 'A mudança passou a valer. A confirmação chega no seu WhatsApp.');
      $('texto').textContent = 'Começa em ' + s + (s === 1 ? ' segundo.' : ' segundos.');
    };
    // o leitor de tela não precisa ouvir cada segundo
    $('texto').setAttribute('aria-live', 'off');
    passo(); relogio = setInterval(passo, 500); $('cancelar').focus();
  }
  $('mostrar').addEventListener('change', function () { var m = this.checked; ['senha', 'nova', 'nova2'].forEach(function (c) { $(c).type = m ? 'text' : 'password'; }); });
  $('cancelar').addEventListener('click', function () {
    $('cancelar').disabled = true;
    chamar({ etapa: 'cancelar' }).then(function (r) {
      if (r.ok) return fim('Cancelado', 'Nada mudou.');
      if (r.motivo === 'tarde') return fim('Já começou', MOTIVOS.tarde);
      $('cancelar').disabled = false; $('texto').setAttribute('aria-live', 'assertive');
      clearInterval(relogio); $('texto').textContent = 'O cancelamento não teve resposta. Toque de novo ou mande #panico cancelar no WhatsApp agora.';
    });
  });
  $('form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (ocupado) return;
    var senha = $('senha').value, nova = $('nova').value, codigo = $('codigo').value.replace(/\D/g, '');
    var usaCodigo = !$('c-codigo').hidden, usaSenha = !$('c-senha').hidden, usaNova = !$('c-nova').hidden;
    var e = '';
    if (usaSenha && !senha) e = 'Digite a senha.';
    else if (usaNova && nova.length < 12) e = 'A senha nova precisa de 12 caracteres ou mais.';
    else if (usaNova && new Set(nova).size < 6) e = 'Use uma senha menos repetida.';
    else if (usaNova && nova !== $('nova2').value) e = 'As duas senhas novas não são iguais.';
    else if (!$('c-email').hidden && !/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test($('email').value.trim())) e = MOTIVOS.email;
    else if (usaCodigo && codigo.length !== 6) e = 'O código tem 6 números.';
    if (e) { $('erro').textContent = e; return; }
    ocupado = true; $('enviar').disabled = true; $('erro').textContent = '';
    Promise.all([usaSenha ? embaralhar(senha) : '', usaNova ? embaralhar(nova) : '']).then(function (h) {
      var d = { etapa: tela, codigo: usaCodigo ? codigo : '', senha: h[0], nova: h[1] };
      if (tela === 'criar') d.email = $('email').value.trim();
      return chamar(d);
    }).then(function (r) {
      if (!r.ok) return falhou(r);
      ['senha', 'nova', 'nova2', 'codigo'].forEach(function (c) { $(c).value = ''; });
      if (r.evento === 'codigo') return abrir({ tela: 'ativar' });
      if (r.evento === 'agendado') return contar(r);
      fim('Senha gravada', 'Pode fechar esta página.');
    }).catch(function () { $('erro').textContent = 'Este navegador não conseguiu proteger a senha. Abra no Chrome.'; })
      .then(function () { ocupado = false; $('enviar').disabled = false; });
  });
  if (!token) return fim('Link incompleto', 'Peça o link no WhatsApp da Vértice.');
  if (!window.crypto || !crypto.subtle) return fim('Navegador sem proteção', 'Abra o link no Chrome.');
  chamar({ etapa: 'ver' }).then(function (r) {
    if (r.ok) return abrir(r);
    fim('Não foi possível abrir', MOTIVOS[r.motivo] || 'O servidor não respondeu. Se for urgente, use o roteiro à mão.');
  });
})();
