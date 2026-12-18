/* =====================================================
   B.V. Nexus — Animações e Interações Completas
   ===================================================== */

// =====================================================
// INTRO CINEMATOGRÁFICA (estado)
// A classe .intro-active é aplicada no <head> antes da
// primeira pintura; aqui só lemos esse estado.
// =====================================================
const introAtivo = document.documentElement.classList.contains("intro-active");

// Preferência de movimento do sistema — declarado no topo porque
// é lido por várias seções (cursor, tema, intro, GSAP).
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Celular/tablet (toque) ou janela estreita: desliga os efeitos
// cinematográficos mais caros. GPUs de celular sofrem com blur,
// backdrop-filter e dezenas de animações presas à rolagem.
const leveMobile = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;

// =====================================================
// LOADER
// =====================================================
const loader = document.getElementById("loader");
// No celular o loader some rápido: a espera de 1.8s só faz sentido
// no desktop, onde a intro cinematográfica está tocando.
const atrasoLoader = leveMobile ? 350 : 1800;
window.addEventListener("load", () => {
  setTimeout(() => {
    loader.classList.add("done");
    // Com a intro ativa, a digitação do título começa no fim dela
    if (!introAtivo) revelarTitulo();
  }, atrasoLoader);
});
// Fallback caso o load demore
setTimeout(() => {
  if (!loader.classList.contains("done")) {
    loader.classList.add("done");
    if (!introAtivo) revelarTitulo();
  }
}, leveMobile ? 1200 : 3000);

// =====================================================
// CURSOR PERSONALIZADO
// Só executa em dispositivo com mouse de verdade
// (pointer: fine) e quando NÃO há movimento reduzido.
// Em touch/celular o JS nem é carregado em execução —
// evita CPU e bateria gastas à toa.
// O anel também entra em REPouso quando alcança o mouse
// (para o requestAnimationFrame e acorda no próximo movimento).
// =====================================================
const cursorDot = document.getElementById("cursorDot");
const cursorRing = document.getElementById("cursorRing");
const podeCursor = window.matchMedia("(pointer: fine)").matches && !reduceMotion.matches;

if (podeCursor) {
  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;
  let ringAnimando = false;

  function animateRing() {
    ringX += (mouseX - ringX) * 0.15;
    ringY += (mouseY - ringY) * 0.15;
    cursorRing.style.left = ringX + "px";
    cursorRing.style.top = ringY + "px";
    // Repouso: anel já encostou no mouse → para o rAF (zero CPU)
    if (Math.abs(mouseX - ringX) < 0.5 && Math.abs(mouseY - ringY) < 0.5) {
      ringAnimando = false;
      return;
    }
    requestAnimationFrame(animateRing);
  }

  let cursorRevelado = false;
  document.addEventListener("mousemove", (e) => {
    // 1º movimento: o cursor passa a existir exatamente no ponto
    // do mouse (evita o "pulo" de 0,0 → posição real)
    if (!cursorRevelado) {
      cursorRevelado = true;
      ringX = e.clientX;
      ringY = e.clientY;
      cursorDot.classList.add("cursor-visivel");
      cursorRing.classList.add("cursor-visivel");
    }
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursorDot.style.left = mouseX + "px";
    cursorDot.style.top = mouseY + "px";
    if (!ringAnimando) {
      ringAnimando = true;
      requestAnimationFrame(animateRing);
    }
  });

  // Hover em elementos clicáveis
  const hoverTargets = document.querySelectorAll("a, button, summary, input, textarea, .tilt-card");
  hoverTargets.forEach((el) => {
    el.addEventListener("mouseenter", () => {
      cursorDot.classList.add("hover");
      cursorRing.classList.add("hover");
    });
    el.addEventListener("mouseleave", () => {
      cursorDot.classList.remove("hover");
      cursorRing.classList.remove("hover");
    });
  });
  document.addEventListener("mousedown", () => cursorRing.classList.add("click"));
  document.addEventListener("mouseup", () => cursorRing.classList.remove("click"));
}

// =====================================================
// TEMA CLARO / ESCURO — espalhamento circular (Tarefa 1)
// O novo tema se expande em círculo a partir do clique.
// O data-theme troca quando o círculo já cobre a tela,
// para que a troca seja invisível (sem "pulo").
// =====================================================
const themeToggle = document.getElementById("themeToggle");
const html = document.documentElement;
const savedTheme = localStorage.getItem("theme") || "dark";
html.setAttribute("data-theme", savedTheme);

let temaAnimando = false;

function aplicarTema(next) {
  // Desliga as transições por um instante: a troca acontece por baixo
  // do overlay circular e fica invisível (sem crossfade do tema antigo).
  html.classList.add("tema-instantaneo");
  html.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
  void html.offsetHeight; // força o recálculo já com as transições desligadas
  html.classList.remove("tema-instantaneo");
}

