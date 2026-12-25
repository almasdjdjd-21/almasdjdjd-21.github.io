/* =====================================================================
   ui.js · Piezas de pantalla reutilizables.
   Formatos, tablas con búsqueda y filtros, formularios con validación,
   ventanas, avisos, barras en SVG y descarga en CSV.
   ===================================================================== */
(function () {
  "use strict";

  // ---------------------------------------------------------------
  // Formatos (Perú: S/ y fechas dd/mm/aaaa)
  // ---------------------------------------------------------------
  const nfMoneda = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nfNum = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function soles(x) { return x == null ? "—" : (x < 0 ? "−S/ " : "S/ ") + nfMoneda.format(Math.abs(x)); }
  function num(x) { return x == null ? "—" : (x < 0 ? "−" : "") + nfNum.format(Math.abs(x)); }
  function pct(x) { return x == null ? "—" : nfNum.format(x) + " %"; }
  function fecha(iso) { return iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "—"; }

  /** Color de la etiqueta según el estado. */
  const COLORES = {
    "Completada": "verde", "Terminada": "verde", "Recibida": "verde", "Atendida": "verde", "Archivado": "gris", "Anulada": "gris", "Anulado": "gris", "Normal": "verde", "Cumple": "verde",
    "En proceso": "azul", "Emitida": "azul", "Aprobada": "azul", "Registrado": "azul", "Cerca del mínimo": "amarillo",
    "Pendiente": "amarillo", "Programada": "amarillo", "En revisión": "rosa", "Bajo mínimo": "rojo",
    "Rechazada": "rojo", "Vencida": "rojo", "Retrasada": "rojo", "Agotado": "rojo", "No cumple": "rojo",
    "Ingreso": "verde", "Gasto": "rosa", "Entrada": "verde", "Salida": "rosa",
    "Alta": "rojo", "Media": "amarillo", "Baja": "gris",
    "Referencia": "gris", "A tiempo": "verde", "En plazo": "azul", "Llegó tarde": "amarillo", "Fuera de plazo": "amarillo",
  };
  function tag(texto) { return '<span class="tag ' + (COLORES[texto] || "") + '">' + esc(texto) + "</span>"; }

  function avance(porc, invertido) {
    const v = Math.max(0, Math.min(porc, 100));
    let clase = "";
    if (invertido) clase = porc > 100 ? "alto" : porc > 95 ? "medio" : "";
    else clase = porc < 70 ? "alto" : porc < 90 ? "medio" : "";
    return '<div class="avance ' + clase + '" title="' + pct(porc) + '"><i style="width:' + v + '%"></i></div>';
  }

  function kpi(titulo, valor, nota, clase) {
    return '<article class="kpi ' + (clase || "") + '"><small>' + esc(titulo) + "</small><strong>" + valor + "</strong>" +
      (nota ? "<em>" + nota + "</em>" : "") + "</article>";
  }

  // ---------------------------------------------------------------
  // Avisos breves
  // ---------------------------------------------------------------
  let tToast = null;
  function aviso(msg, esError) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.className = "aviso-toast" + (esError ? " error" : "");
    t.hidden = false;
    clearTimeout(tToast);
    tToast = setTimeout(() => { t.hidden = true; }, esError ? 6000 : 3500);
  }

  // ---------------------------------------------------------------
  // Ventana (modal)
  // ---------------------------------------------------------------
  let ultimoFoco = null;
  function abrirModal(titulo, html) {
    ultimoFoco = document.activeElement;
    document.getElementById("modal-titulo").textContent = titulo;
    document.getElementById("modal-cuerpo").innerHTML = html;
    const m = document.getElementById("modal");
    m.hidden = false;
    const primero = m.querySelector("input, select, textarea, button:not(.modal-x)");
    if (primero) primero.focus();
    return document.getElementById("modal-cuerpo");
  }
  function cerrarModal() {
    document.getElementById("modal").hidden = true;
    document.getElementById("modal-cuerpo").innerHTML = "";
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }
  document.addEventListener("click", e => {
    if (e.target.matches("[data-cerrar]") || e.target.id === "modal") cerrarModal();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !document.getElementById("modal").hidden) cerrarModal();
  });

  // ---------------------------------------------------------------
  // Formularios con validación
  // campos: [{nombre, etiqueta, tipo, opciones:[[valor,texto]], requerido,
  //           min, max, paso, ayuda, valor, ancho}]
  // validar(valores) -> {campo: "mensaje"}  (validación en pantalla)
  // guardar(valores) -> lanza Error si la regla de negocio no se cumple
  // ---------------------------------------------------------------
  function formulario(cfg) {
    const campos = cfg.campos.map(c => {
      const id = "f-" + c.nombre;
      const req = c.requerido ? " required" : "";
      const val = c.valor == null ? "" : c.valor;
      let control = "";
      if (c.tipo === "select") {
        control = '<select id="' + id + '" name="' + c.nombre + '"' + req + ">" +
          (c.vacio === false ? "" : '<option value="">— Elegir —</option>') +
          c.opciones.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") +
          "</select>";
      } else if (c.tipo === "textarea") {
        control = '<textarea id="' + id + '" name="' + c.nombre + '" rows="2"' + req + ">" + esc(val) + "</textarea>";
      } else {
        const extra = (c.min != null ? ' min="' + c.min + '"' : "") + (c.max != null ? ' max="' + c.max + '"' : "") +
          (c.paso != null ? ' step="' + c.paso + '"' : "") + (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : "");
        control = '<input id="' + id + '" name="' + c.nombre + '" type="' + (c.tipo || "text") + '" value="' + esc(val) + '"' + req + extra + ">";
      }
      return '<div class="campo' + (c.ancho ? " ancho" : "") + '" data-campo="' + c.nombre + '">' +
        '<label for="' + id + '">' + esc(c.etiqueta) + (c.requerido ? " *" : "") + "</label>" + control +
        (c.ayuda ? '<span class="ayuda">' + c.ayuda + "</span>" : "") + '<span class="error"></span></div>';
    }).join("");

    const html = (cfg.intro ? '<p class="nota" style="margin:0 0 12px">' + cfg.intro + "</p>" : "") +
      '<form class="form" novalidate>' + campos +
      '<div class="form-error-general" hidden></div>' +
      '<div class="form-pie"><button type="button" class="btn" data-cerrar>Cancelar</button>' +
      '<button type="submit" class="btn btn-primario">' + esc(cfg.boton || "Guardar") + "</button></div></form>";

    const cuerpo = abrirModal(cfg.titulo, html);
    const form = cuerpo.querySelector("form");

    function leer() {
      const v = {};
      for (const c of cfg.campos) {
        const el = form.elements[c.nombre];
        let x = el.value.trim();
        if (c.tipo === "number") x = x === "" ? NaN : Number(x);
        v[c.nombre] = x;
      }
      return v;
    }

    function marcar(errores) {
      form.querySelectorAll(".campo").forEach(div => {
        const msg = errores[div.dataset.campo] || "";
        div.classList.toggle("con-error", !!msg);
        div.querySelector(".error").textContent = msg;
      });
    }

    if (cfg.alCambiar) {
      form.addEventListener("input", () => cfg.alCambiar(leer(), form));
      cfg.alCambiar(leer(), form);
    }

    form.addEventListener("submit", e => {
      e.preventDefault();
      const v = leer();
      const errores = {};
      // 1) Reglas básicas de cada campo
      for (const c of cfg.campos) {
        const x = v[c.nombre];
        if (c.requerido && (x === "" || (c.tipo === "number" && isNaN(x)))) errores[c.nombre] = "Este dato es obligatorio.";
        else if (c.tipo === "number" && !isNaN(x)) {
          if (c.min != null && x < c.min) errores[c.nombre] = "Debe ser como mínimo " + c.min + ".";
          if (c.max != null && x > c.max) errores[c.nombre] = "Debe ser como máximo " + c.max + ".";
        }
      }
      // 2) Reglas propias del formulario
      if (cfg.validar) Object.assign(errores, cfg.validar(v) || {});
      marcar(errores);
      const general = form.querySelector(".form-error-general");
      general.hidden = true;
      if (Object.keys(errores).length) {
        const primero = form.querySelector(".con-error input, .con-error select, .con-error textarea");
        if (primero) primero.focus();
        return;
      }
      // 3) Reglas del negocio (estado.js). Si fallan, no se guarda nada.
      try {
        const r = cfg.guardar(v);
        cerrarModal();
        aviso(cfg.exito ? cfg.exito(r) : "Guardado.");
        if (window.App) window.App.refrescar();
      } catch (err) {
        general.textContent = err.message || String(err);
        general.hidden = false;
      }
    });
  }

  /** Ventana de solo lectura con pares dato/valor. */
  function detalle(titulo, pares, extra) {
    abrirModal(titulo, '<dl class="detalle">' + pares.map(p => "<dt>" + esc(p[0]) + "</dt><dd>" + p[1] + "</dd>").join("") + "</dl>" + (extra || ""));
  }

  /** Anular un registro: pide el motivo, que queda guardado en el registro y en la bitácora. */
  function anular(titulo, intro, accion, exito) {
    formulario({
      titulo, boton: "Anular", intro: intro + "<br>El registro no se borra: queda marcado como anulado, con el motivo.",
      campos: [{ nombre: "motivo", etiqueta: "Motivo de la anulación", tipo: "textarea", requerido: true, ancho: true, placeholder: "Ej.: se registró dos veces" }],
      validar: v => (v.motivo && v.motivo.trim().length < 5 ? { motivo: "Mínimo 5 caracteres." } : {}),
      guardar: v => accion(v.motivo),
      exito,
    });
  }

  /** Confirmación simple. */
  function confirmar(titulo, texto, alAceptar, boton) {
    const cuerpo = abrirModal(titulo, '<p style="margin:0 0 16px;line-height:1.55">' + texto + '</p><div class="form-pie">' +
      '<button type="button" class="btn" data-cerrar>Cancelar</button><button type="button" class="btn btn-primario" id="btn-ok">' + esc(boton || "Aceptar") + "</button></div>");
    cuerpo.querySelector("#btn-ok").addEventListener("click", () => {
      try {
        const msg = alAceptar();
        cerrarModal();
        if (msg) aviso(msg);
        if (window.App) window.App.refrescar();
      } catch (err) {
        cerrarModal();
        aviso(err.message || String(err), true);
      }
    });
  }

  // ---------------------------------------------------------------
  // Tabla con búsqueda, filtros y páginas
  // cols: [{c: campo, t: título, f: "soles"|"num"|"pct"|"fecha"|"tag"|"txt", v: fn(fila)->html}]
  // ---------------------------------------------------------------
  function tabla(cont, cfg) {
    const porPagina = cfg.porPagina || 15;
    const estado = { q: "", filtros: {}, pagina: 0 };

    const filtrosHtml = (cfg.buscar === false ? "" : '<input type="search" placeholder="Buscar…" aria-label="Buscar" data-q>') +
      (cfg.filtros || []).map(f => '<select data-filtro="' + f.c + '" aria-label="' + esc(f.t) + '"><option value="">' + esc(f.t) + ": todos</option>" +
        f.opciones.map(o => '<option value="' + esc(o[0]) + '">' + esc(o[1]) + "</option>").join("") + "</select>").join("");
    cont.innerHTML = (filtrosHtml ? '<div class="filtros">' + filtrosHtml + "</div>" : "") +
      '<div class="tabla-caja"><table><thead><tr>' +
      cfg.cols.map(c => '<th class="' + (["soles", "num", "pct"].indexOf(c.f) >= 0 ? "num" : "") + '">' + esc(c.t) + "</th>").join("") +
      "</tr></thead><tbody></tbody>" + (cfg.total ? "<tfoot></tfoot>" : "") + '</table></div><div class="tabla-pie"><span data-info></span><span data-pag></span></div>';

    function celda(c, fila) {
      const x = c.v ? c.v(fila) : fila[c.c];
      if (c.v) return '<td class="' + (["soles", "num", "pct"].indexOf(c.f) >= 0 ? "num" : c.f === "txt" ? "txt" : "") + '">' + x + "</td>";
      switch (c.f) {
        case "soles": return '<td class="num">' + soles(x) + "</td>";
        case "num": return '<td class="num">' + num(x) + "</td>";
        case "pct": return '<td class="num">' + pct(x) + "</td>";
        case "fecha": return '<td class="nw">' + fecha(x) + "</td>";
        case "tag": return "<td>" + tag(x) + "</td>";
        case "txt": return '<td class="txt">' + esc(x) + "</td>";
        // Textos cortos (códigos como OC-0034) no se parten en dos líneas
        default: return "<td" + (String(x == null ? "" : x).length <= 14 ? ' class="nw"' : "") + ">" + esc(x) + "</td>";
      }
    }

    function filtradas() {
      const q = estado.q.toLowerCase();
      return cfg.filas().filter(f => {
        for (const k in estado.filtros) if (estado.filtros[k] && String(f[k]) !== estado.filtros[k]) return false;
        if (!q) return true;
        return cfg.cols.some(c => String(c.texto ? c.texto(f) : f[c.c] == null ? "" : f[c.c]).toLowerCase().indexOf(q) >= 0);
      });
    }

    function pintar() {
      const filas = filtradas();
      const paginas = Math.max(1, Math.ceil(filas.length / porPagina));
      estado.pagina = Math.min(estado.pagina, paginas - 1);
      const visibles = filas.slice(estado.pagina * porPagina, (estado.pagina + 1) * porPagina);
      cont.querySelector("tbody").innerHTML = visibles.length
        ? visibles.map(f => "<tr>" + cfg.cols.map(c => celda(c, f)).join("") + "</tr>").join("")
        : '<tr><td colspan="' + cfg.cols.length + '" class="vacio">No hay registros con ese filtro.</td></tr>';
      if (cfg.total) cont.querySelector("tfoot").innerHTML = cfg.total(filas);
      cont.querySelector("[data-info]").textContent = filas.length + " registro(s)";
      cont.querySelector("[data-pag]").innerHTML = paginas > 1
        ? '<button class="btn btn-chico" data-ant' + (estado.pagina === 0 ? " disabled" : "") + '>‹ Anterior</button> Página ' + (estado.pagina + 1) + " de " + paginas +
          ' <button class="btn btn-chico" data-sig' + (estado.pagina >= paginas - 1 ? " disabled" : "") + ">Siguiente ›</button>"
        : "";
    }

    const q = cont.querySelector("[data-q]");
    if (q) q.addEventListener("input", () => { estado.q = q.value.trim(); estado.pagina = 0; pintar(); });
    cont.querySelectorAll("[data-filtro]").forEach(s => s.addEventListener("change", () => {
      estado.filtros[s.dataset.filtro] = s.value; estado.pagina = 0; pintar();
    }));
    cont.addEventListener("click", e => {
      if (e.target.matches("[data-ant]")) { estado.pagina--; pintar(); }
      if (e.target.matches("[data-sig]")) { estado.pagina++; pintar(); }
    });
    if (cfg.alClic) cont.querySelector("tbody").addEventListener("click", cfg.alClic);
    pintar();
    return { pintar, filtradas };
  }

  // ---------------------------------------------------------------
  // Barras agrupadas en SVG (sin librerías)
  // series: [{nombre, color, valores:[...]}], etiquetas: [...]
  // ---------------------------------------------------------------
  function barras(etiquetas, series, opc) {
    opc = opc || {};
    const W = 640, H = opc.alto || 240, izq = 64, abajo = 34, arriba = 14;
    const max = Math.max(1, ...series.flatMap(s => s.valores)) * 1.12;
    const anchoGrupo = (W - izq - 10) / etiquetas.length;
    const anchoBarra = Math.min(34, (anchoGrupo - 14) / series.length);
    const y = v => arriba + (H - arriba - abajo) * (1 - v / max);
    let svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opc.titulo || "Gráfico de barras") + '">';
    for (let i = 0; i <= 4; i++) {
      const v = max / 1.12 * i / 4, yy = y(v);
      svg += '<line x1="' + izq + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#e0dbce"/>' +
        '<text x="' + (izq - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + (opc.corto ? opc.corto(v) : num(Math.round(v))) + "</text>";
    }
    etiquetas.forEach((et, i) => {
      const x0 = izq + i * anchoGrupo + (anchoGrupo - anchoBarra * series.length) / 2;
      series.forEach((s, j) => {
        const v = s.valores[i] || 0, yy = y(Math.max(v, 0));
        svg += '<rect x="' + (x0 + j * anchoBarra) + '" y="' + yy + '" width="' + (anchoBarra - 3) + '" height="' + Math.max(0, H - abajo - yy) +
          '" fill="' + s.color + '" stroke="#2c2e2a" stroke-width="1.5"><title>' + esc(s.nombre + " · " + et + ": " + (opc.fmt ? opc.fmt(v) : num(v))) + "</title></rect>";
      });
      svg += '<text x="' + (izq + i * anchoGrupo + anchoGrupo / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(et) + "</text>";
    });
    svg += '<line x1="' + izq + '" x2="' + W + '" y1="' + (H - abajo) + '" y2="' + (H - abajo) + '" stroke="#2c2e2a" stroke-width="1.5"/></svg>';
    const leyenda = '<div class="leyenda">' + series.map(s => '<span><i style="background:' + s.color + '"></i>' + esc(s.nombre) + "</span>").join("") + "</div>";
    return '<div class="grafico">' + svg + leyenda + "</div>";
  }

  // ---------------------------------------------------------------
  // Descarga en CSV (se abre en Excel). Separador ";" y BOM para tildes.
  // ---------------------------------------------------------------
  function csv(nombre, encabezados, filas) {
    const limpiar = x => {
      let s = x == null ? "" : typeof x === "number" ? String(x).replace(".", ",") : String(x);
      if (/[";\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    const txt = [encabezados.map(limpiar).join(";")].concat(filas.map(f => f.map(limpiar).join(";"))).join("\r\n");
    const blob = new Blob(["\ufeff" + txt], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /** Pestañas internas de un módulo. La activa se guarda en el hash: #modulo/pestana. */
  function pestanas(modulo, lista) {
    const sub = (location.hash.split("/")[1] || "");
    const activa = lista.some(p => p[0] === sub) ? sub : lista[0][0];
    const html = '<div class="pestanas" role="tablist">' + lista.map(p =>
      '<button type="button" role="tab" aria-selected="' + (p[0] === activa) + '" class="' + (p[0] === activa ? "activa" : "") +
      '" onclick="location.hash=\'' + modulo + "/" + p[0] + '\'">' + esc(p[1]) + "</button>").join("") + "</div>";
    return { activa, html };
  }

  // Listas de opciones para formularios
  function opcTrabajadores(area) {
    return window.Estado.D.trabajadores.filter(t => !area || t.area === area).map(t => [t.id, t.nombre + " · " + t.area]);
  }
  function nombreTrab(id) { const t = window.Estado.trabajador(id); return t ? t.nombre : id; }
  function nombreProd(id) { const p = window.Estado.producto(id); return p ? p.nombre : id; }
  function nombreProv(id) { const p = window.Estado.proveedor(id); return p ? p.razon_social : id; }
  function nombreCat(id) { const c = window.Estado.categoria(id); return c ? c.nombre : id; }

  window.UI = {
    esc, soles, num, pct, fecha, tag, avance, kpi, aviso,
    abrirModal, cerrarModal, formulario, detalle, confirmar, anular, tabla, barras, csv, pestanas,
    opcTrabajadores, nombreTrab, nombreProd, nombreProv, nombreCat,
  };
})();
