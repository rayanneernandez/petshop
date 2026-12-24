(function () {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const L = window.LOJA, real = (n) => 'R$ ' + n.toLocaleString('pt-BR');
  const seta = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  $$('[data-loja]').forEach((e) => (e.textContent = L[e.dataset.loja]));
  $('#fone').href = 'tel:+' + L.whatsapp; $('#zap').href = 'https://wa.me/' + L.whatsapp;

  // ---------- cena ----------
  let cena = null;
  try { cena = window.criarAbertura($('#cena'), $('#extras')); } catch (e) { console.error(e); document.documentElement.classList.add('semgl'); }
  window.juba = cena;
  const filme = $('#inicio'), cortes = $('#cortes'), topo = $('#topo');
  const passos = $$('[data-de]').map((el) => ({ el, a: +el.dataset.de, b: +el.dataset.ate }));
  const fases = $$('.faixa li').map((el, i, l) => ({ el, a: +el.dataset.f, b: l[i + 1] ? +l[i + 1].dataset.f : 0.75 }));
  function rolar() {
    const vh = innerHeight, f = filme.getBoundingClientRect(); const c = cortes.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -f.top / (f.height - vh)));
    for (const s of passos) s.el.classList.toggle('on', p >= s.a && p < s.b);
    for (const s of fases) { s.el.style.setProperty('--k', Math.min(1, Math.max(0, (p - s.a) / (s.b - s.a)))); s.el.classList.toggle('on', p >= s.a && p < s.b); }
    $('#fio').style.transform = `scaleY(${p})`; $('#dica').classList.toggle('off', p > 0.2);
    const noFilme = f.bottom > 0;
    topo.classList.toggle('solido', f.bottom < 60 && !(c.top < 40 && c.bottom > 60 && innerWidth > 1000));
    if (cena) { if (noFilme) cena.progresso(p, $('.faixa').offsetHeight); cena.ligar(noFilme); }
  }
  addEventListener('scroll', rolar, { passive: true }); addEventListener('resize', rolar); rolar();
  $('#apertar').onclick = () => scrollTo({ top: filme.offsetTop + (filme.offsetHeight - innerHeight) * 0.95 });

  // ---------- menu ----------
  const menu = $('#menu'), bm = $('#abreMenu');
  const abrir = (v) => { menu.classList.toggle('aberto', v); menu.inert = !v; bm.setAttribute('aria-expanded', v); bm.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu'); document.body.style.overflow = v ? 'hidden' : ''; rolar(); };
  bm.onclick = () => abrir(!menu.classList.contains('aberto'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => abrir(false)));
  $('.marca').addEventListener('click', () => abrir(false)); $('.topo .btn').addEventListener('click', () => abrir(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('aberto')) { abrir(false); bm.focus(); } });

  // ---------- agendamento ----------
  const form = $('#form'), F = form.elements, bolsa = new Set();
  F.servico.innerHTML = L.servicos.map((s) => `<option value="${s.id}">${s.nome}</option>`).join('');
  const lista = $('#lista');
  lista.innerHTML = L.servicos.map((s) => `<li><a href="#agendar" data-s="${s.id}"><img src="fotos/${s.foto}.webp" alt="" width="480" height="360" loading="lazy"><b>${s.nome}</b><p>${s.texto}</p><em></em>${seta}</a></li>`).join('');
  lista.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a) { F.servico.value = a.dataset.s; pinta(); } });

  $('#prods').innerHTML = L.produtos.map((p) => `<li><figure><img src="fotos/${p.foto}.webp" alt="${p.alt}" width="640" height="800" loading="lazy"></figure><h3>${p.nome}</h3><p>${p.texto}</p><button type="button" aria-pressed="false" data-p="${p.id}" aria-label="Levar ${p.nome}, ${real(p.preco)}"><span>Levar</span><span>${real(p.preco)}</span></button></li>`).join('');
  $('#prods').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.p, v = !bolsa.has(id); v ? bolsa.add(id) : bolsa.delete(id);
    b.setAttribute('aria-pressed', v); b.firstChild.textContent = v ? 'No pedido' : 'Levar'; pinta();
  });

  const itens = () => {
    const s = L.servicos.find((x) => x.id === F.servico.value), po = +F.porte.value;
    return [[s.nome, s.preco[po]], ...L.produtos.filter((p) => bolsa.has(p.id)).map((p) => [p.nome, p.preco])];
  };
  function pinta() {
    const po = +F.porte.value;
    $$('em', lista).forEach((e, i) => (e.textContent = real(L.servicos[i].preco[po])));
    $$('[name=porteTab]').forEach((r) => (r.checked = +r.value === po));
    const it = itens();
    $('#resumo').innerHTML = it.map(([n, v]) => `<li><span>${n}</span><span>${real(v)}</span></li>`).join('');
    $('#total').textContent = real(it.reduce((a, b) => a + b[1], 0));
  }
  $$('[name=porteTab]').forEach((r) => (r.onchange = () => { F.porte.value = r.value; pinta(); }));
  F.porte.onchange = pinta; F.servico.onchange = () => { pinta(); };
  const hoje = new Date(), iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  F.dia.min = iso(hoje);
  pinta();

  form.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); $('#erro').textContent = ''; });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); $('#erro').textContent = '';
    const falha = (campo, msg) => { campo.setAttribute('aria-invalid', 'true'); $('#erro').textContent = msg; campo.focus(); };
    if (!F.pet.value.trim()) return falha(F.pet, 'Conta pra gente o nome do cachorro.');
    if (!F.tutor.value.trim()) return falha(F.tutor, 'Falta o seu nome.');
    if (!F.dia.value) return falha(F.dia, 'Escolha um dia.');
    if (F.dia.value < F.dia.min) return falha(F.dia, 'Esse dia já passou. Escolha outro.');
    const d = new Date(F.dia.value + 'T12:00');
    if (L.fechado.includes(d.getDay())) return falha(F.dia, `Nesse dia estamos fechados. Atendemos ${L.horario.toLowerCase()}.`);
    const it = itens(), msg = [
      `Oi! Quero agendar para ${F.pet.value.trim()}.`, '',
      `Porte: ${F.porte.selectedOptions[0].text}`,
      `Dia: ${d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}, ${F.periodo.value.toLowerCase()}`,
      ...it.map(([n, v]) => `• ${n}: ${real(v)}`), `Estimativa: ${real(it.reduce((a, b) => a + b[1], 0))}`,
      F.obs.value.trim() ? `Obs.: ${F.obs.value.trim()}` : false, '', `Tutor(a): ${F.tutor.value.trim()}`,
    ].filter((x) => x !== false).join('\n');
    window.open(`https://wa.me/${L.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  });

  // ---------- antes e depois ----------
  const ops = $$('.ops button'), comp = $('#compara'), faixaR = $('input', comp);
  ['4', '5'].forEach((n) => { new Image().src = `fotos/${n}.webp`; });
  const move = () => comp.style.setProperty('--x', faixaR.value + '%');
  faixaR.addEventListener('input', move); move();
  // a linha passeia sozinha até alguém mexer; volta a passear quando a seção sai e entra na tela de novo
  let passeio = 0, fase = 0, antes = 0;
  const anda = (ms) => {
    fase += Math.min(50, ms - antes || 16) * 0.00088; antes = ms;
    faixaR.value = 50 + 37 * Math.sin(fase); comp.style.setProperty('--x', 50 + 37 * Math.sin(fase) + '%');
    passeio = requestAnimationFrame(anda);
  };
  const para = () => { cancelAnimationFrame(passeio); passeio = 0; comp.classList.remove('sozinha'); };
  const comeca = () => { if (passeio) return; fase = Math.asin(Math.max(-1, Math.min(1, (faixaR.value - 50) / 37))); antes = 0; comp.classList.add('sozinha'); passeio = requestAnimationFrame(anda); };
  ['pointerdown', 'keydown', 'focus', 'input'].forEach((e) => faixaR.addEventListener(e, para));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && window.IntersectionObserver)
    new IntersectionObserver(([e]) => (e.isIntersecting ? comeca() : para()), { threshold: 0.3 }).observe(comp);
  const escolhe = (b, foco) => {
    ops.forEach((o) => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; });
    if (foco) b.focus({ preventScroll: true }); $('#fDepois').src = `fotos/${b.dataset.foto}.webp`;
  };
  ops.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0; b.onclick = () => escolhe(b);
    b.onkeydown = (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); escolhe(ops[(i + d + ops.length) % ops.length], true); } };
  });
  $('#levarCorte').addEventListener('click', () => { F.servico.value = $('.ops [aria-checked=true]').dataset.corte; pinta(); });
})();