themeToggle.addEventListener("click", (e) => {
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";

  // Movimento reduzido, celular ou GSAP indisponível: troca instantânea
  if (reduceMotion.matches || leveMobile || !window.gsap || temaAnimando) {
    aplicarTema(next);
    return;
  }

  temaAnimando = true;

  // Cor de fundo do tema de destino
  const cor = next === "dark" ? "#0f172a" : "#ffffff";

  const overlay = document.createElement("div");
  overlay.className = "theme-spread";
  overlay.style.background = cor;
  document.body.appendChild(overlay);

  // Raio mínimo para cobrir a tela inteira a partir do clique
  const x = e.clientX;
  const y = e.clientY;
  const raio = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  gsap.set(overlay, { clipPath: `circle(0px at ${x}px ${y}px)` });
  gsap.to(overlay, {
    clipPath: `circle(${raio}px at ${x}px ${y}px)`,
    duration: 0.7,
    ease: "power2.inOut",
    onComplete: () => {
      // Círculo cobrindo tudo: troca o tema por baixo e remove o overlay
      aplicarTema(next);
      overlay.remove();
      temaAnimando = false;
    }
  });
});

// =====================================================
// NAVBAR + BARRA DE PROGRESSO
// Um único listener de scroll para as duas (em vez de
// dois listeners separados fazendo a mesma leitura).
// passive: true → o navegador não espera o JS para rolar.
// =====================================================
const navbar = document.getElementById("navbar");
const scrollProgress = document.getElementById("scrollProgress");
let scrollPendente = false;

window.addEventListener("scroll", () => {
  if (scrollPendente) return;
  scrollPendente = true;
  requestAnimationFrame(() => {
    navbar.classList.toggle("scrolled", window.scrollY > 10);

    const scrollTop = document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    scrollProgress.style.width = (scrollTop / scrollHeight) * 100 + "%";
    scrollPendente = false;
  });
}, { passive: true });

// =====================================================
// MENU MOBILE
// =====================================================
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

function fecharMenu() {
  navLinks.classList.remove("open");
  navToggle.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-aberto");
}

navToggle.addEventListener("click", () => {
  const abrir = !navLinks.classList.contains("open");
  navLinks.classList.toggle("open", abrir);
  navToggle.classList.toggle("open", abrir);
  navToggle.setAttribute("aria-expanded", String(abrir));
  // Trava a rolagem do fundo enquanto o menu está aberto
  document.body.classList.toggle("menu-aberto", abrir);
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", fecharMenu);
});

// Fecha ao tocar fora do menu ou pressionar Esc
document.addEventListener("click", (e) => {
  if (!navLinks.classList.contains("open")) return;
  if (navLinks.contains(e.target) || navToggle.contains(e.target)) return;
  fecharMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fecharMenu();
});

// Fecha se a tela voltar ao layout de desktop (rotação/resize)
window.matchMedia("(min-width: 769px)").addEventListener("change", (ev) => {
  if (ev.matches) fecharMenu();
});

// =====================================================
// TÍTULO DO HERO — EFEITO DE CIFRAS (decifrar)
// Substitui a antiga digitação: o título surge com
// símbolos embaralhados que se resolvem letra a letra.
// =====================================================
const heroTitleEl = document.querySelector(".hero-title-text");
let tituloIniciado = false;

function revelarTitulo() {
  if (tituloIniciado) return;
  tituloIniciado = true;
  if (heroTitleEl) decifrarTitulo(heroTitleEl);
}

// Dispara o decifrar no título (definido na seção de textos)
function decifrarTitulo(el) {
  if (typeof decifrar === "function") {
    decifrar(el);
  } else {
    // Sem o módulo de cifras: mantém o texto simples (fallback)
    el.textContent = el.dataset.text || el.textContent;
  }
}

// =====================================================
// ANIMAÇÕES DE ROLAGEM
// =====================================================
const animSelectors = [
  ".anim-fade-up",
  ".anim-slide-left",
  ".anim-slide-right",
  ".mask-reveal"
].join(", ");

const animElements = document.querySelectorAll(animSelectors);
const animObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        animObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
);
animElements.forEach((el) => animObserver.observe(el));

