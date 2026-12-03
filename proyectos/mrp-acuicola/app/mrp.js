// Motor MRP en JavaScript: misma lógica que scripts/modelo.py (se comprueba en web/app/prueba.html)
(function () {
  function redondeo6(x) { return Math.round(x * 1e6) / 1e6; }

  function necesidadBruta(codigo, merma, mps, bom, semanas) {
    const fila = [];
    for (let s = 0; s < semanas; s++) {
      let base = 0;
      for (const a in bom) base += (mps[a] ? mps[a][s] || 0 : 0) * (bom[a][codigo] || 0);
      fila.push(Math.ceil(redondeo6(base * (1 + merma))));
    }
    return fila;
  }

  function lote(neta, multiplo) { return neta <= 0 ? 0 : Math.ceil(neta / multiplo) * multiplo; }

  // mat: {codigo, merma, ss, multiplo, plazo}; disponibleInicial: stock con el que se empieza
  function mrpMaterial(mat, disponibleInicial, mps, bom, recepciones, semanas) {
    const bruta = necesidadBruta(mat.codigo, mat.merma, mps, bom, semanas);
    const rec = recepciones[mat.codigo] || {};
    const programadas = [], disponible = [], neta = [], recepcion = [];
    let anterior = disponibleInicial;
    for (let s = 0; s < semanas; s++) {
      programadas.push(rec[String(s + 1)] || 0);
      const sinPedir = anterior + programadas[s] - bruta[s];
      const n = Math.max(0, mat.ss - sinPedir);
      const r = lote(n, mat.multiplo);
      anterior = sinPedir + r;
      neta.push(n); recepcion.push(r); disponible.push(anterior);
    }
    const liberacion = new Array(semanas).fill(0), vencidas = [];
    recepcion.forEach(function (r, s) {
      if (!r) return;
      const sl = s - mat.plazo;
      if (sl >= 0) liberacion[sl] += r; else vencidas.push({ semana_necesaria: s + 1, cantidad: r });
    });
    return { codigo: mat.codigo, bruta, programadas, disponible, neta,
             recepcion_planificada: recepcion, liberacion, vencidas, ss: mat.ss, plazo: mat.plazo };
  }

  // Materiales que pide 1 requerimiento de campo: unidades x BOM x (1 + merma)
  function materialesDeActividad(actividad, unidades, bom, materiales) {
    const lista = [];
    const receta = bom[actividad] || {};
    for (const cod in receta) {
      const mat = materiales.find(function (m) { return m.codigo === cod; });
      lista.push({ codigo: cod, cantidad: Math.ceil(redondeo6(receta[cod] * unidades * (1 + mat.merma))) });
    }
    return lista;
  }

  window.MRP = { necesidadBruta, lote, mrpMaterial, materialesDeActividad };
})();
