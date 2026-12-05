/* ============================================================================================
   Clara Vilela · Psicologia — as interações da página.
   Sem dependência além do Lenis (rolagem suave), e a página funciona sem ele.
   Os textos da página ficam como estão no HTML: este arquivo só escreve no que é dele (a
   instrução da respiração, a mensagem do agendamento e os números contando), para o editor de
   textos do Gravyx continuar achando cada texto no arquivo.
   ============================================================================================ */
(function () {
  'use strict';

  const raiz = document.documentElement;
  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toque = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const $ = (seletor, contexto) => (contexto || document).querySelector(seletor);
  const $$ = (seletor, contexto) => Array.from((contexto || document).querySelectorAll(seletor));
  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ── 1. A entrada da primeira dobra ─────────────────────────────────────────────────────── */

  function soltarEntrada() {
    if (!raiz.classList.contains('carregou')) raiz.classList.add('carregou');
  }
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 700))]).then(soltarEntrada, soltarEntrada);
  } else {
    setTimeout(soltarEntrada, 200);
  }

  /* ── 2. Rolagem suave ───────────────────────────────────────────────────────────────────── */

  let lenis = null;
  if (!movimentoReduzido && typeof window.Lenis === 'function') {
    try {
      lenis = new window.Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.4,
      });
      const quadro = (tempo) => { lenis.raf(tempo); requestAnimationFrame(quadro); };
      requestAnimationFrame(quadro);
    } catch (e) {
      lenis = null;
    }
  }

  const alturaDoTopo = () => {
    const topo = $('[data-topo]');
    return topo ? topo.offsetHeight + 12 : 90;
  };

  function rolarAte(alvo) {
    if (!alvo) return;
    if (lenis) {
      lenis.scrollTo(alvo, { offset: -alturaDoTopo(), duration: 1.6 });
    } else {
      const y = alvo.getBoundingClientRect().top + window.scrollY - alturaDoTopo();
      window.scrollTo({ top: y, behavior: movimentoReduzido ? 'auto' : 'smooth' });
    }
  }

  /* ── 3. Menu do celular ─────────────────────────────────────────────────────────────────── */

  const botaoDoMenu = $('.menu-botao');
  function abrirMenu(abrir) {
    raiz.classList.toggle('menu-aberto', abrir);
    if (botaoDoMenu) {
      botaoDoMenu.setAttribute('aria-expanded', String(abrir));
      botaoDoMenu.setAttribute('aria-label', abrir ? 'Fechar o menu' : 'Abrir o menu');
    }
    if (lenis) { if (abrir) lenis.stop(); else lenis.start(); }
  }
  if (botaoDoMenu) {
    botaoDoMenu.addEventListener('click', () => abrirMenu(!raiz.classList.contains('menu-aberto')));
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && raiz.classList.contains('menu-aberto')) {
      abrirMenu(false);
      if (botaoDoMenu) botaoDoMenu.focus();
    }
  });

  /* ── 4. Links internos ──────────────────────────────────────────────────────────────────── */

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href === '#') { e.preventDefault(); return; }
    let alvo = null;
    try { alvo = document.getElementById(decodeURIComponent(href.slice(1))); } catch (erro) { alvo = null; }
    if (!alvo) return;
    e.preventDefault();
    if (link.dataset.assunto) escolherAssunto(link.dataset.assunto);
    const estavaAberto = raiz.classList.contains('menu-aberto');
    if (estavaAberto) abrirMenu(false);
    setTimeout(() => rolarAte(alvo), estavaAberto ? 350 : 0);
    if (alvo.id === 'conteudo') alvo.setAttribute('tabindex', '-1');
  });

  /* ── 5. Revelar ao rolar ────────────────────────────────────────────────────────────────── */

  const reveladores = $$('[data-revela]');
  if ('IntersectionObserver' in window && reveladores.length) {
    $$('[data-revela-grupo]').forEach((grupo) => {
      $$('[data-revela]', grupo).forEach((el, i) => el.style.setProperty('--atraso', `${Math.min(i * 0.08, 0.48)}s`));
    });
    raiz.classList.add('revelar-ativo');
    // A máscara fechada (clip-path) tem área zero, e o Chromium conta o clip-path do próprio alvo:
    // ela nunca "entraria" na tela. Nesse caso quem é observado é o pai.
    const observados = new Map();
    reveladores.forEach((el) => {
      const observado = el.dataset.revela === 'mascara' && el.parentElement ? el.parentElement : el;
      if (!observados.has(observado)) observados.set(observado, []);
      observados.get(observado).push(el);
    });
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        (observados.get(entrada.target) || []).forEach((el) => el.classList.add('visivel'));
        observador.unobserve(entrada.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    observados.forEach((_, observado) => observador.observe(observado));
  }

  /* ── 6. Os números que contam ───────────────────────────────────────────────────────────── */

  const contadores = $$('[data-conta]');
  if (contadores.length && 'IntersectionObserver' in window && !movimentoReduzido) {
    const contar = (el) => {
      const final = el.textContent;
      const alvo = parseInt(el.dataset.conta, 10);
      if (!Number.isFinite(alvo)) return;
      const inicio = performance.now();
      const duracao = 1600;
      const passo = (agora) => {
        const t = limitar((agora - inicio) / duracao, 0, 1);
        const valor = Math.round(alvo * (1 - Math.pow(1 - t, 3)));
        el.textContent = t < 1 ? String(valor) : final;
        if (t < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    };
    const observadorDeNumeros = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        contar(entrada.target);
        observadorDeNumeros.unobserve(entrada.target);
      });
    }, { threshold: 0.6 });
    contadores.forEach((el) => observadorDeNumeros.observe(el));
  }

  /* ── 7. Tudo o que depende da rolagem, numa leitura por quadro ──────────────────────────── */

  const topo = $('[data-topo]');
  const progresso = $('.progresso');
  const flutuante = $('.flutuante');
  const textoQuePreenche = $('[data-preenche]');
  const passos = $('[data-passos]');
  const listaDePassos = passos ? $$('[data-passo]', passos) : [];
  const linhaDosPassos = passos ? $('.passos__linha', passos) : null;
  const comParalaxe = movimentoReduzido ? [] : $$('[data-parallax], [data-parallax-img]');
  const trilhoDaFaixa = $('[data-faixa]');
  const animacaoDaFaixa = trilhoDaFaixa && trilhoDaFaixa.getAnimations ? trilhoDaFaixa.getAnimations()[0] : null;

  let ultimoY = window.scrollY;
  let velocidade = 0;
  let agendado = false;
  let finalVisivel = false;
  let agendarVisivel = false;

  function aoRolar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(atualizar);
  }

  function atualizar() {
    agendado = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const delta = y - ultimoY;
    ultimoY = y;

    // Topo: fundo depois de rolar um pouco, some descendo e volta subindo.
    if (topo) {
      topo.classList.toggle('rolou', y > 24);
      if (!raiz.classList.contains('menu-aberto')) {
        if (delta > 4 && y > 640) topo.classList.add('esconde');
        else if (delta < -4 || y < 640) topo.classList.remove('esconde');
      }
    }

    if (progresso) {
      const total = document.documentElement.scrollHeight - vh;
      progresso.style.setProperty('--rolagem', total > 0 ? (y / total).toFixed(4) : '0');
    }

    if (flutuante) flutuante.classList.toggle('visivel', y > vh * 0.9 && !finalVisivel && !agendarVisivel);

    // O texto que se preenche: de quando entra por baixo até passar do meio da tela.
    if (textoQuePreenche) {
      const r = textoQuePreenche.getBoundingClientRect();
      const p = limitar((vh * 0.85 - r.top) / (r.height + vh * 0.3), 0, 1);
      textoQuePreenche.style.setProperty('--p', p.toFixed(3));
    }

    // O passo a passo: a linha cresce e o passo da vez acende.
    if (linhaDosPassos) {
      const r = linhaDosPassos.getBoundingClientRect();
      const p = limitar((vh * 0.6 - r.top) / Math.max(1, r.height), 0, 1);
      linhaDosPassos.style.setProperty('--progresso', p.toFixed(4));
      listaDePassos.forEach((passo) => passo.classList.toggle('ativo', passo.getBoundingClientRect().top < vh * 0.62));
    }

    // Paralaxe: a figura (ou a foto dentro da moldura) anda mais devagar que a página.
    comParalaxe.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const fator = parseFloat(el.dataset.parallax || el.dataset.parallaxImg) || 0.06;
      const deslocamento = (vh / 2 - (r.top + r.height / 2)) * fator;
      el.style.transform = `translate3d(0, ${deslocamento.toFixed(1)}px, 0)`;
    });

    // A faixa acelera com a rolagem e volta ao ritmo de sempre.
    velocidade += (delta - velocidade) * 0.2;
  }

  window.addEventListener('scroll', aoRolar, { passive: true });
  window.addEventListener('resize', aoRolar, { passive: true });
  atualizar();

  if (animacaoDaFaixa && !movimentoReduzido) {
    let ritmoAtual = 1;
    const embalar = () => {
      const alvo = (velocidade < -0.5 ? -1 : 1) * (1 + Math.min(Math.abs(velocidade) * 0.12, 5));
      ritmoAtual += (alvo - ritmoAtual) * 0.08;
      velocidade *= 0.92;
      if (Math.abs(ritmoAtual - animacaoDaFaixa.playbackRate) > 0.01) animacaoDaFaixa.playbackRate = ritmoAtual;
      requestAnimationFrame(embalar);
    };
    requestAnimationFrame(embalar);
  }

  if ('IntersectionObserver' in window) {
    const final = $('.final');
    const agendar = $('#agendar');
    const vigia = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.target === final) finalVisivel = entrada.isIntersecting;
        if (entrada.target === agendar) agendarVisivel = entrada.isIntersecting;
      });
      aoRolar();
    }, { threshold: 0.05 });
    if (final) vigia.observe(final);
    if (agendar) vigia.observe(agendar);

    // O item do menu da seção em que a pessoa está.
    const linksDoMenu = $$('.menu a');
    const secoes = linksDoMenu.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    const marcarSecao = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        linksDoMenu.forEach((a) => a.classList.toggle('atual', a.getAttribute('href') === `#${entrada.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secoes.forEach((s) => marcarSecao.observe(s));
  }

  /* ── 8. Cursor e botões magnéticos (só com mouse) ───────────────────────────────────────── */

  if (!toque && !movimentoReduzido) {
    const cursor = $('.cursor');
    const ponto = $('.cursor__ponto');
    const anel = $('.cursor__anel');
    const texto = $('.cursor__texto');
    if (cursor && ponto && anel) {
      let mx = -100, my = -100, ax = -100, ay = -100, seguindo = false;
      const seguir = () => {
        ax += (mx - ax) * 0.17;
        ay += (my - ay) * 0.17;
        anel.style.transform = `translate3d(${ax.toFixed(2)}px, ${ay.toFixed(2)}px, 0)`;
        if (Math.abs(mx - ax) + Math.abs(my - ay) > 0.15) requestAnimationFrame(seguir);
        else seguindo = false;
      };
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        mx = e.clientX;
        my = e.clientY;
        ponto.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
        if (!cursor.classList.contains('ativo')) {
          ax = mx; ay = my;
          cursor.classList.add('ativo');
        }
        if (!seguindo) { seguindo = true; requestAnimationFrame(seguir); }
      }, { passive: true });
      document.addEventListener('mouseleave', () => cursor.classList.remove('ativo'));
      document.addEventListener('mouseover', (e) => {
        const comTexto = e.target.closest('[data-cursor]');
        const clicavel = e.target.closest('a, button, summary, [role="tab"]');
        cursor.classList.toggle('com-texto', !!comTexto);
        cursor.classList.toggle('sobre-link', !comTexto && !!clicavel);
        cursor.classList.toggle('no-escuro', !!e.target.closest('[data-tema="escuro"]'));
        if (texto && comTexto) texto.textContent = comTexto.dataset.cursor;
      });
    }

    $$('[data-magnetico]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ── 9. Abas da abordagem ──────────────────────────────────────────────────────────────── */

  $$('[data-abas]').forEach((caixa) => {
    const abas = $$('[role="tab"]', caixa);
    const marcador = $('.abas__marcador', caixa);
    const lista = $('[role="tablist"]', caixa);
    const posicionar = () => {
      const ativa = abas.find((a) => a.getAttribute('aria-selected') === 'true');
      if (!ativa || !marcador || !lista) return;
      marcador.style.width = `${ativa.offsetWidth}px`;
      marcador.style.transform = `translateX(${ativa.offsetLeft}px)`;
    };
    const ativar = (aba, focar) => {
      abas.forEach((a) => {
        const sim = a === aba;
        a.setAttribute('aria-selected', String(sim));
        a.tabIndex = sim ? 0 : -1;
        const painel = document.getElementById(a.getAttribute('aria-controls'));
        if (!painel) return;
        if (sim) {
          painel.hidden = false;
          painel.classList.remove('entra');
          void painel.offsetWidth;
          painel.classList.add('entra');
        } else {
          painel.hidden = true;
        }
      });
      if (focar) aba.focus();
      posicionar();
    };
    abas.forEach((aba, i) => {
      aba.addEventListener('click', () => ativar(aba, false));
      aba.addEventListener('keydown', (e) => {
        let novo = null;
        if (e.key === 'ArrowRight') novo = abas[(i + 1) % abas.length];
        if (e.key === 'ArrowLeft') novo = abas[(i - 1 + abas.length) % abas.length];
        if (e.key === 'Home') novo = abas[0];
        if (e.key === 'End') novo = abas[abas.length - 1];
        if (novo) { e.preventDefault(); ativar(novo, true); }
      });
    });
    caixa.classList.add('pronta');
    posicionar();
    window.addEventListener('resize', posicionar, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(posicionar);
  });

  /* ── 10. Perguntas frequentes (abrem e fecham com altura animada, uma por vez) ───────────── */

  const perguntas = $$('[data-perguntas] details');
  perguntas.forEach((det) => {
    const resumo = $('summary', det);
    const resposta = $('.pergunta__resposta', det);
    if (!resumo || !resposta) return;
    resumo.addEventListener('click', (e) => {
      e.preventDefault();
      if (det.dataset.animando) return;
      if (det.open) fechar(det); else abrir(det);
    });
  });
  function abrir(det) {
    perguntas.forEach((outra) => { if (outra !== det && outra.open) fechar(outra); });
    det.open = true;
    const resposta = $('.pergunta__resposta', det);
    if (movimentoReduzido || !resposta.animate) return;
    det.dataset.animando = '1';
    const altura = resposta.scrollHeight;
    const anim = resposta.animate([{ height: '0px', opacity: 0 }, { height: `${altura}px`, opacity: 1 }], { duration: 550, easing: 'cubic-bezier(.22,1,.36,1)' });
    anim.onfinish = anim.oncancel = () => { delete det.dataset.animando; };
  }
  function fechar(det) {
    const resposta = $('.pergunta__resposta', det);
    if (movimentoReduzido || !resposta.animate) { det.open = false; return; }
    det.dataset.animando = '1';
    const anim = resposta.animate([{ height: `${resposta.scrollHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)' });
    anim.onfinish = anim.oncancel = () => { det.open = false; delete det.dataset.animando; };
  }

  /* ── 11. O pedido de agendamento pelo WhatsApp ──────────────────────────────────────────── */

  // O nome de quem atende vem do data-nome e o número do href do botão: os dois se trocam no HTML.
  const agendar = $('[data-agendar]');
  const nomeNaMensagem = (agendar && agendar.dataset.nome) || 'Clara';
  const balao = agendar ? $('[data-mensagem]', agendar) : null;
  const linkDoWhatsapp = agendar ? $('[data-whatsapp]', agendar) : null;
  const enderecoDoWhatsapp = linkDoWhatsapp ? linkDoWhatsapp.getAttribute('href').split('?')[0] : '';

  const juntar = (itens) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`);
  const escolhidos = (grupo) => (agendar ? $$(`[data-grupo="${grupo}"] [aria-pressed="true"]`, agendar).map((b) => b.dataset.valor) : []);

  function montarMensagem() {
    const formato = escolhidos('formato')[0] || 'online';
    const periodo = escolhidos('periodo')[0];
    const dias = escolhidos('dias');
    const assuntos = escolhidos('assunto');
    let texto = `Olá, ${nomeNaMensagem}! Gostaria de agendar uma primeira conversa ${formato}`;
    if (periodo) texto += `, de preferência ${periodo}`;
    if (dias.length) texto += `${periodo ? ',' : ', de preferência'} às ${juntar(dias)}`;
    texto += '.';
    if (assuntos.length) texto += ` Quero conversar sobre ${juntar(assuntos)}.`;
    return texto;
  }

  function atualizarMensagem(animar) {
    if (!balao || !linkDoWhatsapp) return;
    const texto = montarMensagem();
    if (balao.textContent.trim() !== texto) {
      balao.textContent = texto;
      if (animar) {
        balao.classList.remove('atualizou');
        void balao.offsetWidth;
        balao.classList.add('atualizou');
      }
    }
    linkDoWhatsapp.setAttribute('href', `${enderecoDoWhatsapp}?text=${encodeURIComponent(texto)}`);
  }

  if (agendar) {
    $$('.escolha__opcoes', agendar).forEach((grupo) => {
      const unico = grupo.hasAttribute('data-unico');
      $$('.opcao', grupo).forEach((botao) => {
        botao.addEventListener('click', () => {
          const marcado = botao.getAttribute('aria-pressed') === 'true';
          if (unico) {
            $$('.opcao', grupo).forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
          } else {
            botao.setAttribute('aria-pressed', String(!marcado));
          }
          atualizarMensagem(true);
        });
      });
    });
    atualizarMensagem(false);
  }

  // "Conversar sobre isso" nos temas: o assunto já vem marcado no pedido.
  function escolherAssunto(nome) {
    if (!agendar) return;
    const alvo = nome.toLowerCase();
    $$('[data-grupo="assunto"] .opcao', agendar).forEach((b) => {
      if (b.dataset.valor.indexOf(alvo) === 0) b.setAttribute('aria-pressed', 'true');
    });
    atualizarMensagem(true);
  }

  /* ── 12. Respire comigo ─────────────────────────────────────────────────────────────────── */

  const orbe = $('[data-orbe]');
  if (orbe) {
    const secao = orbe.closest('.respiro');
    const nucleo = $('.orbe__nucleo', orbe);
    const aneis = $$('.orbe__anel', orbe);
    const instrucao = $('[data-orbe-instrucao]', orbe);
    const barra = $('[data-orbe-progresso]', orbe);
    const botao = $('[data-respiro-iniciar]');
    const rotulo = $('[data-respiro-rotulo]');
    const ciclosTexto = $('[data-respiro-ciclos]');
    const botoesDeRitmo = $$('[data-ritmo]');
    const CICLOS = 5;
    const CIRCUNFERENCIA = 603.2;
    const PEQUENO = 0.74;
    const GRANDE = 1.06;
    const textoInicial = ciclosTexto ? ciclosTexto.textContent : '';
    let ritmo = [4, 2, 6, 0];
    let rodando = false;
    let ciclo = 0;
    let relogio = 0;
    let animacoes = [];

    const fases = () => [
      { nome: 'Inspire', de: PEQUENO, para: GRANDE, duracao: ritmo[0] },
      { nome: 'Segure', de: GRANDE, para: GRANDE, duracao: ritmo[1] },
      { nome: 'Solte', de: GRANDE, para: PEQUENO, duracao: ritmo[2] },
      { nome: 'Segure', de: PEQUENO, para: PEQUENO, duracao: ritmo[3] },
    ].filter((f) => f.duracao > 0);

    const dizer = (texto) => {
      if (!instrucao) return;
      instrucao.style.opacity = '0';
      setTimeout(() => { instrucao.textContent = texto; instrucao.style.opacity = '1'; }, 220);
    };

    const animar = (el, quadros, opcoes) => {
      if (!el || !el.animate) return;
      animacoes.push(el.animate(quadros, Object.assign({ fill: 'forwards' }, opcoes)));
    };

    function fase(indice) {
      if (!rodando) return;
      const lista = fases();
      if (indice >= lista.length) {
        if (ciclo >= CICLOS) { concluir(); return; }
        ciclo += 1;
        indice = 0;
        comecarCiclo();
      }
      const f = lista[indice];
      const ms = f.duracao * 1000;
      dizer(f.nome);
      const curva = 'cubic-bezier(.45,0,.55,1)';
      if (movimentoReduzido) {
        animar(nucleo, [{ opacity: f.de === PEQUENO ? 0.55 : 1 }, { opacity: f.para === PEQUENO ? 0.55 : 1 }], { duration: ms, easing: curva });
      } else {
        animar(nucleo, [{ transform: `scale(${f.de})` }, { transform: `scale(${f.para})` }], { duration: ms, easing: curva });
        aneis.forEach((anel, i) => {
          const de = 1 + (f.de - PEQUENO) * (0.16 - i * 0.04);
          const para = 1 + (f.para - PEQUENO) * (0.16 - i * 0.04);
          animar(anel, [{ transform: `scale(${de})` }, { transform: `scale(${para})` }], { duration: ms, easing: curva, delay: i * 90 });
        });
      }
      relogio = setTimeout(() => fase(indice + 1), ms);
    }

    function comecarCiclo() {
      const total = fases().reduce((s, f) => s + f.duracao, 0) * 1000;
      animar(barra, [{ strokeDashoffset: CIRCUNFERENCIA }, { strokeDashoffset: 0 }], { duration: total, easing: 'linear' });
      if (ciclosTexto) ciclosTexto.textContent = `Ciclo ${ciclo} de ${CICLOS}`;
    }

    function limpar() {
      clearTimeout(relogio);
      animacoes.forEach((a) => { try { a.cancel(); } catch (e) { /* já acabou */ } });
      animacoes = [];
    }

    function iniciar() {
      limpar();
      rodando = true;
      ciclo = 1;
      if (secao) secao.classList.add('respirando');
      if (rotulo) rotulo.textContent = 'Parar';
      comecarCiclo();
      fase(0);
    }

    function parar(textoDoFim) {
      limpar();
      rodando = false;
      if (secao) secao.classList.remove('respirando');
      if (rotulo) rotulo.textContent = 'Começar';
      if (ciclosTexto) ciclosTexto.textContent = textoInicial;
      dizer(textoDoFim || 'Respire');
    }

    function concluir() {
      parar('Muito bem');
      if (ciclosTexto) ciclosTexto.textContent = 'Você completou 5 ciclos. Como se sente agora?';
      if (rotulo) rotulo.textContent = 'Respirar de novo';
    }

    if (botao) botao.addEventListener('click', () => (rodando ? parar() : iniciar()));
    botoesDeRitmo.forEach((b) => {
      b.addEventListener('click', () => {
        botoesDeRitmo.forEach((outro) => outro.setAttribute('aria-pressed', String(outro === b)));
        ritmo = b.dataset.ritmo.split(',').map(Number);
        if (rodando) iniciar();
      });
    });
  }
})();