// =====================================================
// CENA CINEMATOGRÁFICA — MONTAGEM COM A ROLAGEM (GSAP)
// Cada seção é uma cena em camadas: arco, blur→foco,
// velocidades diferentes. Desce = monta, sobe = desmonta.
// Requer gsap + ScrollTrigger (assets/vendor/ locais).
// =====================================================
if (window.gsap && window.ScrollTrigger && !reduceMotion.matches && !leveMobile) {
  gsap.registerPlugin(ScrollTrigger);

  // ---------------------------------------------------
  // Helper: entrada em ARCO (nunca linha reta) com
  // blur → foco — o segredo anti-artificial
  // ---------------------------------------------------
  function flyIn(el, from, trigger, opts = {}) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger,
        start: opts.start || "top 85%",
        end: opts.end || "top 45%",
        scrub: opts.scrub != null ? opts.scrub : 0.7
      }
    });
    // Fase 1: aproximação constante (tangente do arco)
    tl.fromTo(el,
      { x: from.x, y: from.y, rotation: from.rot || 0, scale: from.scale || 1,
        opacity: 0, filter: "blur(8px)" },
      { x: from.x * 0.3, y: from.y * 0.85, rotation: (from.rot || 0) * 0.6,
        opacity: 0.9, filter: "blur(3px)", ease: "none", duration: 0.55 }
      // Fase 2: encaixe suave no lugar (curva final)
    ).to(el,
      { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, filter: "blur(0px)",
        ease: "power3.out", duration: 0.45 }
    );
    return tl;
  }

  // ---------------------------------------------------
  // FUNDO VIVO — gradientes fazem DRIFT com a rolagem
  // (cada um em velocidade/direção = profundidade)
  // ---------------------------------------------------
  const pageScroll = { trigger: document.body, start: "top top", end: "bottom bottom" };
  gsap.to(".gb-1", { y: 220, x: 80, ease: "none",
    scrollTrigger: { ...pageScroll, scrub: 1.6 } });
  gsap.to(".gb-2", { y: -260, x: -60, ease: "none",
    scrollTrigger: { ...pageScroll, scrub: 1.2 } });
  gsap.to(".gb-3", { y: -160, x: 40, ease: "none",
    scrollTrigger: { ...pageScroll, scrub: 2 } });
  // Grade desliza em direção OPosta = sensação de profundidade
  gsap.to(".bg-grid", { y: 160, ease: "none",
    scrollTrigger: { ...pageScroll, scrub: 1 } });
  // Textura também se move (bem lenta)
  gsap.to(".page-bg-texture", { y: 90, scale: 1.05, ease: "none",
    scrollTrigger: { ...pageScroll, scrub: 2.2 } });

  // Detalhes de código surgem e somem ao longo da página
  const bgChars = gsap.utils.toArray(".bg-chars span");
  bgChars.forEach((ch, i) => {
    const t0 = i * (0.62 / bgChars.length);
    const tl = gsap.timeline({
      scrollTrigger: { ...pageScroll, scrub: 0.7 }
    });
    tl.fromTo(ch, { opacity: 0, y: 24 },
      { opacity: 0.3, y: 0, duration: 0.16, ease: "none" }, t0)
      .to(ch, { opacity: 0, y: -24, duration: 0.16, ease: "none" }, t0 + 0.16);
  });

  // ---------------------------------------------------
  // HERO — palavra gigante: move-se DEVAGAR (fundo)
  // ---------------------------------------------------
  gsap.to(".hero-word span", {
    y: -70, scale: 1.08, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1.4 }
  });

  // ---------------------------------------------------
  // HERO — entrada da cena tech (ao carregar)
  // janela de código e frame de UI entram em arco + blur
  // (com intro ativa, espera a cortina abrir)
  // ---------------------------------------------------
  gsap.timeline({ delay: introAtivo ? 3.2 : 0.35 })
    .fromTo(".cw-1",
      { opacity: 0, x: -70, y: -50, rotation: -16, filter: "blur(12px)" },
      { opacity: 1, x: 0, y: 0, rotation: -5, filter: "blur(0px)",
        duration: 1.2, ease: "power3.out" })
    .fromTo(".uf-1",
      { opacity: 0, x: 70, y: 60, rotation: 16, filter: "blur(12px)" },
      { opacity: 1, x: 0, y: 0, rotation: 4, filter: "blur(0px)",
        duration: 1.2, ease: "power3.out" }, "-=0.85")
    .fromTo(".deco-wire",
      { opacity: 0 }, { opacity: 1, duration: 1, ease: "power2.out" }, "-=0.7");

  // ---------------------------------------------------
  // HERO — camadas com profundidade na rolagem
  // (velocidades diferentes = parallax cinematográfico)
  // ---------------------------------------------------
  gsap.to(".cw-1", { y: -240, x: -40, rotation: -12, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.5 } });
  gsap.to(".uf-1", { y: -160, x: 50, rotation: 10, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.9 } });
  gsap.to(".dr-1", { y: -130, x: 50, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 } });
  gsap.to(".dr-2", { y: -75, x: -35, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1.1 } });
  gsap.to(".dc-1", { y: -200, rotation: 120, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.4 } });
  gsap.to(".dc-2", { y: -100, rotation: -80, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.8 } });
  gsap.to(".df-1", { y: -150, x: 40, rotation: 6, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.9 } });
  gsap.to(".deco-wire", { y: -70, x: -30, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1.3 } });
  // Conteúdo do hero sai mais lento (camada da frente)
  gsap.to(".hero-inner", { y: 60, opacity: 0.25, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "40% top", end: "bottom top", scrub: 0.8 } });

  // ---------------------------------------------------
  // SERVIÇOS — a linha de conexão se DESENHA com a rolagem
  // ---------------------------------------------------
  const wirePath = document.querySelector(".wire-path");
  if (wirePath) {
    const wireLen = wirePath.getTotalLength();
    gsap.set(wirePath, { strokeDasharray: wireLen, strokeDashoffset: wireLen });
    gsap.to(wirePath, {
      strokeDashoffset: 0, ease: "none",
      scrollTrigger: {
        trigger: ".services-wire",
        start: "top 85%",
        end: "top 45%",
        scrub: 0.5
      }
    });
    // fromTo (não from): com CSS transition nos alvos, o from()
    // captura o valor final ERRADO (lê o computed já transicionado)
    // e o GSAP descarta a animação — elemento nunca aparece.
    gsap.fromTo(".wire-node",
      { scale: 0, transformOrigin: "center" },
      {
        scale: 1, transformOrigin: "center",
        ease: "back.out(2)", stagger: 0.1,
        scrollTrigger: {
          trigger: ".services-wire",
          start: "top 80%",
          end: "top 40%",
          scrub: 0.5
        }
      }
    );
  }

  // ---------------------------------------------------
  // SERVIÇOS — cards voam em arco de lados opostos
  // ---------------------------------------------------
  gsap.utils.toArray(".services-grid .card-slot").forEach((slot, i) => {
    flyIn(slot,
      { x: i % 2 === 0 ? -220 : 220, y: 110, rot: i % 2 === 0 ? -7 : 7 },
      ".services-grid",
      { start: "top 88%", end: "top 42%", scrub: 0.7 }
    );
  });

  // ---------------------------------------------------
  // PORTFÓLIO — cards entram espalhados em órbita
  // e montam a grade (curvas diferentes por card)
  // ---------------------------------------------------
  const flyFrom = [
    { x: -240, y: 170, rot: -12, scale: 0.92 },
    { x: 240, y: 190, rot: 12, scale: 0.92 },
    { x: -220, y: 220, rot: 10, scale: 0.9 },
    { x: 250, y: 240, rot: -10, scale: 0.9 }
  ];
  gsap.utils.toArray(".portfolio-grid .card-slot").forEach((slot, i) => {
    flyIn(slot, flyFrom[i % flyFrom.length], ".portfolio-grid",
      { start: "top 90%", end: "top 44%", scrub: 0.7 });
  });

  // ---------------------------------------------------
  // PROCESSO — passos sobem em cascata com foco de câmera
  // fromTo com estados explícitos: evita o "salto" do
  // filter: blur() terminando em "none".
  // ---------------------------------------------------
  gsap.fromTo(".process-step",
    { y: 70, opacity: 0, scale: 0.94, filter: "blur(6px)" },
    {
      y: 0, opacity: 1, scale: 1, filter: "blur(0px)",
      ease: "power3.out", stagger: 0.14,
      scrollTrigger: {
        trigger: ".process-grid",
        start: "top 88%",
        end: "top 44%",
        scrub: 0.6
      }
    }
  );

  // ---------------------------------------------------
  // SOBRE — blocos de valores entram em arco pela esquerda
  // ---------------------------------------------------
  gsap.utils.toArray(".value-item").forEach((item, i) => {
    flyIn(item, { x: -90, y: 30 + i * 8, rot: -2 }, ".values-list",
      { start: "top 88%", end: "top 55%", scrub: 0.5 });
  });

  // ---------------------------------------------------
  // CONTATO — cena final: lados opostos se encaixam
  // ---------------------------------------------------
  flyIn(".cta-info", { x: -140, y: 50, rot: -3 }, ".cta-grid",
    { start: "top 88%", end: "top 48%", scrub: 0.6 });
  flyIn(".contact-form", { x: 140, y: 60, rot: 3 }, ".cta-grid",
    { start: "top 88%", end: "top 48%", scrub: 0.6 });
    // fromTo (não from) — ver nota no .wire-node: com CSS
    // transition no alvo, o from() captura o fim errado e o
    // botão/link nunca ficariam visíveis.
    gsap.fromTo(".contact-link",
      { x: -50, opacity: 0, filter: "blur(5px)" },
      {
        x: 0, opacity: 1, filter: "blur(0px)",
        ease: "power3.out", stagger: 0.15,
        scrollTrigger: {
          trigger: ".contact-links",
          start: "top 92%",
          end: "top 62%",
          scrub: 0.5
        }
      }
    );
    gsap.fromTo(".contact-form .form-row, .contact-form .btn",
      { y: 34, opacity: 0, filter: "blur(4px)" },
      {
        y: 0, opacity: 1, filter: "blur(0px)",
        ease: "power3.out", stagger: 0.09,
        scrollTrigger: {
          trigger: ".contact-form",
          start: "top 90%",
          end: "top 58%",
          scrub: 0.5
        }
      }
    );

  // ---------------------------------------------------
  // IMAGENS — revelação em WIPE (esquerda → direita)
  // clip-path com scrub: monta ao descer, desmonta ao subir.
  // A cortina CSS (.mask-reveal::after) foi removida destes
  // elementos no index.html para não competir com o efeito.
  // ---------------------------------------------------
  gsap.utils.toArray(".about-image img, .portfolio-img img, .hero-img").forEach((img) => {
    gsap.fromTo(img,
      { clipPath: "inset(0 100% 0 0)" },
      {
        clipPath: "inset(0 0% 0 0)",
        ease: "none",
        scrollTrigger: {
          trigger: img,
          start: "top 90%",
          end: "top 48%",
          scrub: 0.6
        }
      }
    );
  });

  // ---------------------------------------------------
  // TÍTULOS — parallax tipográfico preso à rolagem
  // deslocamento lateral suave, sentido alternado por seção,
  // centralizado no momento em que o título está na tela.
  // ---------------------------------------------------
  const titulos = gsap.utils.toArray("section h2");
  titulos.forEach((h2, i) => {
    const dir = i % 2 === 0 ? 1 : -1; // sentido alternado
    // xPercent mantém a proporção em qualquer largura de tela
    // (≈ 42px de curso em desktop, bem menos no mobile)
    gsap.fromTo(h2,
      { xPercent: -3.5 * dir },
      {
        xPercent: 3.5 * dir,
        ease: "none",
        scrollTrigger: {
          trigger: h2,
          start: "top bottom",
          end: "bottom top",
          scrub: 1
        }
      }
    );
  });
  // Os eyebrows correm em velocidade/oposta = profundidade
  gsap.utils.toArray(".eyebrow").forEach((eb, i) => {
    const dir = i % 2 === 0 ? -1 : 1;
    gsap.fromTo(eb,
      { x: -14 * dir },
      {
        x: 14 * dir,
        ease: "none",
        scrollTrigger: {
          trigger: eb,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.4
        }
      }
    );
  });

  // ---------------------------------------------------
  // RODAPÉ — "esticada" no fim da rolagem com mola
  // Últimos pixels da página: puxa para baixo e assenta
  // com elastic.out. Sutil, sem quebrar o layout.
  // ---------------------------------------------------
  gsap.fromTo(".footer",
    { y: 46 },
    {
      y: 0,
      ease: "elastic.out(1, 0.5)",
      scrollTrigger: {
        trigger: ".footer",
        start: "top bottom",
        end: "bottom bottom",
        scrub: 0.6
      }
    }
  );

  // Recalcula os triggers após o carregamento (imagens)
  window.addEventListener("load", () => ScrollTrigger.refresh());
} else if (reduceMotion.matches) {
  // Movimento reduzido: garante que tudo fique visível
  document.querySelectorAll(
    ".card-slot, .process-step, .value-item, .cta-info, .contact-link, .contact-form, .cw-1, .uf-1, .deco-wire"
  ).forEach((el) => { el.style.opacity = "1"; el.style.transform = "none"; el.style.filter = "none"; });
}

