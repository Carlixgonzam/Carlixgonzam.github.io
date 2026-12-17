// El nadador del encabezado avanza con la lectura, y el menú marca la sección.
(() => {
  const avance = document.querySelector('.avance');
  if (!avance) return;
  const nadador = avance.firstElementChild;
  let pedido = false;
  const mover = () => {
    pedido = false;
    const total = document.documentElement.scrollHeight - innerHeight;
    avance.style.setProperty('--p', total > 0 ? Math.min(scrollY / total, 1).toFixed(4) : 0);
    nadador.style.setProperty('--brazada', Math.sin(scrollY / 45).toFixed(3));
  };
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(mover); } }, { passive: true });
  addEventListener('resize', mover);
  mover();

  const enlaces = new Map([...document.querySelectorAll('.borde nav a')].map((a) => [a.hash.slice(1), a]));
  const ojo = new IntersectionObserver((cambios) => {
    for (const c of cambios) {
      const a = enlaces.get(c.target.id);
      if (c.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-35% 0px -64% 0px' });
  for (const id of enlaces.keys()) { const s = document.getElementById(id); if (s) ojo.observe(s); }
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
  const chips = [...document.querySelectorAll('.buscar .chips button')];
  for (const c of chips) c.addEventListener('click', () => {
    campo.value = c.getAttribute('aria-pressed') === 'true' ? '' : c.textContent;
    campo.dispatchEvent(new Event('input'));
  });
  campo.addEventListener('input', () => {
    const q = plano(campo.value.trim());
    for (const c of chips) c.setAttribute('aria-pressed', plano(c.textContent) === q);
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
