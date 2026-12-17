// El agua se agita al cargar y cuando el puntero la cruza, y luego se calma.
(() => {
  const olas = document.getElementById('olas');
  const piscina = document.querySelector('.piscina');
  if (!olas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const calma = innerWidth < 700 ? 18 : 46;
  let fuerza = calma * 2.6;
  let activo = false;
  const paso = () => {
    fuerza += (calma - fuerza) * 0.035;
    olas.setAttribute('scale', fuerza.toFixed(2));
    if (Math.abs(fuerza - calma) > 0.3) requestAnimationFrame(paso);
    else activo = false;
  };
  const agitar = (extra) => {
    fuerza = Math.min(fuerza + extra, calma * 2.6);
    if (!activo) { activo = true; requestAnimationFrame(paso); }
  };
  agitar(0);
  piscina.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') agitar(Math.min(Math.hypot(e.movementX, e.movementY) * 0.08, 4));
  });
})();

// Filtro de repositorios.
(() => {
  const campo = document.getElementById('filtro');
  const cuenta = document.getElementById('cuenta');
  const clase = document.getElementById('clase');
  if (!campo) return;
  const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const grupos = [...document.querySelectorAll('.carril'), clase].map((nodo) => ({
    nodo,
    titulo: plano((nodo.querySelector('h3') || nodo.querySelector('summary')).textContent),
    filas: [...nodo.querySelectorAll('li')].map((li) => ({ li, texto: plano(li.textContent) })),
  }));
  const total = grupos.reduce((n, g) => n + g.filas.length, 0);
  campo.addEventListener('input', () => {
    const q = plano(campo.value.trim());
    let visibles = 0;
    for (const g of grupos) {
      const todo = g.titulo.includes(q);
      let n = 0;
      for (const f of g.filas) {
        const ok = todo || f.texto.includes(q);
        f.li.hidden = !ok;
        if (ok) n++;
      }
      g.nodo.hidden = n === 0;
      visibles += n;
    }
    clase.open = q !== '' && !clase.hidden;
    cuenta.textContent = !q ? `${total} repositorios`
      : visibles === 0 ? 'Ninguno coincide. Prueba con un lenguaje, como «Elixir».'
      : visibles === 1 ? '1 repositorio' : `${visibles} repositorios`;
  });
})();