// =====================================================
// INTRO CINEMATOGRÁFICA (Tarefa 7)
// 1) logo aparece → 2) desmonta (letras separam) →
// 3) "B.V. NEXUS" se monta → 4) cortina abre →
// 5) remove do DOM, libera scroll e recalcula os triggers.
// Com movimento reduzido (ou sem GSAP) entra direto.
// =====================================================
const introEl = document.getElementById("intro");

function finalizarIntro() {
  if (!introEl || !introEl.isConnected) return;
  introEl.remove();
  if (introAtivo) {
    // Libera o scroll e o loader (que estava escondido por baixo da intro)
    document.documentElement.classList.remove("intro-active");
    if (loader) loader.classList.add("done");
    revelarTitulo(); // a digitação começa junto com a abertura da cortina
  }
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}

if (introEl) {
  if (reduceMotion.matches || !window.gsap || leveMobile) {
    finalizarIntro();
  } else {
    const introWord = document.getElementById("introWord");
    const introMark = document.getElementById("introMark");
    const introSkip = document.getElementById("introSkip");
    const introHint = document.querySelector(".intro-hint");

    // Divide o wordmark em letras (mantém o texto legível para SEO/leitores)
    const textoOriginal = introWord.textContent.trim();
    introWord.textContent = "";
    const letras = [];
    for (let i = 0; i < textoOriginal.length; i++) {
      const ch = textoOriginal.charAt(i);
      const span = document.createElement("span");
      span.className = "intro-char" + (i >= 5 ? " is-accent" : ""); // "NEXUS" em destaque
      if (ch === " ") {
        span.classList.add("intro-space");
        span.innerHTML = "&nbsp;";
      } else {
        span.textContent = ch;
      }
      introWord.appendChild(span);
      letras.push(span);
    }

    const rnd = (a, b) => gsap.utils.random(a, b, 1);
    const tl = gsap.timeline({ onComplete: finalizarIntro });

    // [0s] PRIMEIRO só a B.V. aparece (fade + scale 0.9 → 1)
    tl.fromTo(introMark,
      { opacity: 0, scale: 0.9, filter: "blur(6px)" },
      { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.9, ease: "power2.out" }, 0);
    tl.to(introSkip, { opacity: 1, duration: 0.4, ease: "power2.out" }, 0.7);

    // [~1.1s] DESMONTAGEM: a logo se desfaz (separa, gira e sai com blur)
    tl.to(introMark,
      { scale: 0.6, rotation: -25, opacity: 0, filter: "blur(12px)", duration: 0.6, ease: "power2.in" }, 1.1);

    // [~1.65s] CRIAÇÃO DO NOME: letras voam de direções diferentes
    // e se montam no "B.V. NEXUS" (como se viessem da logo)
    tl.fromTo(letras,
      {
        x: () => rnd(-320, 320),
        y: () => rnd(-210, 210),
        rotation: () => rnd(-130, 130),
        opacity: 0, filter: "blur(12px)"
      },
      {
        x: 0, y: 0, rotation: 0, opacity: 1, filter: "blur(0px)",
        duration: 0.8, ease: "back.out(1.7)",
        stagger: { each: 0.045, from: "random" },
        immediateRender: false // não aplica o "from" antes da hora
      }, 1.65);
    // A marca volta ao lado do nome (composição final)
    tl.fromTo(introMark,
      { scale: 0.7, rotation: 20, opacity: 0, filter: "blur(9px)" },
      {
        scale: 1, rotation: 0, opacity: 1, filter: "blur(0px)",
        duration: 0.6, ease: "back.out(1.6)", immediateRender: false
      }, 2.0);
    if (introHint) {
      tl.to(introHint, { opacity: 1, duration: 0.5, ease: "power2.out" }, 2.35);
    }

    // [~2.55s] a cortina abre (o overlay recolhe para cima)
    tl.to(introEl, { clipPath: "inset(0 0 100% 0)", duration: 0.6, ease: "power3.inOut" }, 2.55);

    // Botão "Pular": finaliza imediatamente
    introSkip.addEventListener("click", () => {
      tl.kill();
      gsap.to(introEl, { opacity: 0, duration: 0.3, ease: "power2.out", onComplete: finalizarIntro });
    });

    // Rede de segurança: nunca deixa a página bloqueada
    setTimeout(() => { if (introEl.isConnected) finalizarIntro(); }, 9000);
  }
}

