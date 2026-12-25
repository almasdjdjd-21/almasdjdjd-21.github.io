/* =====================================================================
   Módulo 06 · Operaciones (producción)
   Órdenes de producción con responsable, fechas y cantidades.
   Al registrar lo producido se descuentan los insumos según la receta
   y entra el producto terminado al almacén.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.operaciones = {
  titulo: "Operaciones y producción",
  miga: "Operaciones",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc, E = window.Estado;
    const tabs = U.pestanas("operaciones", [["ordenes", "Órdenes de producción"], ["cumplimiento", "Cumplimiento por producto"], ["recetas", "Recetas"]]);
    const k = C.kpis(D, ini, fin);
    const abiertas = D.produccion.filter(o => o.estado !== "Terminada" && o.estado !== "Anulada");
    const retrasadas = abiertas.filter(o => o.fecha_programada < corte);

    let html = '<div class="kpis">' +
      U.kpi("Órdenes terminadas", String(k.ordenes_terminadas), "Programadas en " + ctx.nombre.toLowerCase()) +
      U.kpi("Eficiencia", U.pct(k.eficiencia_operativa), "Producido / programado", k.eficiencia_operativa >= 95 ? "bien" : "alerta") +
      U.kpi("Terminadas a tiempo", U.pct(k.ordenes_a_tiempo), "Fecha real ≤ programada", k.ordenes_a_tiempo >= 85 ? "bien" : k.ordenes_a_tiempo >= 70 ? "alerta" : "mal") +
      U.kpi("Productividad", U.num(k.productividad) + " u/h", "Unidades por hora hombre") +
      U.kpi("Órdenes retrasadas", String(retrasadas.length), "Abiertas con fecha pasada al " + U.fecha(corte), retrasadas.length ? "mal" : "bien") +
      "</div>" + tabs.html;

    if (tabs.activa === "ordenes") {
      html += '<section class="bloque"><header><div><h2>Órdenes de producción</h2><p class="sub">«Retraso» = días entre la fecha programada y la real (o el corte, si sigue abierta).</p></div>' +
        '<div class="acciones"><button class="btn" id="csv-op">↓ CSV</button><button class="btn btn-primario" id="nueva-op">+ Nueva orden</button></div></header><div id="t-op"></div></section>';
      cont.innerHTML = html;
      const dias = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
      const filas = () => D.produccion.slice().sort((a, b) => (a.id < b.id ? 1 : -1)).map(o => {
        const ref = o.fecha_real || corte;
        const r = dias(o.fecha_programada, ref);
        return Object.assign({}, o, {
          retraso: o.estado !== "Anulada" && r > 0 && (o.fecha_real || o.fecha_programada < corte) ? r : 0,
          cumplimiento: o.estado === "Terminada" ? C.redondear(o.cantidad_producida / o.cantidad_programada * 100, 1) : null,
          situacion: o.estado === "Anulada" ? "Anulada" : o.estado === "Terminada" ? (o.fecha_real <= o.fecha_programada ? "A tiempo" : "Fuera de plazo") : (o.fecha_programada < corte ? "Retrasada" : "En plazo"),
        });
      });
      const t = U.tabla(cont.querySelector("#t-op"), {
        filas,
        filtros: [
          { c: "estado", t: "Estado", opciones: ["Programada", "En proceso", "Terminada", "Anulada"].map(x => [x, x]) },
          { c: "producto", t: "Producto", opciones: D.productos.filter(p => p.tipo === "PT").map(p => [p.id, p.nombre]) },
          { c: "situacion", t: "Situación", opciones: ["Retrasada", "En plazo", "A tiempo", "Fuera de plazo"].map(x => [x, x]) },
        ],
        cols: [
          { c: "id", t: "Orden" },
          { c: "producto", t: "Producto", v: f => U.esc(U.nombreProd(f.producto)), texto: f => U.nombreProd(f.producto) },
          { c: "responsable", t: "Responsable", v: f => U.esc(U.nombreTrab(f.responsable)), texto: f => U.nombreTrab(f.responsable) },
          { c: "fecha_programada", t: "Programada", f: "fecha" }, { c: "fecha_real", t: "Real", f: "fecha" },
          { c: "cantidad_programada", t: "Prog.", f: "num" }, { c: "cantidad_producida", t: "Producido", f: "num" },
          { c: "cumplimiento", t: "Cumpl.", f: "pct", v: f => f.cumplimiento == null ? "—" : U.pct(f.cumplimiento) },
          { c: "horas_hombre", t: "H-H", f: "num" },
          { c: "retraso", t: "Retraso", f: "num", v: f => (f.retraso ? f.retraso + " d" : "—") },
          // Estado y situación en la misma celda para que la tabla quepa en pantalla
          { c: "estado", t: "Estado", v: f => U.tag(f.estado) + (f.situacion === "Retrasada" || f.situacion === "Fuera de plazo" ? "<br>" + U.tag(f.situacion) : "") },
          { c: "acc", t: "Acción", v: f => f.estado === "Terminada" ? "" :
            f.estado === "Anulada" ? '<button class="btn btn-chico" data-ver="' + f.id + '">Ver motivo</button>' :
            (f.estado === "Programada" ? '<button class="btn btn-chico" data-iniciar="' + f.id + '">Iniciar</button> ' : "") +
            '<button class="btn btn-chico btn-primario" data-registrar="' + f.id + '">Registrar</button> ' +
            '<button class="btn btn-chico" data-anular="' + f.id + '">Anular</button>' },
        ],
        alClic: e => {
          const d = e.target.dataset;
          if (d.iniciar) {
            try { E.Acciones.iniciarOrden(d.iniciar); U.aviso("Orden " + d.iniciar + " en proceso."); window.App.refrescar(); }
            catch (err) { U.aviso(err.message, true); }
          }
          if (d.registrar) registrar(E.buscar("produccion", d.registrar));
          if (d.ver) {
            const x = E.buscar("produccion", d.ver);
            U.detalle("Orden " + x.id + " anulada", [["Producto", U.esc(U.nombreProd(x.producto))], ["Programado", U.num(x.cantidad_programada)], ["Motivo", U.esc(x.motivo_anulacion || "")]]);
          }
          if (d.anular) {
            const x = E.buscar("produccion", d.anular);
            U.anular("Anular " + x.id, U.esc(U.nombreProd(x.producto)) + " · " + U.num(x.cantidad_programada) + " unidades para el " + U.fecha(x.fecha_programada) + ".<br>No se descuenta ningún insumo.",
              motivo => E.Acciones.anularOrdenProduccion(x.id, motivo), r => r.id + " anulada.");
          }
        },
      });

      function registrar(o) {
        const p = E.producto(o.producto);
        U.formulario({
          titulo: "Registrar producción de " + o.id, boton: "Registrar y descontar insumos",
          intro: U.esc(p.nombre) + " · programado " + U.num(o.cantidad_programada) + " para el " + U.fecha(o.fecha_programada) + ".",
          campos: [
            { nombre: "cantidad_producida", etiqueta: "Cantidad producida", tipo: "number", requerido: true, min: 1, paso: 1, valor: o.cantidad_programada },
            { nombre: "horas_hombre", etiqueta: "Horas hombre", tipo: "number", requerido: true, min: 0.1, paso: 0.1 },
            { nombre: "fecha_real", etiqueta: "Fecha real de término", tipo: "date", requerido: true, valor: corte, min: o.fecha_creacion, max: E.FECHA_MAX },
            { nombre: "insumos", etiqueta: "Insumos que se descontarán (receta)", tipo: "textarea", ancho: true },
          ],
          alCambiar: (v, form) => {
            const el = form.elements.insumos;
            el.readOnly = true; el.rows = 4;
            if (isNaN(v.cantidad_producida) || !v.fecha_real) { el.value = ""; return; }
            el.value = C.necesidadInsumos(D, o.producto, v.cantidad_producida).map(n => {
              const ins = E.producto(n.insumo), disp = E.disponible(n.insumo, v.fecha_real);
              return (n.cantidad > disp + 1e-9 ? "✗ " : "✓ ") + ins.nombre + ": " + U.num(n.cantidad) + " " + ins.unidad + " (hay " + U.num(C.redondear(Math.max(disp, 0), 3)) + ")";
            }).join("\n");
          },
          validar: v => {
            const e = {};
            if (!isNaN(v.cantidad_producida) && !Number.isInteger(v.cantidad_producida)) e.cantidad_producida = "Debe ser un número entero.";
            if (!isNaN(v.cantidad_producida) && v.cantidad_producida > o.cantidad_programada * 1.1) e.cantidad_producida = "Máximo 110 % de lo programado.";
            return e;
          },
          guardar: v => E.Acciones.registrarProduccion(Object.assign({ orden: o.id }, v)),
          exito: r => r.id + " terminada: insumos descontados y " + U.num(r.cantidad_producida) + " unidades al almacén.",
        });
      }

      cont.querySelector("#csv-op").addEventListener("click", () => U.csv("ordenes_produccion.csv",
        ["Orden", "Producto", "Responsable", "Programada", "Real", "Cant. programada", "Cant. producida", "Cumplimiento %", "Horas hombre", "Retraso (días)", "Estado", "Situación"],
        t.filtradas().map(o => [o.id, U.nombreProd(o.producto), U.nombreTrab(o.responsable), o.fecha_programada, o.fecha_real || "", o.cantidad_programada, o.cantidad_producida, o.cumplimiento == null ? "" : o.cumplimiento, o.horas_hombre, o.retraso, o.estado, o.situacion])));
      cont.querySelector("#nueva-op").addEventListener("click", () => U.formulario({
        titulo: "Nueva orden de producción", boton: "Crear orden",
        campos: [
          { nombre: "producto", etiqueta: "Producto terminado", tipo: "select", requerido: true, ancho: true, opciones: D.productos.filter(p => p.tipo === "PT").map(p => [p.id, p.nombre]) },
          { nombre: "cantidad_programada", etiqueta: "Cantidad a producir", tipo: "number", requerido: true, min: 1, max: 5000, paso: 1 },
          { nombre: "responsable", etiqueta: "Responsable", tipo: "select", requerido: true, opciones: U.opcTrabajadores("Producción") },
          { nombre: "fecha_creacion", etiqueta: "Fecha de creación", tipo: "date", requerido: true, valor: corte, min: E.FECHA_MIN, max: E.FECHA_MAX },
          { nombre: "fecha_programada", etiqueta: "Fecha programada", tipo: "date", requerido: true, min: E.FECHA_MIN, max: E.FECHA_MAX },
          { nombre: "necesidad", etiqueta: "Insumos que necesitará", tipo: "textarea", ancho: true },
        ],
        alCambiar: (v, form) => {
          const el = form.elements.necesidad;
          el.readOnly = true; el.rows = 4;
          el.value = v.producto && !isNaN(v.cantidad_programada) ? C.necesidadInsumos(D, v.producto, v.cantidad_programada).map(n => {
            const ins = E.producto(n.insumo);
            return ins.nombre + ": " + U.num(n.cantidad) + " " + ins.unidad;
          }).join("\n") : "";
        },
        validar: v => {
          const e = {};
          if (!isNaN(v.cantidad_programada) && !Number.isInteger(v.cantidad_programada)) e.cantidad_programada = "Debe ser un número entero.";
          if (v.fecha_creacion && v.fecha_programada && v.fecha_programada < v.fecha_creacion) e.fecha_programada = "No puede ser antes de la creación.";
          return e;
        },
        guardar: v => E.Acciones.nuevaOrdenProduccion(v),
        exito: r => "Orden " + r.id + " creada.",
      }));
      return;
    }

    if (tabs.activa === "cumplimiento") {
      const filas = D.productos.filter(p => p.tipo === "PT").map(p => {
        const term = D.produccion.filter(o => o.producto === p.id && o.estado === "Terminada" && C.en(o.fecha_programada, ini, fin));
        const prog = C.sumar(term, o => o.cantidad_programada), prod = C.sumar(term, o => o.cantidad_producida), hh = C.sumar(term, o => o.horas_hombre);
        return {
          nombre: p.nombre, ordenes: term.length, programado: prog, producido: prod,
          eficiencia: prog ? C.redondear(prod / prog * 100, 1) : 0,
          a_tiempo: term.length ? C.redondear(term.filter(o => o.fecha_real <= o.fecha_programada).length / term.length * 100, 1) : 0,
          productividad: hh ? C.redondear(prod / hh, 2) : 0, horas: C.redondear(hh, 1),
        };
      });
      html += '<div class="grid-2"><section class="bloque"><header><div><h2>Cumplimiento por producto · ' + U.esc(ctx.nombre) + '</h2><p class="sub">Solo órdenes terminadas cuya fecha programada cae en el periodo.</p></div></header><div id="t-c"></div></section>' +
        '<section class="bloque"><header><div><h2>Programado vs producido</h2><p class="sub">Unidades</p></div></header>' +
        U.barras(filas.map(f => f.nombre.split(" ").slice(0, 2).join(" ")), [
          { nombre: "Programado", color: "#e0dbce", valores: filas.map(f => f.programado) },
          { nombre: "Producido", color: "#8ed462", valores: filas.map(f => f.producido) },
        ], { alto: 240 }) + "</section></div>";
      cont.innerHTML = html;
      U.tabla(cont.querySelector("#t-c"), {
        buscar: false, filas: () => filas,
        cols: [
          { c: "nombre", t: "Producto" }, { c: "ordenes", t: "Órdenes", f: "num" },
          { c: "programado", t: "Programado", f: "num" }, { c: "producido", t: "Producido", f: "num" },
          { c: "eficiencia", t: "Eficiencia", f: "pct" }, { c: "a_tiempo", t: "A tiempo", f: "pct" },
          { c: "horas", t: "H-H", f: "num" }, { c: "productividad", t: "u/h", f: "num" },
        ],
      });
      return;
    }

    // Recetas
    const filas = D.recetas.map(r => {
      const pt = E.producto(r.producto), ins = E.producto(r.insumo);
      return { producto: pt.nombre, insumo: ins.nombre, cantidad: r.cantidad, unidad: ins.unidad, costo: C.redondear(r.cantidad * ins.costo_unit, 4) };
    });
    html += '<section class="bloque"><header><div><h2>Recetas (lista de materiales)</h2><p class="sub">Insumo por cada unidad de producto terminado. Se usan para validar y descontar insumos al producir.</p></div></header><div id="t-r"></div></section>';
    cont.innerHTML = html;
    U.tabla(cont.querySelector("#t-r"), {
      buscar: false, porPagina: 20, filas: () => filas,
      filtros: [{ c: "producto", t: "Producto", opciones: D.productos.filter(p => p.tipo === "PT").map(p => [p.nombre, p.nombre]) }],
      cols: [{ c: "producto", t: "Producto terminado" }, { c: "insumo", t: "Insumo" }, { c: "cantidad", t: "Cantidad por unidad", f: "num", v: f => U.esc(String(C.redondear(f.cantidad, 4)).replace(".", ",")) }, { c: "unidad", t: "Unidad" }, { c: "costo", t: "Costo por unidad", v: f => "S/ " + U.esc(f.costo.toFixed(4).replace(".", ",")), f: "num" }],
    });
  },
};
