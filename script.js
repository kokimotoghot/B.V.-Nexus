/* =====================================================
   B.V. Nexus — Animações de rolagem e interações
   ===================================================== */

// ---------- Navbar: fundo ao rolar ----------
const navbar = document.getElementById("navbar");
window.addEventListener("scroll", () => {
  navbar.classList.toggle("scrolled", window.scrollY > 20);
});

// ---------- Barra de progresso de rolagem ----------
const scrollProgress = document.getElementById("scrollProgress");
window.addEventListener("scroll", () => {
  const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
  const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  const progress = (scrollTop / scrollHeight) * 100;
  scrollProgress.style.width = progress + "%";
});

// ---------- Menu mobile ----------
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

navToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  navToggle.classList.toggle("open");
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.classList.remove("open");
  });
});

// ---------- IntersectionObserver: ativa animações ao entrar na tela ----------
const animElements = document.querySelectorAll(
  ".anim-fade-up, .anim-slide-down, .anim-slide-left, .anim-slide-right, .anim-scale-in, .anim-rotate-in, .anim-word-reveal"
);

const animObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        animObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);

animElements.forEach((el) => animObserver.observe(el));

// ---------- Contadores animados ----------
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
  const duration = 2000;
  const start = performance.now();

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Easing out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(target * eased);
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  requestAnimationFrame(update);
}

// ---------- Parallax: elementos se movem em velocidades diferentes ----------
const parallaxElements = document.querySelectorAll(".anim-parallax");

function updateParallax() {
  const scrollY = window.scrollY;
  parallaxElements.forEach((el) => {
    const speed = parseFloat(el.getAttribute("data-speed")) || 0.05;
    const rect = el.getBoundingClientRect();
    const elementCenter = rect.top + rect.height / 2;
    const viewportCenter = window.innerHeight / 2;
    const offset = (elementCenter - viewportCenter) * speed;
    el.style.transform = `translateY(${offset}px)`;
  });
}

window.addEventListener("scroll", () => {
  requestAnimationFrame(updateParallax);
});
updateParallax();

// ---------- Tilt 3D nos cards (mouse move) ----------
const tiltCards = document.querySelectorAll(".tilt-card");

tiltCards.forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;
    card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "perspective(800px) rotateX(0) rotateY(0) translateY(0)";
  });
});

// ---------- Partículas flutuantes no hero ----------
function createParticles() {
  const container = document.getElementById("particles");
  if (!container) return;
  const count = 30;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    p.classList.add("particle");
    p.style.left = Math.random() * 100 + "%";
    p.style.width = p.style.height = Math.random() * 4 + 2 + "px";
    p.style.animationDuration = Math.random() * 15 + 10 + "s";
    p.style.animationDelay = Math.random() * 15 + "s";
    p.style.opacity = Math.random() * 0.5 + 0.1;
    container.appendChild(p);
  }
}
createParticles();

// ---------- Formulário de contato ----------
const contactForm = document.getElementById("contactForm");
const formNote = document.getElementById("formNote");

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const message = document.getElementById("message").value.trim();

  const subject = encodeURIComponent(`Contato pelo site — ${name}`);
  const body = encodeURIComponent(
    `Nome: ${name}\nE-mail: ${email}\n\nMensagem:\n${message}`
  );

  window.location.href = `mailto:skincare.vip87@gmail.com?subject=${subject}&body=${body}`;

  formNote.hidden = false;
  formNote.textContent = "Abrindo seu aplicativo de e-mail... Se não abrir, fale conosco pelo WhatsApp!";
  contactForm.reset();
});

// ---------- Ano atual no rodapé ----------
document.getElementById("year").textContent = new Date().getFullYear();