// =====================================================
// TEXTOS QUE DECIFRAM (Tarefa 2)
// Cada letra passa por símbolos aleatórios antes de virar
// a letra final, da esquerda para a direita.
// Aplicado APENAS em .eyebrow, nos h2 das seções e no
// .badge do hero — nunca em parágrafos.
// =====================================================
const SIMBOLOS_DECIFRAR = "#@$%&*!?<>/\\";
const alvosDecifrar = document.querySelectorAll(".eyebrow, section h2, .badge");

function decifrar(el) {
  const original = el.dataset.text || el.textContent;
  el.dataset.text = original; // preserva o texto original (SEO/acessibilidade)

  // Movimento reduzido ou celular: texto direto, sem embaralhar
  if (reduceMotion.matches || leveMobile) {
    el.textContent = original;
    return;
  }

  // Um span por caractere (espaços comuns continuam permitindo quebra de linha)
  const chars = [];
  el.textContent = "";
  for (let i = 0; i < original.length; i++) {
    const ch = original.charAt(i);
    const span = document.createElement("span");
    span.className = "dec-char";
    if (ch === " ") {
      span.className += " dec-space";
      span.textContent = " ";
    } else {
      span.textContent = ch;
    }
    el.appendChild(span);
    chars.push({
      span: span,
      alvo: ch,
      alfa: /[a-zA-Z0-9À-ÿ]/.test(ch) // só letras/números embaralham
    });
  }

  const atrasoPorChar = 70; // ms entre cada letra (resolve da esquerda p/ direita)
  const duracaoChar = 520;  // ms que cada letra passa pelos símbolos
  const inicio = performance.now();

  function passo(agora) {
    const decorrido = agora - inicio;
    let resolvidos = 0;

    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      const t = decorrido - i * atrasoPorChar;
      if (t < 0) continue;
      if (t >= duracaoChar || !c.alfa) {
        if (c.span.textContent !== c.alvo) c.span.textContent = c.alvo;
        resolvidos++;
      } else {
        c.span.textContent = SIMBOLOS_DECIFRAR.charAt(
          Math.floor(Math.random() * SIMBOLOS_DECIFRAR.length)
        );
      }
    }

    if (resolvidos < chars.length) {
      requestAnimationFrame(passo);
    } else {
      el.textContent = original; // restaura o HTML limpo ao terminar
    }
  }
  requestAnimationFrame(passo);
}

