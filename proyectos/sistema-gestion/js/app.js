/* =====================================================================
   app.js · Arranque, menú y selector de periodo.
   Navegación por "hash" (#panel, #compras, ...) para que funcione
   abriendo index.html directamente y también en GitHub Pages.
   ===================================================================== */
(function () {
  "use strict";

  const ORDEN = ["panel", "administracion", "finanzas", "compras", "almacen", "operaciones", "indicadores", "reportes"];
  let periodo = "T1";

  function contexto() {
    const [ini, fin] = window.Calc.PERIODOS[periodo];
    return { D: window.Estado.D, periodo, ini, fin, nombre: window.Calc.NOMBRE_PERIODO[periodo], corte: window.Calc.FECHA_CORTE };
  }

  function moduloActual() {
    const h = (location.hash || "#panel").slice(1).split("/")[0];
    return ORDEN.indexOf(h) >= 0 ? h : "panel";
  }

  function refrescar() {
    const id = moduloActual();
    const mod = window.Modulos[id];
    document.querySelectorAll(".menu a").forEach(a => a.classList.toggle("activo", a.dataset.mod === id));
    // En celular el menú es horizontal: se desplaza para que se vea el módulo activo
    const activo = document.querySelector(".menu a.activo"), menu = document.querySelector(".menu");
    if (activo && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = activo.offsetLeft - menu.offsetLeft - 16;
    document.getElementById("titulo-modulo").textContent = mod.titulo;
    document.getElementById("miga").textContent = String(ORDEN.indexOf(id) + 1).padStart(2, "0") + " · " + mod.miga;
    document.title = mod.titulo + " · Mango Norte S.A.C. (empresa ficticia)";
    const vista = document.getElementById("vista");
    try {
      vista.innerHTML = "";
      mod.render(vista, contexto());
    } catch (err) {
      // Si un módulo falla, se muestra el error en vez de dejar la pantalla en blanco
      console.error(err);
      vista.innerHTML = '<div class="bloque"><h2>No se pudo mostrar este módulo</h2><p class="nota">' + window.UI.esc(err.message) +
        '</p><p class="nota">Prueba con «Restablecer datos de ejemplo» en el menú.</p></div>';
    }
  }

  function iniciar() {
    const sel = document.getElementById("sel-periodo");
    sel.value = periodo;
    sel.addEventListener("change", () => { periodo = sel.value; refrescar(); });
    window.addEventListener("hashchange", () => { refrescar(); window.scrollTo(0, 0); });
    document.getElementById("btn-restablecer").addEventListener("click", () => {
      window.UI.confirmar("Restablecer datos de ejemplo",
        "Se borrarán los cambios que hiciste en este navegador y se cargarán otra vez los datos simulados originales. ¿Continuar?",
        () => { window.Estado.restablecer(); return "Datos de ejemplo restablecidos."; }, "Sí, restablecer");
    });
    if (!window.Estado.persistente) {
      window.UI.aviso("Este navegador no permite guardar datos: los cambios se perderán al cerrar la página.", true);
    }
    refrescar();
  }

  window.App = { refrescar, contexto, irA: id => { location.hash = id; } };
  document.addEventListener("DOMContentLoaded", iniciar);
})();
