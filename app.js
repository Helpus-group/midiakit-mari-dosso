// MARI DOSSO · mídia kit v2
(() => {
  const K = window.KIT, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${K.icones[n]}"/></svg>`;

  /* ---------- dados ---------- */
  $$('[data-presskit]').forEach(a => a.href = K.presskit);
  const mail = 'mailto:' + K.email + '?subject=' + encodeURIComponent('Booking · MARI DOSSO');
  [['#booking-email', K.email], ['#rodape-email', K.email], ['#foyer-email', 'Booking por e-mail →']].forEach(([s, t]) => { const a = $(s); a.href = mail; a.textContent = t; });
  $('#rodape-redes').innerHTML = K.redes.map(r => `<a href="${r.url}" target="_blank" rel="noopener">${r.rede}</a>`).join('');

  // cartas de vidro (redes)
  $('#cartas').innerHTML = K.redes.map((r, k) => `
    <a class="carta" style="--k:${k}" href="${r.url}" target="_blank" rel="noopener" aria-label="${r.rede} ${r.arroba}">
      <div data-cx="shader-flow" data-preset="roxo" data-fase="${(k * 1.7).toFixed(1)}" data-x="${[1.3, 1, 1.6, .9][k % 4]}" data-y="${[.45, .32, .55, .4][k % 4]}" data-distorcao=".14" data-espessura=".045"></div>
      <span class="c-canto">${r.rede[0]}<img src="assets/logo/estrela.png" alt=""></span>
      <span class="c-meio">${svg(r.icone)}</span>
      <span class="c-info"><b>${r.rede}</b><span>${r.arroba}</span></span>
      <span class="c-canto baixo">${r.rede[0]}<img src="assets/logo/estrela.png" alt=""></span>
    </a>`).join('');
  $$('.carta').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--ry', (x * 14).toFixed(1) + 'deg'); c.style.setProperty('--rx', (-y * 14).toFixed(1) + 'deg');
    });
    c.addEventListener('pointerleave', () => { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); });
  });

  // película: o quadro 01 é o primeiro a sair da lata (fica no fim do trilho)
  $('#filme-trilho').innerHTML = K.rolo.map((q, i) => {
    const n = String(i + 1).padStart(2, '0');
    const m = q.video
      ? `<video src="assets/video/${q.video}.mp4" poster="assets/video/${q.video}.webp" muted loop playsinline preload="none"></video><video class="duo" src="assets/video/${q.video}.mp4" muted loop playsinline preload="none" aria-hidden="true"></video>`
      : `<img src="assets/fotos/${q.foto}-p.webp" alt="Mari Dosso, ${q.legenda}" loading="lazy"><img class="duo" src="assets/fotos/${q.foto}-p.webp" alt="" aria-hidden="true" loading="lazy">`;
    return `<figure class="quadro" tabindex="0">${m}<figcaption>(${n}) ${q.legenda}</figcaption></figure>`;
  }).reverse().join('');
  $$('.quadro').forEach(q => q.addEventListener('click', () => { $$('.quadro.toque').forEach(o => o !== q && o.classList.remove('toque')); q.classList.toggle('toque'); }));

  /* ---------- avisos e cópias ---------- */
  const aviso = $('#aviso'); let tAviso;
  const avisar = t => { aviso.textContent = t; aviso.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove('on'), 2200); };
  const copiar = async (texto, ok) => { try { await navigator.clipboard.writeText(texto); avisar(ok); } catch { prompt('Copie o texto:', texto); } };
  $('#copiar-release').addEventListener('click', () => copiar($$('#release-texto > p').map(p => p.textContent.trim()).join('\n\n'), 'Release copiado'));
  $('#copiar-email').addEventListener('click', () => copiar(K.email, 'E-mail copiado'));
  $('#salvar-pdf').addEventListener('click', () => window.print());

  // relógio da pasta (horário de Brasília)
  const rel = $('#relogio');
  const hora = () => rel.textContent = new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  hora(); setInterval(hora, 1000);

  /* ---------- pasta: as abas trocam o conteúdo (as duas últimas levam para as seções) ---------- */
  const abas = $$('.aba[role="tab"]'), paineis = $$('.pp');
  const reentrar = el => { el.classList.remove('on'); void el.offsetWidth; requestAnimationFrame(() => el.classList.add('on')); };
  const abrirAba = (aba, foco) => {
    abas.forEach(a => { const on = a === aba; a.classList.toggle('ativa', on); a.setAttribute('aria-selected', on); a.tabIndex = on ? 0 : -1; });
    paineis.forEach(pp => {
      const on = pp.id === aba.getAttribute('aria-controls');
      pp.classList.toggle('ativo', on); pp.inert = !on;
      if (on) $$('[data-anim], .escada', pp).forEach(reentrar);
    });
    if (foco) aba.focus();
  };
  abas.forEach((a, i) => {
    a.addEventListener('click', () => abrirAba(a));
    a.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); abrirAba(abas[(i + d + abas.length) % abas.length], true); }
    });
  });

  /* ---------- hero: as fotos se revezam (todas com o filtro roxo do CSS) ---------- */
  const fotosHero = $$('#hero-foto img'); let fh = 0;
  if (!calmo) setInterval(() => {
    if (document.hidden || scrollY > innerHeight || !document.querySelector('.hero.on')) return;
    const a = fotosHero[fh]; fh = (fh + 1) % fotosHero.length; const b = fotosHero[fh];
    fotosHero.forEach(f => f.classList.remove('sai'));
    a.classList.remove('on'); a.classList.add('sai'); b.classList.add('on');
  }, 3400);

  /* ---------- texto quebrado em palavras / letras para a entrada ---------- */
  $$('[data-anim="palavras"], [data-anim="letras"]').forEach(el => {
    const letras = el.dataset.anim === 'letras'; let k = 0;
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
    const palavras = el.textContent.trim().split(/\s+/);
    el.innerHTML = palavras.map(p => letras
      ? `<span class="w" aria-hidden="true">${[...p].map(c => `<i style="--k:${k++}">${c}</i>`).join('')}</span>`
      : `<span class="w" aria-hidden="true"><i style="--k:${Math.min(k++, 16)}">${p}</i></span>`).join(' ');
  });
  $$('.anim-lista li').forEach((li, k) => li.style.setProperty('--k', k));

  // entrada: ganha .on ao aparecer por baixo; se voltar a sair por baixo, perde (entra de novo na próxima descida)
  const io = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target;
    if (e.isIntersecting) {
      el.classList.add('on');
      if (el.dataset.cx === 'fluid-image' && !el.dataset.ligado) { el.dataset.ligado = 1; setTimeout(() => el.dispatchEvent(new Event('cx:ativar')), 1700); }
    } else if (e.boundingClientRect.top > 0) el.classList.remove('on', 'fora');
  }), { rootMargin: '0px 0px -12% 0px' });
  // saída: ao passar da faixa de cima da tela, o elemento sai para cima; rolando de volta, ele volta
  const ioSai = new IntersectionObserver(es => es.forEach(e => {
    e.target.classList.toggle('fora', !e.isIntersecting && e.boundingClientRect.top < 0);
  }), { rootMargin: '-14% 0px 0px 0px' });
  const entrar = () => $$('[data-anim], .escada, .carta, .foyer').forEach(el => { io.observe(el); if (!calmo) ioSai.observe(el); });

  // vídeos só tocam quando aparecem
  const ioV = new IntersectionObserver(es => es.forEach(e => {
    const vs = e.target.tagName === 'VIDEO' ? [e.target] : $$('video', e.target);
    vs.forEach(v => e.isIntersecting ? v.play().catch(() => {}) : v.pause());
  }), { rootMargin: '200px' });
  $$('.hero-estrela, .c2-meio, .quadro, .sl-foto, .e3-video').forEach(el => ioV.observe(el));

  /* ---------- abertura: logo → estrela da logo → o site surge de dentro dela ---------- */
  const ab = $('#abertura'), palco = $('#palco'), estrela = $('.ab-estrela'), hero = $('.hero');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const fim = () => {
    palco.classList.remove('mascara'); palco.style.removeProperty('--m');
    ab.classList.add('fim'); document.body.classList.remove('carregando');
    hero.classList.add('on'); entrar();
    setTimeout(() => $('.hero-nome').dispatchEvent(new Event('cx:ativar')), 1300);
  };
  let saiu = false;
  const sair = () => {
    if (saiu) return; saiu = true;
    if (calmo) return fim();
    scrollTo(0, 0);
    ab.classList.add('estrela');
    const base = estrela.getBoundingClientRect().width;
    palco.classList.add('mascara');
    const t0 = performance.now() + 500, dur = 1600, max = Math.max(innerWidth, innerHeight) * 12;
    const passo = t => {
      const p = clamp((t - t0) / dur), e = p * p * p;      // cresce devagar e depois abre rápido
      estrela.style.transform = `rotate(${(e * 90).toFixed(1)}deg) scale(${(1 + e * 40).toFixed(3)})`;
      if (p > 0) { ab.classList.add('sai'); estrela.style.opacity = (1 - clamp((p - .35) / .4)).toFixed(2); }
      palco.style.setProperty('--m', (base * .9 + e * max).toFixed(0) + 'px');
      if (p > .25) hero.classList.add('on');
      p < 1 ? requestAnimationFrame(passo) : fim();
    };
    requestAnimationFrame(passo);
  };
  if (calmo) fim();
  else { setTimeout(sair, 1700); ab.addEventListener('click', sair); }

  /* ---------- rolagem ---------- */
  const topo = $('#topo'), linhas = $$('.sl'), cenas = $('#cenas'), lata = $('#lata'), filme = $('#filme'), trilho = $('#filme-trilho');
  const foyerImg = $('.foyer-foto img'), c2 = $('#conceito-2'), e3 = $('#estrela');
  let ultimoY = 0;
  const progresso = sec => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };

  const rolar = () => {
    const y = scrollY, H = innerHeight;
    topo.classList.toggle('escuro', y > 40);
    if (!calmo && y < H * 1.2) hero.style.setProperty('--hs', clamp(y / (H * .9)).toFixed(3)); // hero sai para cima
    topo.classList.toggle('some', y > 300 && y > ultimoY + 2);
    if (y < ultimoY - 2) topo.classList.remove('some');
    ultimoY = y;

    // sonoridades: a foto do meio de cada linha abre de baixo para cima e fecha para cima
    linhas.forEach(l => {
      const r = l.getBoundingClientRect();
      const entra = clamp((H * .9 - r.top) / (H * .45)), sai = clamp((H * .35 - r.top) / (H * .4));
      const f = l.querySelector('.sl-foto');
      f.style.setProperty('--ct', ((1 - entra) * 100).toFixed(1) + '%');
      f.style.setProperty('--cb', (sai * 100).toFixed(1) + '%');
    });

    // cenas: a película sai da lata com a rolagem
    const rc = cenas.getBoundingClientRect();
    if (rc.bottom > 0 && rc.top < H) {
      const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 40;
      const lx = innerWidth <= 900 ? 10 : Math.max(18, innerWidth * .04);
      lata.style.setProperty('--lx', lx + 'px');
      const boca = lx + lata.offsetWidth + 4;
      filme.style.setProperty('--fl', boca + 'px'); filme.style.setProperty('--fr', '0px');
      const W = trilho.scrollWidth, p = progresso(cenas);
      const alvo = Math.max(W, innerWidth - boca + 40);
      trilho.style.transform = `translate3d(${(boca - W + p * alvo).toFixed(1)}px,0,0)`;
      void pad;
    }

    // conceito 01: foto em parallax
    const rf = foyerImg.parentElement.getBoundingClientRect();
    if (rf.bottom > 0 && rf.top < H) foyerImg.style.transform = `translate3d(0,${(-clamp((H - rf.top) / (H + rf.height)) * 12).toFixed(2)}%,0)`;

    // assinatura 3D: a estrela cresce, o nome se abre para os lados e tudo sai no fim
    const r3 = e3.getBoundingClientRect();
    if (r3.bottom > 0 && r3.top < H) {
      const p = clamp(-r3.top / (r3.height - H)), ent = clamp((H - r3.top) / H);
      e3.style.setProperty('--p', p.toFixed(4)); e3.style.setProperty('--ent', ent.toFixed(4));
    }

    // conceito 02: os parênteses abrem e a janela revela o vídeo
    const r2 = c2.getBoundingClientRect();
    if (r2.bottom > 0 && r2.top < H) {
      const p = clamp((H - r2.top) / (H * .9));
      c2.style.setProperty('--ci', ((1 - p) * 45).toFixed(1) + '%');
      c2.style.setProperty('--py', (.55 + p * .45).toFixed(3));
    }
  };
  let pedido = false;
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(() => { rolar(); pedido = false; }); } }, { passive: true });
  addEventListener('resize', rolar);
  rolar();

  /* ---------- SoundCloud: o CD neon gira enquanto o set toca ---------- */
  const S = K.set, sec = $('#set'), disco = $('#disco'), frame = $('#set-frame'), btn = $('#set-play'), prog = $('#set-prog'), tempo = $('#set-tempo');
  $('#set-link').href = S.url;
  let widget = null, dur = 0, querTocar = false, tVer;
  const fmt = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
  const estado = on => { sec.classList.toggle('tocando', on); disco.classList.toggle('toca', on); btn.setAttribute('aria-label', on ? 'Pausar o set' : 'Tocar o set'); };
  const carregar = () => {
    if (widget || frame.firstChild) return;
    frame.innerHTML = `<iframe title="SoundCloud · ${S.titulo}" allow="autoplay; encrypted-media" scrolling="no" src="https://w.soundcloud.com/player/?url=${encodeURIComponent('https://api.soundcloud.com/tracks/' + S.trackId)}&color=%239574B2&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false"></iframe>`;
    const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js';
    s.onload = () => {
      widget = SC.Widget(frame.querySelector('iframe'));
      const E = SC.Widget.Events;
      widget.bind(E.READY, () => { widget.getDuration(d => { dur = d; tempo.textContent = fmt(d); }); if (querTocar) widget.play(); });
      widget.bind(E.PLAY, () => { clearTimeout(tVer); estado(true); });
      widget.bind(E.PAUSE, () => estado(false));
      widget.bind(E.FINISH, () => estado(false));
      widget.bind(E.PLAY_PROGRESS, e => { prog.style.width = (e.relativePosition * 100).toFixed(2) + '%'; if (dur) tempo.textContent = fmt(e.currentPosition) + ' / ' + fmt(dur); });
    };
    document.head.appendChild(s);
  };
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { carregar(); o.disconnect(); } }), { rootMargin: '600px' }).observe(sec);
  btn.addEventListener('click', () => {
    carregar();
    if (!widget) { querTocar = true; return; }
    widget.isPaused(p => p ? widget.play() : widget.pause());
    clearTimeout(tVer); tVer = setTimeout(() => { if (!sec.classList.contains('tocando')) frame.style.height = 'auto'; }, 2500);
  });
  $('.set-barra').addEventListener('click', e => {
    if (!widget || !dur) return;
    const r = e.currentTarget.getBoundingClientRect(); widget.seekTo(clamp((e.clientX - r.left) / r.width) * dur);
  });
})();