// Dispara UMA vez por elemento, quando ele entra na viewport
const decifrarObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        decifrarObserver.unobserve(entry.target);
        decifrar(entry.target);
      }
    });
  },
  { threshold: 0.55 }
);
alvosDecifrar.forEach((el) => {
  el.dataset.text = el.textContent; // guarda o texto original antes de observar
  decifrarObserver.observe(el);
});

// =====================================================
// PARALLAX DO MOUSE NO HERO
// Conflito resolvido: .hero-content e .hero-visual têm a
// entrada CSS .anim-fade-up, que usa a MESMA propriedade
// (transform). Regras:
//  1) enquanto a entrada não termina, o parallax NÃO
//     escreve (evita o "pulo" durante a entrada);
//  2) quando termina, a classe é removida — o transform
//     passa a ser só do parallax e o transition de 0.7s
//     para de atrasar a resposta do mouse.
// =====================================================
const mouseParallaxEls = document.querySelectorAll("[data-mouse-parallax]");

if (!reduceMotion.matches) {
  mouseParallaxEls.forEach((el) => {
    el.__parallaxLiberado = false;

    const liberar = () => {
      if (el.__parallaxLiberado) return;
      el.__parallaxLiberado = true;
      el.classList.remove("anim-fade-up");
      el.style.transform = ""; // devolve o transform ao parallax
    };

    // Só reage ao TRANSFORM do próprio elemento
    // (transitionend de filhos sobe por bubbling)
    el.addEventListener("transitionend", (ev) => {
      if (ev.target === el && ev.propertyName === "transform") liberar();
    });
    // Rede de segurança caso a transição não dispare
    setTimeout(liberar, 2500);
  });

  document.addEventListener("mousemove", (e) => {
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    const deltaX = (e.clientX - centerX) / centerX;
    const deltaY = (e.clientY - centerY) / centerY;

    mouseParallaxEls.forEach((el) => {
      if (!el.__parallaxLiberado) return; // ainda na entrada CSS
      const speed = parseFloat(el.getAttribute("data-mouse-parallax")) || 0.02;
      const moveX = deltaX * speed * 100;
      const moveY = deltaY * speed * 100;
      el.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
  });
}

// =====================================================
// LUZ DO HERO + PARALLAX DAS CAMADAS (Tarefa 9)
// - foco de luz (radial-gradient) seguindo o cursor nas
//   variáveis CSS --mx / --my, suavizadas com gsap.quickTo;
// - os WRAPPERS .hero-word e .hero-deco reagem ao mouse.
//   O movimento é aplicado nos wrappers (e não nos filhos)
//   para não brigar com as animações de rolagem do GSAP.
// =====================================================
const heroEl = document.querySelector(".hero");
const heroLight = document.getElementById("heroLight");
const heroWordLayer = document.querySelector(".hero-word");
const heroDecoLayer = document.querySelector(".hero-deco");

if (heroEl && heroLight && !reduceMotion.matches) {
  // --- Estado da luz (suavizado pelo GSAP) ---
  const luz = { x: heroEl.clientWidth / 2, y: heroEl.clientHeight * 0.42 };
  let mxAplicado = "", myAplicado = "";
  const aplicarLuz = () => {
    // Só escreve quando o valor muda (evita recálculo de estilo à toa)
    const mx = luz.x.toFixed(1) + "px";
    const my = luz.y.toFixed(1) + "px";
    if (mx !== mxAplicado) {
      heroLight.style.setProperty("--mx", mx);
      mxAplicado = mx;
    }
    if (my !== myAplicado) {
      heroLight.style.setProperty("--my", my);
      myAplicado = my;
    }
  };

  let moverLuzX = null;
  let moverLuzY = null;
  let moverWordX = null, moverWordY = null;
  let moverDecoX = null, moverDecoY = null;

  if (window.gsap) {
    try {
      // quickTo = tweens reutilizáveis (sem criar um tween novo por frame)
      moverLuzX = gsap.quickTo(luz, "x", { duration: 0.5, ease: "power3.out" });
      moverLuzY = gsap.quickTo(luz, "y", { duration: 0.5, ease: "power3.out" });
      if (moverLuzX.tween && moverLuzY.tween) {
        moverLuzX.tween.eventCallback("onUpdate", aplicarLuz);
        moverLuzY.tween.eventCallback("onUpdate", aplicarLuz);
      } else {
        moverLuzX = moverLuzY = null; // fallback: aplica direto
      }

      if (heroWordLayer) {
        moverWordX = gsap.quickTo(heroWordLayer, "x", { duration: 0.9, ease: "power3.out" });
        moverWordY = gsap.quickTo(heroWordLayer, "y", { duration: 0.9, ease: "power3.out" });
      }
      if (heroDecoLayer) {
        moverDecoX = gsap.quickTo(heroDecoLayer, "x", { duration: 0.7, ease: "power3.out" });
        moverDecoY = gsap.quickTo(heroDecoLayer, "y", { duration: 0.7, ease: "power3.out" });
      }
    } catch (err) {
      moverLuzX = moverLuzY = null;
      moverWordX = moverWordY = moverDecoX = moverDecoY = null;
    }
  }

  heroEl.addEventListener("mousemove", (e) => {
    const rect = heroEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Luz: --mx / --my
    if (moverLuzX && moverLuzY) {
      moverLuzX(x);
      moverLuzY(y);
      // Garante a aplicação do valor mesmo se o onUpdate não disparar
      requestAnimationFrame(aplicarLuz);
    } else {
      luz.x = x;
      luz.y = y;
      aplicarLuz();
    }

    // Camadas decorativas: deslocamento sutil (~10–16px)
    const dx = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
    const dy = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
    if (moverWordX) { moverWordX(dx * 14); moverWordY(dy * 10); }
    if (moverDecoX) { moverDecoX(dx * -10); moverDecoY(dy * -8); }
  });

  heroEl.addEventListener("mouseleave", () => {
    if (moverWordX) { moverWordX(0); moverWordY(0); }
    if (moverDecoX) { moverDecoX(0); moverDecoY(0); }
  });
}

// =====================================================
// TILT 3D NOS CARDS
// O tilt acontece no filho (.portfolio-card / .service-card);
// o GSAP anima o pai (.card-slot) — não há conflito.
// Nos cards de portfólio o ângulo e a elevação são maiores
// (profundidade 3D da Tarefa 4) e a sombra cresce com o mouse.
// =====================================================
const tiltCards = document.querySelectorAll(".tilt-card");

tiltCards.forEach((card) => {
  // Movimento reduzido ou toque: mantém a inclinação base do CSS
  if (reduceMotion.matches || leveMobile) return;

  // Base de cada tipo de card (usada também ao retirar o mouse)
  const profundo = card.classList.contains("portfolio-card");
  const base = profundo
    ? "perspective(900px) rotateX(2deg) rotateY(-2deg)" // inclinação leve base
    : "perspective(800px) rotateX(0deg) rotateY(0deg)";
  const angulo = profundo ? 9 : 5;   // até ~9° nos cards de portfólio
  const elevacao = profundo ? 14 : 4; // px de "puxada" para a frente

  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -angulo;
    const rotateY = ((x - centerX) / centerX) * angulo;
    // Elevação: translateZ nos cards profundos, leve "subida" nos demais
    const elev = profundo ? `translateZ(${elevacao}px)` : "translateY(-4px)";
    card.style.transform =
      `perspective(${profundo ? 900 : 800}px) ` +
      `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) ` +
      elev;

    if (profundo) {
      // Sombra que cresce conforme o card se inclina
      const forca = Math.min(
        1,
        Math.max(Math.abs(rotateX), Math.abs(rotateY)) / angulo
      );
      const alpha = (0.55 + forca * 0.25).toFixed(2);
      const blur = Math.round(40 + forca * 30);
      const yoff = Math.round(18 + forca * 14);
      card.style.boxShadow =
        `0 ${yoff}px ${blur}px -14px rgba(2, 6, 23, ${alpha})`;
    }
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = base;
    if (profundo) card.style.boxShadow = ""; // volta ao CSS (claro/escuro)
  });
});

