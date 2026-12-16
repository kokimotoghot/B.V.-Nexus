/* B.V. Nexus — interações da landing page */

// ---------- Navbar: fundo ao rolar ----------
const navbar = document.getElementById("navbar");
window.addEventListener("scroll", () => {
  navbar.classList.toggle("scrolled", window.scrollY > 20);
});

// ---------- Menu mobile ----------
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

navToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  navToggle.classList.toggle("open");
});

// Fecha o menu ao clicar em um link
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.classList.remove("open");
  });
});

// ---------- Animação ao rolar (reveal) ----------
const revealElements = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
revealElements.forEach((el) => revealObserver.observe(el));

// ---------- Formulário de contato ----------
const contactForm = document.getElementById("contactForm");
const formNote = document.getElementById("formNote");

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const message = document.getElementById("message").value.trim();

  // Monta o corpo do e-mail
  const subject = encodeURIComponent(`Contato pelo site — ${name}`);
  const body = encodeURIComponent(
    `Nome: ${name}\nE-mail: ${email}\n\nMensagem:\n${message}`
  );

  // Abre o e-mail do usuário
  window.location.href = `mailto:skincare.vip87@gmail.com?subject=${subject}&body=${body}`;

  formNote.hidden = false;
  formNote.textContent = "Abrindo seu aplicativo de e-mail... Se não abrir, fale conosco pelo WhatsApp!";
  contactForm.reset();
});

// ---------- Ano atual no rodapé ----------
document.getElementById("year").textContent = new Date().getFullYear();
