/* =====================================================================
   Módulo 03 · Gestión financiera
   Ingresos y gastos clasificados, presupuesto vs real, resumen mensual
   y lista de control para preparar el cierre.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.finanzas = {
  titulo: "Gestión financiera",
  miga: "Finanzas",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc, E = window.Estado;
    const tabs = U.pestanas("finanzas", [["movimientos", "Ingresos y gastos"], ["presupuesto", "Presupuesto vs real"], ["mensual", "Resumen mensual"], ["cierre", "Preparación de cierre"]]);
    const k = C.kpis(D, ini, fin);

    let html = '<div class="kpis">' +
      U.kpi("Ingresos", U.soles(k.ingresos), ctx.nombre) +
      U.kpi("Gastos", U.soles(k.gastos), C.movs(D).filter(m => m.tipo === "Gasto" && C.en(m.fecha, ini, fin)).length + " movimientos") +
      U.kpi("Resultado", U.soles(k.resultado), "Ingresos − gastos", k.resultado >= 0 ? "bien" : "mal") +
      U.kpi("Ejecución del presupuesto", U.pct(k.ejecucion_presupuesto), "Gastos / " + U.soles(k.presupuesto_gastos), k.ejecucion_presupuesto <= 100 ? "bien" : "mal") +
      "</div>" + tabs.html;

    if (tabs.activa === "movimientos") {
      html += '<section class="bloque"><header><div><h2>Ingresos y gastos · ' + U.esc(ctx.nombre) + '</h2><p class="sub">Cada movimiento con su categoría y comprobante.</p></div>' +
        '<div class="acciones"><button class="btn" id="csv-mov">↓ CSV</button><button class="btn" id="plantilla-mov" title="Formato para preparar los movimientos en Excel">↓ Plantilla</button>' +
        '<button class="btn" id="importar-mov" title="Cargar varios movimientos desde un CSV guardado en Excel">↑ Importar CSV</button><input type="file" id="archivo-mov" accept=".csv,text/csv" hidden>' +
        '<button class="btn btn-primario" id="nuevo-mov">+ Nuevo movimiento</button></div></header><div id="t-mov"></div></section>';
      cont.innerHTML = html;
      const filas = () => D.movimientos.filter(m => C.en(m.fecha, ini, fin)).map(m => Object.assign({}, m, { vigencia: m.anulado ? "Anulado" : "Vigente" })).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.id < b.id ? 1 : -1));
      const t = U.tabla(cont.querySelector("#t-mov"), {
        filas,
        filtros: [
          { c: "tipo", t: "Tipo", opciones: [["Ingreso", "Ingreso"], ["Gasto", "Gasto"]] },
          { c: "categoria", t: "Categoría", opciones: D.categorias.map(c => [c.id, c.nombre]) },
          { c: "vigencia", t: "Estado", opciones: [["Vigente", "Vigentes"], ["Anulado", "Anulados"]] },
        ],
        cols: [
          { c: "id", t: "Código" }, { c: "fecha", t: "Fecha", f: "fecha" }, { c: "tipo", t: "Tipo", f: "tag" },
          { c: "categoria", t: "Categoría", v: f => U.esc(U.nombreCat(f.categoria)), texto: f => U.nombreCat(f.categoria) },
          { c: "descripcion", t: "Descripción", f: "txt" },
          { c: "documento", t: "Comprobante", v: f => f.documento ? U.esc(f.documento) : U.tag("Pendiente") },
          { c: "monto", t: "Monto", f: "soles", v: f => f.anulado
            ? '<s title="Anulado: no cuenta">' + U.soles(f.tipo === "Gasto" ? -f.monto : f.monto) + "</s>"
            : U.soles(f.tipo === "Gasto" ? -f.monto : f.monto) },
          { c: "acc", t: "Acción", v: f => f.anulado
            ? U.tag("Anulado") + '<br><button class="btn btn-chico" data-ver="' + f.id + '">Ver motivo</button>'
            : /OC-\d+/.test(f.descripcion) ? "" : '<button class="btn btn-chico" data-anular="' + f.id + '">Anular</button>' },
        ],
        total: filas => {
          const s = filas.filter(m => !m.anulado).reduce((a, m) => a + (m.tipo === "Ingreso" ? m.monto : -m.monto), 0);
          return '<tr><td colspan="6">Neto de lo mostrado (ingresos − gastos, sin anulados)</td><td class="num">' + U.soles(C.redondear(s, 2)) + "</td><td></td></tr>";
        },
        alClic: e => {
          const d = e.target.dataset;
          if (d.ver) {
            const m = E.buscar("movimientos", d.ver);
            U.detalle("Movimiento " + m.id + " anulado", [["Descripción", U.esc(m.descripcion)], ["Monto", U.soles(m.monto)], ["Motivo", U.esc(m.motivo_anulacion || "")]]);
          }
          if (d.anular) {
            const m = E.buscar("movimientos", d.anular);
            U.anular("Anular " + m.id, U.esc(m.tipo) + " de " + U.soles(m.monto) + " · " + U.esc(m.descripcion) + ".<br>Dejará de contar en los indicadores, el presupuesto y el cierre.",
              motivo => E.Acciones.anularMovimiento(m.id, motivo), r => r.id + " anulado.");
          }
        },
      });
      cont.querySelector("#csv-mov").addEventListener("click", () => U.csv("movimientos_" + ctx.periodo + ".csv",
        ["Código", "Fecha", "Tipo", "Categoría", "Descripción", "Comprobante", "Monto", "Estado", "Motivo de anulación"],
        t.filtradas().map(m => [m.id, m.fecha, m.tipo, U.nombreCat(m.categoria), m.descripcion, m.documento, m.monto, m.vigencia, m.motivo_anulacion || ""])));
      // Plantilla e importación desde Excel (CSV): se revisa todo antes de guardar
      cont.querySelector("#plantilla-mov").addEventListener("click", () => U.csv("plantilla_movimientos.csv",
        ["Fecha", "Tipo", "Categoría", "Descripción", "Comprobante", "Monto"],
        [["2026-03-28", "Gasto", "Mantenimiento", "Cambio de faja transportadora", "F002-00418", 850.5],
          ["2026-03-29", "Ingreso", "Ventas", "Venta a cliente mayorista", "F001-00977", 4200]]));
      const archivo = cont.querySelector("#archivo-mov");
      cont.querySelector("#importar-mov").addEventListener("click", () => { archivo.value = ""; archivo.click(); });
      archivo.addEventListener("change", () => {
        const f = archivo.files[0];
        if (!f) return;
        const lector = new FileReader();
        lector.onload = () => {
          // Excel guarda el CSV en UTF-8 o en ANSI (Windows-1252): se prueban los dos
          let texto;
          try { texto = new TextDecoder("utf-8", { fatal: true }).decode(lector.result); }
          catch (e) { texto = new TextDecoder("windows-1252").decode(lector.result); }
          let r;
          try { r = E.prepararMovimientos(texto); }
          catch (err) {
            if (!err.filas) { U.aviso(err.message, true); return; }
            U.detalle("No se importó el archivo", err.filas.slice(0, 12).map(([n, m]) => ["Fila " + n, U.esc(m)]),
              '<p class="nota">' + U.esc(err.message) + (err.filas.length > 12 ? " Se muestran las primeras 12." : "") + " Corrige el archivo en Excel y vuelve a cargarlo.</p>");
            return;
          }
          U.confirmar("Importar movimientos",
            "El archivo «" + U.esc(f.name) + "» está correcto. Se registrarán <b>" + r.filas.length + "</b> movimientos:<br>" +
            r.ingresos + " ingresos por " + U.soles(r.monto_ingresos) + " y " + r.gastos + " gastos por " + U.soles(r.monto_gastos) + ".",
            () => { const x = E.Acciones.importarMovimientos(texto); return x.ids.length + " movimientos importados (" + x.ids[0] + " a " + x.ids[x.ids.length - 1] + ")."; },
            "Sí, importar");
        };
        lector.readAsArrayBuffer(f);
      });
      cont.querySelector("#nuevo-mov").addEventListener("click", () => U.formulario({
        titulo: "Nuevo movimiento", boton: "Registrar",
        intro: "Las compras de materia prima se registran solas al recibir una orden de compra (módulo Compras).",
        campos: [
          { nombre: "tipo", etiqueta: "Tipo", tipo: "select", requerido: true, opciones: [["Ingreso", "Ingreso"], ["Gasto", "Gasto"]] },
          { nombre: "categoria", etiqueta: "Categoría", tipo: "select", requerido: true, opciones: D.categorias.map(c => [c.id, c.nombre + " (" + c.tipo.toLowerCase() + ")"]) },
          { nombre: "fecha", etiqueta: "Fecha", tipo: "date", requerido: true, valor: corte, min: E.FECHA_MIN, max: E.FECHA_MAX },
          { nombre: "monto", etiqueta: "Monto (S/, sin IGV)", tipo: "number", requerido: true, min: 0.01, paso: 0.01 },
          { nombre: "descripcion", etiqueta: "Descripción", tipo: "textarea", requerido: true, ancho: true },
          { nombre: "documento", etiqueta: "Comprobante", placeholder: "Ej.: F001-00123", ayuda: "Si lo dejas vacío, aparecerá como pendiente en el cierre." },
        ],
        validar: v => {
          const e = {}, c = E.categoria(v.categoria);
          if (c && v.tipo && c.tipo !== v.tipo) e.categoria = "Esta categoría es de " + c.tipo.toLowerCase() + ".";
          return e;
        },
        guardar: v => E.Acciones.nuevoMovimiento(v),
        exito: r => r.tipo + " " + r.id + " registrado por " + U.soles(r.monto) + ".",
      }));
      return;
    }

    if (tabs.activa === "presupuesto") {
      const filas = C.presupuestoPorCategoria(D, ini, fin);
      const gastos = filas.filter(f => f.tipo === "Gasto");
      html += '<div class="grid-2"><section class="bloque"><header><div><h2>Presupuesto vs real · ' + U.esc(ctx.nombre) + '</h2><p class="sub">Presupuesto mensual × meses del periodo. Rojo = se pasó del presupuesto.</p></div><button class="btn" id="csv-pres">↓ CSV</button></header><div id="t-pres"></div></section>' +
        '<section class="bloque"><header><div><h2>Gastos por categoría</h2><p class="sub">S/ · presupuesto y real</p></div></header>' +
        U.barras(gastos.map(g => g.nombre.split(" ")[0]), [
          { nombre: "Presupuesto", color: "#e0dbce", valores: gastos.map(g => g.presupuesto) },
          { nombre: "Real", color: "#2ba0ff", valores: gastos.map(g => g.real) },
        ], { fmt: U.soles, corto: v => (v / 1000).toFixed(0) + " mil", alto: 260 }) + "</section></div>";
      cont.innerHTML = html;
      U.tabla(cont.querySelector("#t-pres"), {
        buscar: false, porPagina: 20, filas: () => filas,
        cols: [
          { c: "nombre", t: "Categoría" }, { c: "tipo", t: "Tipo", f: "tag" },
          { c: "presupuesto", t: "Presupuesto", f: "soles" }, { c: "real", t: "Real", f: "soles" },
          { c: "diferencia", t: "Diferencia", f: "soles" },
          { c: "ejecucion", t: "Ejecución", f: "pct", v: f => (f.tipo === "Gasto" && f.ejecucion > 100 ? U.tag(U.pct(f.ejecucion)) : U.pct(f.ejecucion)) },
          { c: "b", t: "", v: f => U.avance(f.ejecucion, f.tipo === "Gasto") },
        ],
        total: () => {
          const p = gastos.reduce((a, g) => a + g.presupuesto, 0), r = gastos.reduce((a, g) => a + g.real, 0);
          return '<tr><td colspan="2">Total gastos</td><td class="num">' + U.soles(p) + '</td><td class="num">' + U.soles(C.redondear(r, 2)) +
            '</td><td class="num">' + U.soles(C.redondear(r - p, 2)) + '</td><td class="num">' + U.pct(C.redondear(r / p * 100, 1)) + "</td><td></td></tr>";
        },
      });
      cont.querySelector("#csv-pres").addEventListener("click", () => U.csv("presupuesto_" + ctx.periodo + ".csv",
        ["Categoría", "Tipo", "Presupuesto", "Real", "Diferencia", "Ejecución %"], filas.map(f => [f.nombre, f.tipo, f.presupuesto, f.real, f.diferencia, f.ejecucion])));
      return;
    }

    if (tabs.activa === "mensual") {
      const meses = C.resumenMensual(D);
      const porCat = D.categorias.map(c => {
        const fila = { nombre: c.nombre, tipo: c.tipo };
        meses.forEach(m => {
          const [a, b] = C.PERIODOS[m.periodo];
          fila[m.periodo] = C.redondear(C.sumar(C.movs(D).filter(x => x.categoria === c.id && C.en(x.fecha, a, b)), x => x.monto), 2);
        });
        fila.total = C.redondear(meses.reduce((s, m) => s + fila[m.periodo], 0), 2);
        return fila;
      });
      html += '<section class="bloque"><header><div><h2>Resumen mensual</h2><p class="sub">Primer trimestre 2026 (no depende del periodo elegido).</p></div></header><div id="t-mes"></div></section>' +
        '<section class="bloque"><header><div><h2>Estado de resultados simplificado por categoría</h2><p class="sub">S/ sin IGV</p></div></header><div id="t-cat"></div></section>';
      cont.innerHTML = html;
      U.tabla(cont.querySelector("#t-mes"), {
        buscar: false, filas: () => meses,
        cols: [{ c: "nombre", t: "Mes" }, { c: "ingresos", t: "Ingresos", f: "soles" }, { c: "gastos", t: "Gastos", f: "soles" },
          { c: "resultado", t: "Resultado", f: "soles" }, { c: "margen", t: "Margen", f: "pct" }],
        total: f => {
          const i = f.reduce((a, m) => a + m.ingresos, 0), g = f.reduce((a, m) => a + m.gastos, 0);
          return '<tr><td>Trimestre</td><td class="num">' + U.soles(C.redondear(i, 2)) + '</td><td class="num">' + U.soles(C.redondear(g, 2)) +
            '</td><td class="num">' + U.soles(C.redondear(i - g, 2)) + '</td><td class="num">' + U.pct(C.redondear((i - g) / i * 100, 1)) + "</td></tr>";
        },
      });
      U.tabla(cont.querySelector("#t-cat"), {
        buscar: false, porPagina: 20, filas: () => porCat,
        cols: [{ c: "nombre", t: "Categoría" }, { c: "tipo", t: "Tipo", f: "tag" },
          { c: "2026-01", t: "Enero", f: "soles" }, { c: "2026-02", t: "Febrero", f: "soles" }, { c: "2026-03", t: "Marzo", f: "soles" }, { c: "total", t: "Trimestre", f: "soles" }],
        total: () => {
          const r = p => C.redondear(porCat.reduce((a, f) => a + (f.tipo === "Ingreso" ? f[p] : -f[p]), 0), 2);
          return '<tr><td colspan="2">Resultado</td>' + ["2026-01", "2026-02", "2026-03", "total"].map(p => '<td class="num">' + U.soles(r(p)) + "</td>").join("") + "</tr>";
        },
      });
      return;
    }

    // Preparación de cierre
    const controles = C.controlesCierre(D, ini, fin);
    const listos = controles.filter(c => c.ok).length;
    // El cierre de marzo y del trimestre se termina en los primeros días de abril
    const finCierre = fin === "2026-03-31" ? "2026-04-10" : fin;
    const tareasCierre = D.tareas.filter(t => /cierre|conciliar|planilla|igv|declarar/i.test(t.titulo) && C.en(t.fecha_vencimiento, ini, finCierre));
    html += '<div class="grid-2"><section class="bloque"><header><div><h2>Controles antes del cierre · ' + U.esc(ctx.nombre) + '</h2><p class="sub">' + listos + " de " + controles.length + " controles conformes.</p></div></header>" +
      '<ul class="checklist">' + controles.map(c => '<li><span class="marca-ok">' + (c.ok ? "✓" : "✗") + "</span><div><b>" + U.esc(c.control) + "</b><small>" + U.esc(c.detalle) + "</small>" +
        (c.items.length ? "<small>" + c.items.slice(0, 4).map(U.esc).join("<br>") + (c.items.length > 4 ? "<br>…" : "") + "</small>" : "") +
        "</div>" + U.tag(c.ok ? "Cumple" : "No cumple") + "</li>").join("") + "</ul>" +
      '<p class="nota">Esto es una preparación del cierre: ordena lo que falta revisar. No reemplaza el cierre contable ni los libros oficiales.</p></section>' +
      '<section class="bloque"><header><div><h2>Tareas de cierre</h2><p class="sub">Conciliación, planilla, IGV y cierre del periodo</p></div><a class="btn btn-chico" href="#administracion">Gestionar</a></header><div id="t-tc"></div></section></div>';
    cont.innerHTML = html;
    U.tabla(cont.querySelector("#t-tc"), {
      buscar: false, porPagina: 12, filas: () => tareasCierre,
      cols: [{ c: "titulo", t: "Tarea", f: "txt" }, { c: "fecha_vencimiento", t: "Vence", f: "fecha" }, { c: "estado", t: "Estado", f: "tag" }],
    });
  },
};