// =====================================================
// GLOW NOS CARDS (acompanha o mouse)
// =====================================================
const glowCards = document.querySelectorAll(".glow-card");

glowCards.forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty("--mouse-x", x + "px");
    card.style.setProperty("--mouse-y", y + "px");
  });
});

// =====================================================
// BOTÕES MAGNÉTICOS
// =====================================================
const magneticEls = document.querySelectorAll(".magnetic");

magneticEls.forEach((el) => {
  el.addEventListener("mousemove", (e) => {
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    el.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
  });

  el.addEventListener("mouseleave", () => {
    el.style.transform = "translate(0, 0)";
  });
});

// =====================================================
// LINHA DO TEMPO (PROCESSO)
// =====================================================
const timelineProgress = document.getElementById("timelineProgress");
const processSection = document.getElementById("processo");

function updateTimeline() {
  if (!timelineProgress || !processSection) return;
  const rect = processSection.getBoundingClientRect();
  const windowHeight = window.innerHeight;
  // Calcula quanto da seção já foi rolada
  const start = windowHeight * 0.8;
  const end = -rect.height * 0.3;
  const progress = Math.min(Math.max((start - rect.top) / (start - end), 0), 1);
  timelineProgress.style.width = progress * 100 + "%";
}
window.addEventListener("scroll", () => requestAnimationFrame(updateTimeline), { passive: true });
updateTimeline();

