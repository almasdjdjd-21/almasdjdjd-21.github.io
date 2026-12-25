/* =====================================================================
   Módulo 02 · Gestión administrativa
   Tareas con responsable, vencimiento y estado; registro de documentos;
   carga de trabajo por responsable.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.administracion = {
  titulo: "Gestión administrativa",
  miga: "Administración",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc, E = window.Estado;
    const tabs = U.pestanas("administracion", [["tareas", "Tareas y pendientes"], ["documentos", "Documentos"], ["responsables", "Por responsable"]]);
    const k = C.kpis(D, ini, fin);
    const abiertas = D.tareas.filter(t => t.estado !== "Completada");
    const vencidas = abiertas.filter(t => t.fecha_vencimiento < corte);

    let html = '<div class="kpis">' +
      U.kpi("Tareas del periodo", String(k.tareas_periodo), "Vencen en " + ctx.nombre.toLowerCase()) +
      U.kpi("Cumplidas a tiempo", U.pct(k.cumplimiento_actividades), k.tareas_a_tiempo + " de " + k.tareas_periodo, k.cumplimiento_actividades >= 85 ? "bien" : k.cumplimiento_actividades >= 70 ? "alerta" : "mal") +
      U.kpi("Tareas abiertas", String(abiertas.length), "Pendientes o en proceso", abiertas.length ? "alerta" : "bien") +
      U.kpi("Vencidas al corte", String(vencidas.length), "Al " + U.fecha(corte), vencidas.length ? "mal" : "bien") +
      U.kpi("Documentos en revisión", String(D.documentos.filter(d => d.estado === "En revisión").length), "Por revisar o archivar") +
      "</div>" + tabs.html;

    const areas = [...new Set(D.trabajadores.map(t => t.area))].map(a => [a, a]);

    if (tabs.activa === "tareas") {
      html += '<section class="bloque"><header><div><h2>Tareas y pendientes</h2><p class="sub">Todas las tareas. «Vencida» = sin completar y con fecha pasada al corte.</p></div>' +
        '<div class="acciones"><button class="btn btn-primario" id="nueva-tarea">+ Nueva tarea</button></div></header><div id="t-tareas"></div></section>';
      cont.innerHTML = html;
      const filas = () => D.tareas.slice().sort((a, b) => (a.fecha_vencimiento < b.fecha_vencimiento ? 1 : -1)).map(t => Object.assign({}, t, {
        situacion: t.estado === "Completada" ? (t.fecha_cierre <= t.fecha_vencimiento ? "A tiempo" : "Fuera de plazo") : (t.fecha_vencimiento < corte ? "Vencida" : "En plazo"),
      }));
      U.tabla(cont.querySelector("#t-tareas"), {
        filas,
        filtros: [
          { c: "estado", t: "Estado", opciones: [["Pendiente", "Pendiente"], ["En proceso", "En proceso"], ["Completada", "Completada"]] },
          { c: "area", t: "Área", opciones: areas },
          { c: "situacion", t: "Situación", opciones: [["Vencida", "Vencida"], ["En plazo", "En plazo"], ["A tiempo", "A tiempo"], ["Fuera de plazo", "Fuera de plazo"]] },
        ],
        cols: [
          { c: "id", t: "Código" },
          { c: "titulo", t: "Tarea", f: "txt" },
          { c: "area", t: "Área" },
          { c: "responsable", t: "Responsable", v: f => U.esc(U.nombreTrab(f.responsable)), texto: f => U.nombreTrab(f.responsable) },
          { c: "fecha_vencimiento", t: "Vence", f: "fecha" },
          { c: "prioridad", t: "Prioridad", f: "tag" },
          { c: "estado", t: "Estado", f: "tag" },
          { c: "situacion", t: "Situación", v: f => f.situacion === "Vencida" ? U.tag("Vencida") : f.situacion === "Fuera de plazo" ? U.tag("Retrasada") : U.esc(f.situacion) },
          { c: "fecha_cierre", t: "Cierre", f: "fecha" },
          { c: "acc", t: "Acción", v: f => f.estado === "Completada" ? "" :
            (f.estado === "Pendiente" ? '<button class="btn btn-chico" data-proceso="' + f.id + '">Iniciar</button> ' : "") +
            '<button class="btn btn-chico" data-completar="' + f.id + '">Completar</button> ' +
            '<button class="btn btn-chico" data-editar="' + f.id + '">Editar</button>' },
        ],
        alClic: e => {
          const idP = e.target.dataset.proceso, idC = e.target.dataset.completar, idE = e.target.dataset.editar;
          if (idE) {
            const t = E.buscar("tareas", idE);
            U.formulario({
              titulo: "Editar " + t.id, boton: "Guardar cambios",
              intro: "Inicio: " + U.fecha(t.fecha_inicio) + ". El cambio queda anotado en la bitácora.",
              campos: [
                { nombre: "titulo", etiqueta: "Título", requerido: true, ancho: true, valor: t.titulo },
                { nombre: "responsable", etiqueta: "Responsable", tipo: "select", requerido: true, opciones: U.opcTrabajadores(), valor: t.responsable },
                { nombre: "prioridad", etiqueta: "Prioridad", tipo: "select", vacio: false, valor: t.prioridad, opciones: [["Alta", "Alta"], ["Media", "Media"], ["Baja", "Baja"]] },
                { nombre: "fecha_vencimiento", etiqueta: "Vencimiento", tipo: "date", requerido: true, valor: t.fecha_vencimiento, min: t.fecha_inicio, max: E.FECHA_MAX },
              ],
              validar: v => (v.titulo && v.titulo.length < 5 ? { titulo: "Mínimo 5 caracteres." } : {}),
              guardar: v => E.Acciones.editarTarea(t.id, v),
              exito: r => r.id + " actualizada.",
            });
          }
          if (idP) {
            try { E.Acciones.cambiarEstadoTarea(idP, "En proceso"); U.aviso("Tarea en proceso."); window.App.refrescar(); }
            catch (err) { U.aviso(err.message, true); }
          }
          if (idC) {
            const t = E.buscar("tareas", idC);
            U.formulario({
              titulo: "Completar " + t.id, boton: "Marcar como completada",
              intro: U.esc(t.titulo) + "<br>Vence el " + U.fecha(t.fecha_vencimiento) + ". Si la cierras después, contará como fuera de plazo.",
              campos: [{ nombre: "fecha_cierre", etiqueta: "Fecha de cierre", tipo: "date", requerido: true, valor: corte, min: E.FECHA_MIN, max: E.FECHA_MAX }],
              guardar: v => E.Acciones.cambiarEstadoTarea(t.id, "Completada", v.fecha_cierre),
              exito: r => r.id + " completada " + (r.fecha_cierre <= r.fecha_vencimiento ? "a tiempo." : "fuera de plazo."),
            });
          }
        },
      });
      cont.querySelector("#nueva-tarea").addEventListener("click", () => U.formulario({
        titulo: "Nueva tarea", boton: "Crear tarea",
        campos: [
          { nombre: "titulo", etiqueta: "Título", requerido: true, ancho: true, placeholder: "Ej.: Conciliar cuenta corriente de abril" },
          { nombre: "responsable", etiqueta: "Responsable", tipo: "select", requerido: true, opciones: U.opcTrabajadores(), ayuda: "El área se toma del responsable." },
          { nombre: "prioridad", etiqueta: "Prioridad", tipo: "select", vacio: false, valor: "Media", opciones: [["Alta", "Alta"], ["Media", "Media"], ["Baja", "Baja"]] },
          { nombre: "fecha_inicio", etiqueta: "Inicio", tipo: "date", requerido: true, valor: corte, min: E.FECHA_MIN, max: E.FECHA_MAX },
          { nombre: "fecha_vencimiento", etiqueta: "Vencimiento", tipo: "date", requerido: true, min: E.FECHA_MIN, max: E.FECHA_MAX },
        ],
        validar: v => {
          const e = {};
          if (v.titulo && v.titulo.length < 5) e.titulo = "Mínimo 5 caracteres.";
          if (v.fecha_inicio && v.fecha_vencimiento && v.fecha_vencimiento < v.fecha_inicio) e.fecha_vencimiento = "No puede ser antes del inicio.";
          return e;
        },
        guardar: v => E.Acciones.nuevaTarea(v),
        exito: r => "Tarea " + r.id + " creada.",
      }));
      return;
    }

    if (tabs.activa === "documentos") {
      html += '<section class="bloque"><header><div><h2>Registro de documentos</h2><p class="sub">Facturas, contratos, informes y recibos con su responsable y estado.</p></div>' +
        '<div class="acciones"><button class="btn btn-primario" id="nuevo-doc">+ Registrar documento</button></div></header><div id="t-docs"></div></section>';
      cont.innerHTML = html;
      const tipos = [...new Set(D.documentos.map(d => d.tipo))].sort().map(t => [t, t]);
      U.tabla(cont.querySelector("#t-docs"), {
        filas: () => D.documentos.filter(d => C.en(d.fecha, ini, fin) || d.fecha > fin && ctx.periodo === "T1").slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1)),
        filtros: [
          { c: "tipo", t: "Tipo", opciones: tipos },
          { c: "estado", t: "Estado", opciones: [["Registrado", "Registrado"], ["En revisión", "En revisión"], ["Archivado", "Archivado"]] },
          { c: "area", t: "Área", opciones: areas },
        ],
        cols: [
          { c: "id", t: "Código" },
          { c: "fecha", t: "Fecha", f: "fecha" },
          { c: "tipo", t: "Tipo" },
          { c: "numero", t: "Número" },
          { c: "descripcion", t: "Descripción", f: "txt" },
          { c: "responsable", t: "Responsable", v: f => U.esc(U.nombreTrab(f.responsable)), texto: f => U.nombreTrab(f.responsable) },
          { c: "estado", t: "Estado", f: "tag" },
          { c: "acc", t: "Acción", v: f => f.estado === "Archivado" ? "" :
            (f.estado === "Registrado" ? '<button class="btn btn-chico" data-rev="' + f.id + '">A revisión</button> ' : "") +
            '<button class="btn btn-chico" data-arch="' + f.id + '">Archivar</button>' },
        ],
        alClic: e => {
          const id = e.target.dataset.rev || e.target.dataset.arch;
          if (!id) return;
          try {
            E.Acciones.cambiarEstadoDocumento(id, e.target.dataset.rev ? "En revisión" : "Archivado");
            U.aviso("Documento actualizado."); window.App.refrescar();
          } catch (err) { U.aviso(err.message, true); }
        },
      });
      cont.querySelector("#nuevo-doc").addEventListener("click", () => U.formulario({
        titulo: "Registrar documento", boton: "Registrar",
        campos: [
          { nombre: "tipo", etiqueta: "Tipo", tipo: "select", requerido: true, opciones: ["Contrato", "Factura", "Recibo", "Informe", "Informe de calidad", "Certificado", "Guía de remisión", "Memorando"].map(t => [t, t]) },
          { nombre: "numero", etiqueta: "Número", requerido: true, placeholder: "Ej.: E001-245" },
          { nombre: "fecha", etiqueta: "Fecha", tipo: "date", requerido: true, valor: corte, min: E.FECHA_MIN, max: E.FECHA_MAX },
          { nombre: "responsable", etiqueta: "Responsable", tipo: "select", requerido: true, opciones: U.opcTrabajadores() },
          { nombre: "descripcion", etiqueta: "Descripción", tipo: "textarea", requerido: true, ancho: true },
          { nombre: "estado", etiqueta: "Estado inicial", tipo: "select", vacio: false, valor: "Registrado", opciones: [["Registrado", "Registrado"], ["En revisión", "En revisión"]] },
        ],
        guardar: v => E.Acciones.nuevoDocumento(v),
        exito: r => "Documento " + r.id + " registrado.",
      }));
      return;
    }

    // Por responsable: carga de trabajo y cumplimiento
    const filas = D.trabajadores.map(t => {
      const suyas = D.tareas.filter(x => x.responsable === t.id);
      const delPeriodo = suyas.filter(x => C.en(x.fecha_vencimiento, ini, fin));
      const aTiempo = delPeriodo.filter(x => x.estado === "Completada" && x.fecha_cierre <= x.fecha_vencimiento);
      return {
        id: t.id, nombre: t.nombre, cargo: t.cargo, area: t.area,
        total: suyas.length, abiertas: suyas.filter(x => x.estado !== "Completada").length,
        vencidas: suyas.filter(x => x.estado !== "Completada" && x.fecha_vencimiento < corte).length,
        periodo: delPeriodo.length,
        cumplimiento: delPeriodo.length ? C.redondear(aTiempo.length / delPeriodo.length * 100, 1) : null,
        docs: D.documentos.filter(d => d.responsable === t.id && C.en(d.fecha, ini, fin)).length,
      };
    });
    html += '<section class="bloque"><header><div><h2>Carga y cumplimiento por responsable</h2><p class="sub">Cumplimiento = tareas del periodo cerradas a tiempo / tareas que vencen en el periodo.</p></div></header><div id="t-resp"></div></section>';
    cont.innerHTML = html;
    U.tabla(cont.querySelector("#t-resp"), {
      buscar: false, porPagina: 20, filas: () => filas,
      cols: [
        { c: "nombre", t: "Responsable" }, { c: "cargo", t: "Cargo" }, { c: "area", t: "Área" },
        { c: "total", t: "Tareas", f: "num" }, { c: "abiertas", t: "Abiertas", f: "num" },
        { c: "vencidas", t: "Vencidas", f: "num", v: f => f.vencidas ? U.tag(String(f.vencidas)) : "0" },
        { c: "periodo", t: "Del periodo", f: "num" },
        { c: "cumplimiento", t: "Cumplimiento", f: "pct", v: f => f.cumplimiento == null ? "—" : U.pct(f.cumplimiento) },
        { c: "barra", t: "", v: f => f.cumplimiento == null ? "" : U.avance(f.cumplimiento) },
        { c: "docs", t: "Documentos", f: "num" },
      ],
    });
  },
};
