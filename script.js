const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const welcomeScreen = document.querySelector("#welcome-screen");
const siteContent = document.querySelector("#site-content");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// Portada automatica: muestra el logo y despues de unos segundos
// toda la pantalla se agranda hasta dejar ver la pagina principal
function startIntro() {
  if (!welcomeScreen) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const waitTime = reduceMotion ? 800 : 1800; // tiempo que se ve el logo
  const zoomTime = reduceMotion ? 50 : 1300;  // duracion del agrandamiento

  window.setTimeout(() => {
    welcomeScreen.classList.add("is-zooming");
    siteContent.removeAttribute("inert");
    siteContent.removeAttribute("aria-hidden");
    document.body.classList.remove("intro-active");

    window.setTimeout(() => {
      welcomeScreen.remove();
      document.querySelector("#inicio h1").focus({ preventScroll: true });
    }, zoomTime);
  }, waitTime);
}

// Esperar a que carguen las fuentes para medir bien el logo
(document.fonts ? document.fonts.ready : Promise.resolve()).then(startIntro);

const copyButton = document.querySelector(".copy-button");

copyButton.addEventListener("click", async () => {
  const email = copyButton.dataset.email;
  const label = copyButton.querySelector("span");

  try {
    await navigator.clipboard.writeText(email);
    label.textContent = "Correo copiado";
  } catch {
    window.location.href = `mailto:${email}`;
  }

  window.setTimeout(() => {
    label.textContent = "Copiar correo";
  }, 2000);
});

document.querySelector("#year").textContent = new Date().getFullYear();