// =====================================================
// CONTADORES ANIMADOS
// =====================================================
const counters = document.querySelectorAll("[data-count]");
const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.5 }
);
counters.forEach((el) => counterObserver.observe(el));

function animateCounter(el) {
  const target = parseInt(el.getAttribute("data-count"), 10);
  const duration = 1800;
  const start = performance.now();

  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(target * eased);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// =====================================================
// FORMULÁRIO DE CONTATO
// =====================================================
const contactForm = document.getElementById("contactForm");
const formNote = document.getElementById("formNote");

// ---------------------------------------------------
// CONFIRMAÇÃO DE ENVIO — ✓ que se desenha (Tarefa 3)
// ---------------------------------------------------
const sendToast = document.getElementById("sendToast");
const toastClose = document.getElementById("toastClose");
const toastCircle = sendToast ? sendToast.querySelector(".toast-circle") : null;
const toastCheck = sendToast ? sendToast.querySelector(".toast-check") : null;
let toastTimer = null;

function comprimentoCaminho(el, reserva) {
  try {
    return typeof el.getTotalLength === "function" ? el.getTotalLength() : reserva;
  } catch (err) {
    return reserva; // fallback: perímetro aproximado
  }
}

function esconderToast() {
  if (!sendToast || sendToast.hidden) return;
  clearTimeout(toastTimer);
  if (window.gsap && !reduceMotion.matches) {
    gsap.killTweensOf(sendToast); // cancela uma eventual animação de entrada
    gsap.to(sendToast, {
      opacity: 0, y: 20, duration: 0.3, ease: "power2.in",
      onComplete: () => {
        sendToast.hidden = true;
        gsap.set(sendToast, { clearProps: "all" });
      }
    });
  } else {
    sendToast.hidden = true;
    sendToast.style.opacity = "0";
    sendToast.style.transform = "translateY(20px)";
  }
}

function mostrarToast() {
  if (!sendToast) return;
  sendToast.hidden = false;

  if (window.gsap && !reduceMotion.matches) {
    // Traços do SVG escondidos, depois desenhados
    const lenCirculo = comprimentoCaminho(toastCircle, 2 * Math.PI * 23);
    const lenCheck = comprimentoCaminho(toastCheck, 40);
    gsap.killTweensOf(sendToast); // reenvio rápido não duplica a animação
    gsap.set(sendToast, { opacity: 0, y: 24 });
    gsap.set(toastCircle, { strokeDasharray: lenCirculo, strokeDashoffset: lenCirculo });
    gsap.set(toastCheck, { strokeDasharray: lenCheck, strokeDashoffset: lenCheck });

    gsap.timeline()
      .to(sendToast, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" })
      .to(toastCircle, { strokeDashoffset: 0, duration: 0.6, ease: "power2.out" }, 0.1)
      .to(toastCheck, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, 0.5);
  } else {
    // Movimento reduzido / sem GSAP: apenas aparece
    sendToast.style.opacity = "1";
    sendToast.style.transform = "none";
  }

  clearTimeout(toastTimer);
  toastTimer = setTimeout(esconderToast, 4000); // some sozinho
}

if (toastClose) toastClose.addEventListener("click", esconderToast);

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const message = document.getElementById("message").value.trim();

  const subject = encodeURIComponent(`Contato pelo site — ${name}`);
  const body = encodeURIComponent(`Nome: ${name}\nE-mail: ${email}\n\nMensagem:\n${message}`);

  // Confirmação aparece ao mesmo tempo que o e-mail é aberto
  mostrarToast();

  window.location.href = `mailto:skincare.vip87@gmail.com?subject=${subject}&body=${body}`;

  formNote.hidden = false;
  formNote.textContent = "Abrindo seu aplicativo de e-mail. Se não abrir, entre em contato pelo WhatsApp.";
  contactForm.reset();
});

// =====================================================
// ANO NO RODAPÉ
// =====================================================
document.getElementById("year").textContent = new Date().getFullYear();
