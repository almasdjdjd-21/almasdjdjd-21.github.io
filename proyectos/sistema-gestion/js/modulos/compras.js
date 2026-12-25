/* =====================================================================
   Módulo 04 · Compras
   Flujo: solicitud → aprobación → orden de compra → recepción.
   Al recibir una OC se crean a la vez: la entrada al almacén, el gasto
   en finanzas y la factura de compra en documentos.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.compras = {
  titulo: "Compras",
  miga: "Compras",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc, E = window.Estado;
    const tabs = U.pestanas("compras", [["solicitudes", "Solicitudes"], ["ordenes", "Órdenes de compra"], ["proveedores", "Proveedores"]]);
    const cuenta = est => D.solicitudes.filter(s => s.estado === est).length;
    const emitidas = D.ordenes_compra.filter(o => o.estado === "Emitida");
    const retrasadas = emitidas.filter(o => o.fecha_prevista < corte);
    const delPeriodo = D.ordenes_compra.filter(o => o.estado !== "Anulada" && C.en(o.fecha, ini, fin));
    const recibidasP = delPeriodo.filter(o => o.estado === "Recibida");
    const aTiempo = recibidasP.filter(o => o.fecha_recepcion <= o.fecha_prevista);

    let html = '<div class="kpis">' +
      U.kpi("Solicitudes por aprobar", String(cuenta("Pendiente")), "Aprobadas sin OC: " + cuenta("Aprobada"), cuenta("Pendiente") ? "alerta" : "bien") +
      U.kpi("OC emitidas sin recibir", String(emitidas.length), U.soles(C.redondear(C.sumar(emitidas, o => o.total), 2)) + " comprometido") +
      U.kpi("OC con entrega atrasada", String(retrasadas.length), "Fecha prevista pasada al " + U.fecha(corte), retrasadas.length ? "mal" : "bien") +
      U.kpi("Compras del periodo", U.soles(C.redondear(C.sumar(delPeriodo, o => o.total), 2)), delPeriodo.length + " órdenes · " + ctx.nombre) +
      U.kpi("Entregas a tiempo", recibidasP.length ? U.pct(C.redondear(aTiempo.length / recibidasP.length * 100, 1)) : "—", aTiempo.length + " de " + recibidasP.length + " recibidas") +
      "</div>" + tabs.html;

    if (tabs.activa === "solicitudes") {
      html += '<section class="bloque"><header><div><h2>Solicitudes de compra</h2><p class="sub">Las pide el área; Compras las aprueba o rechaza y genera la orden.</p></div>' +
        '<div class="acciones"><button class="btn btn-primario" id="nueva-sol">+ Nueva solicitud</button></div></header><div id="t-sol"></div></section>';
      cont.innerHTML = html;
      U.tabla(cont.querySelector("#t-sol"), {
        filas: () => D.solicitudes.slice().sort((a, b) => (a.id < b.id ? 1 : -1)),
        filtros: [{ c: "estado", t: "Estado", opciones: ["Pendiente", "Aprobada", "Atendida", "Rechazada"].map(x => [x, x]) }],
        cols: [
          { c: "id", t: "Código" }, { c: "fecha", t: "Fecha", f: "fecha" }, { c: "area", t: "Área" },
          { c: "solicitante", t: "Solicita", v: f => U.esc(U.nombreTrab(f.solicitante)), texto: f => U.nombreTrab(f.solicitante) },
          { c: "producto", t: "Producto", v: f => U.esc(U.nombreProd(f.producto)), texto: f => U.nombreProd(f.producto) },
          { c: "cantidad", t: "Cantidad", f: "num", v: f => U.num(f.cantidad) + " " + U.esc(E.producto(f.producto).unidad) },
          { c: "motivo", t: "Motivo", f: "txt" },
          { c: "estado", t: "Estado", f: "tag" },
          { c: "acc", t: "Acción", v: f => f.estado === "Pendiente"
            ? '<button class="btn btn-chico" data-aprobar="' + f.id + '">Aprobar</button> <button class="btn btn-chico" data-rechazar="' + f.id + '">Rechazar</button>'
            : f.estado === "Aprobada" ? '<button class="btn btn-chico btn-primario" data-oc="' + f.id + '">Generar OC</button>' : "" },
        ],
        alClic: e => {
          const d = e.target.dataset;
          if (d.aprobar || d.rechazar) {
            const id = d.aprobar || d.rechazar;
            U.confirmar(d.aprobar ? "Aprobar solicitud" : "Rechazar solicitud", "¿" + (d.aprobar ? "Aprobar" : "Rechazar") + " la solicitud " + id + "?",
              () => { E.Acciones.decidirSolicitud(id, !!d.aprobar); return "Solicitud " + id + (d.aprobar ? " aprobada." : " rechazada."); }, d.aprobar ? "Aprobar" : "Rechazar");
          }
          if (d.oc) {
            const s = E.buscar("solicitudes", d.oc), p = E.producto(s.producto);
            const sugeridos = D.proveedores.filter(x => D.ordenes_compra.some(o => o.proveedor === x.id && o.producto === s.producto));
            U.formulario({
              titulo: "Generar orden de compra desde " + s.id, boton: "Emitir orden",
              intro: U.esc(p.nombre) + " · " + U.num(s.cantidad) + " " + U.esc(p.unidad) + ". Costo de referencia: " + U.soles(p.costo_unit) + " por " + U.esc(p.unidad) + ".",
              campos: [
                { nombre: "proveedor", etiqueta: "Proveedor", tipo: "select", requerido: true, ancho: true, valor: sugeridos.length ? sugeridos[0].id : "",
                  opciones: D.proveedores.map(x => [x.id, x.razon_social + " · " + x.rubro]) },
                { nombre: "precio_unit", etiqueta: "Precio unitario (S/, sin IGV)", tipo: "number", requerido: true, min: 0.0001, paso: 0.0001, valor: p.costo_unit },
                { nombre: "total", etiqueta: "Total de la orden", ayuda: "Se calcula solo: cantidad × precio." },
                { nombre: "fecha", etiqueta: "Fecha de la orden", tipo: "date", requerido: true, valor: s.fecha > corte ? s.fecha : corte, min: s.fecha, max: E.FECHA_MAX },
                { nombre: "fecha_prevista", etiqueta: "Entrega prevista", tipo: "date", requerido: true, min: s.fecha, max: E.FECHA_MAX },
              ],
              alCambiar: (v, form) => {
                form.elements.total.value = isNaN(v.precio_unit) ? "" : U.soles(C.redondear(v.precio_unit * s.cantidad, 2));
                form.elements.total.readOnly = true;
              },
              validar: v => (v.fecha && v.fecha_prevista && v.fecha_prevista < v.fecha ? { fecha_prevista: "No puede ser antes de la orden." } : {}),
              guardar: v => E.Acciones.generarOC(Object.assign({ solicitud: s.id }, v)),
              exito: r => "Orden " + r.id + " emitida por " + U.soles(r.total) + ".",
            });
          }
        },
      });
      cont.querySelector("#nueva-sol").addEventListener("click", () => U.formulario({
        titulo: "Nueva solicitud de compra", boton: "Enviar solicitud",
        campos: [
          { nombre: "producto", etiqueta: "Materia prima o insumo", tipo: "select", requerido: true, ancho: true,
            opciones: D.productos.filter(p => p.tipo === "MP").map(p => [p.id, p.nombre + " (" + p.unidad + ")"]) },
          { nombre: "cantidad", etiqueta: "Cantidad", tipo: "number", requerido: true, min: 0.001, paso: 0.001 },
          { nombre: "fecha", etiqueta: "Fecha", tipo: "date", requerido: true, valor: corte, min: E.FECHA_MIN, max: E.FECHA_MAX },
          { nombre: "solicitante", etiqueta: "Solicitante", tipo: "select", requerido: true, opciones: U.opcTrabajadores() },
          { nombre: "motivo", etiqueta: "Motivo", tipo: "textarea", requerido: true, ancho: true, placeholder: "Ej.: Stock bajo el mínimo" },
          { nombre: "stock", etiqueta: "Stock actual", ayuda: "Referencia al corte." },
        ],
        alCambiar: (v, form) => {
          form.elements.stock.readOnly = true;
          const ex = v.producto ? C.existencias(D, corte).find(x => x.id === v.producto) : null;
          form.elements.stock.value = ex ? U.num(ex.stock) + " " + ex.unidad + " (mínimo " + U.num(ex.minimo) + ")" : "";
        },
        guardar: v => E.Acciones.nuevaSolicitud(v),
        exito: r => "Solicitud " + r.id + " enviada.",
      }));
      return;
    }

    if (tabs.activa === "ordenes") {
      html += '<section class="bloque"><header><div><h2>Órdenes de compra y seguimiento</h2><p class="sub">«Retrasada» = emitida, sin recibir y con fecha prevista pasada al corte.</p></div>' +
        '<div class="acciones"><button class="btn" id="csv-oc">↓ CSV</button></div></header><div id="t-oc"></div></section>';
      cont.innerHTML = html;
      const filas = () => D.ordenes_compra.slice().sort((a, b) => (a.id < b.id ? 1 : -1)).map(o => Object.assign({}, o, {
        seguimiento: o.estado === "Anulada" ? "Anulada" : o.estado === "Emitida" ? (o.fecha_prevista < corte ? "Retrasada" : "En plazo") : (o.fecha_recepcion <= o.fecha_prevista ? "A tiempo" : "Llegó tarde"),
      }));
      const t = U.tabla(cont.querySelector("#t-oc"), {
        filas,
        filtros: [
          { c: "estado", t: "Estado", opciones: [["Emitida", "Emitida"], ["Recibida", "Recibida"], ["Anulada", "Anulada"]] },
          { c: "seguimiento", t: "Seguimiento", opciones: ["Retrasada", "En plazo", "A tiempo", "Llegó tarde"].map(x => [x, x]) },
          { c: "proveedor", t: "Proveedor", opciones: D.proveedores.map(p => [p.id, p.razon_social]) },
        ],
        cols: [
          { c: "id", t: "OC" }, { c: "solicitud", t: "Solicitud" }, { c: "fecha", t: "Fecha", f: "fecha" },
          { c: "proveedor", t: "Proveedor", v: f => U.esc(U.nombreProv(f.proveedor)), texto: f => U.nombreProv(f.proveedor) },
          { c: "producto", t: "Producto", v: f => U.esc(U.nombreProd(f.producto)), texto: f => U.nombreProd(f.producto) },
          { c: "cantidad", t: "Cantidad", f: "num" }, { c: "total", t: "Total", f: "soles" },
          { c: "fecha_prevista", t: "Prevista", f: "fecha" }, { c: "fecha_recepcion", t: "Recibida", f: "fecha" },
          { c: "estado", t: "Estado", f: "tag" },
          { c: "seguimiento", t: "Seguimiento", f: "tag" },
          { c: "acc", t: "Acción", v: f => f.estado === "Emitida"
            ? '<button class="btn btn-chico btn-primario" data-recibir="' + f.id + '">Recibir</button> <button class="btn btn-chico" data-anular="' + f.id + '">Anular</button>'
            : f.estado === "Anulada" ? '<button class="btn btn-chico" data-ver="' + f.id + '">Ver motivo</button>' : "" },
        ],
        alClic: e => {
          const d = e.target.dataset;
          if (d.ver) {
            const x = E.buscar("ordenes_compra", d.ver);
            U.detalle("Orden " + x.id + " anulada", [["Proveedor", U.esc(U.nombreProv(x.proveedor))], ["Total", U.soles(x.total)], ["Motivo", U.esc(x.motivo_anulacion || "")]]);
            return;
          }
          if (d.anular) {
            const x = E.buscar("ordenes_compra", d.anular);
            U.anular("Anular " + x.id, U.esc(U.nombreProv(x.proveedor)) + " · " + U.soles(x.total) + ".<br>La solicitud " + U.esc(x.solicitud) + " vuelve a «Aprobada» para que puedas emitir otra orden.",
              motivo => E.Acciones.anularOC(x.id, motivo), r => r.id + " anulada.");
            return;
          }
          const id = d.recibir;
          if (!id) return;
          const o = E.buscar("ordenes_compra", id), p = E.producto(o.producto);
          U.formulario({
            titulo: "Recibir " + o.id, boton: "Registrar recepción",
            intro: U.num(o.cantidad) + " " + U.esc(p.unidad) + " de " + U.esc(p.nombre) + " · " + U.soles(o.total) +
              ".<br>Se registrará: <b>entrada al almacén</b>, <b>gasto</b> en finanzas y <b>factura de compra</b> en documentos.",
            campos: [
              { nombre: "fecha", etiqueta: "Fecha de recepción", tipo: "date", requerido: true, valor: corte, min: o.fecha, max: E.FECHA_MAX },
              { nombre: "factura", etiqueta: "N.º de factura del proveedor", requerido: true, placeholder: "F004-1234" },
            ],
            validar: v => (v.factura && !/^[A-Z0-9]{3,4}-\d{1,8}$/i.test(v.factura) ? { factura: "Formato esperado: F004-1234." } : {}),
            guardar: v => E.Acciones.recibirOC(Object.assign({ orden: o.id }, v)),
            exito: r => r.id + " recibida: stock, gasto y factura registrados.",
          });
        },
      });
      cont.querySelector("#csv-oc").addEventListener("click", () => U.csv("ordenes_compra.csv",
        ["OC", "Solicitud", "Fecha", "Proveedor", "Producto", "Cantidad", "Precio unit.", "Total", "Prevista", "Recibida", "Estado", "Seguimiento"],
        t.filtradas().map(o => [o.id, o.solicitud, o.fecha, U.nombreProv(o.proveedor), U.nombreProd(o.producto), o.cantidad, o.precio_unit, o.total, o.fecha_prevista, o.fecha_recepcion || "", o.estado, o.seguimiento])));
      return;
    }

    // Proveedores
    const filas = D.proveedores.map(p => {
      const ocs = D.ordenes_compra.filter(o => o.proveedor === p.id && o.estado !== "Anulada");
      const rec = ocs.filter(o => o.estado === "Recibida");
      const tiempo = rec.filter(o => o.fecha_recepcion <= o.fecha_prevista);
      return Object.assign({}, p, {
        ordenes: ocs.length, monto: C.redondear(C.sumar(ocs.filter(o => C.en(o.fecha, ini, fin)), o => o.total), 2),
        abiertas: ocs.filter(o => o.estado === "Emitida").length,
        puntualidad: rec.length ? C.redondear(tiempo.length / rec.length * 100, 1) : null,
      });
    });
    html += '<section class="bloque"><header><div><h2>Proveedores</h2><p class="sub">Todos son ficticios. Puntualidad = recepciones en la fecha prevista o antes / recepciones.</p></div></header><div id="t-prov"></div></section>';
    cont.innerHTML = html;
    U.tabla(cont.querySelector("#t-prov"), {
      buscar: false, filas: () => filas,
      cols: [
        { c: "id", t: "Código" }, { c: "razon_social", t: "Razón social" }, { c: "rubro", t: "Rubro" }, { c: "ciudad", t: "Ciudad" },
        { c: "ordenes", t: "OC (total)", f: "num" }, { c: "monto", t: "Comprado en el periodo", f: "soles" },
        { c: "abiertas", t: "OC abiertas", f: "num" },
        { c: "puntualidad", t: "Puntualidad", f: "pct", v: f => f.puntualidad == null ? "—" : U.pct(f.puntualidad) },
        { c: "b", t: "", v: f => f.puntualidad == null ? "" : U.avance(f.puntualidad) },
      ],
    });
  },
};
