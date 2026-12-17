// Cada sección es una pantalla. La dirección (#cursos, #wikirace) dice cuál se ve, así que
// los enlaces y el botón de atrás funcionan igual que siempre. Sin JavaScript queda todo seguido.
(() => {
  const pantallas = [...document.querySelectorAll('main > section')];
  const proyectos = [...document.querySelectorAll('.proyecto')];
  const menu = [...document.querySelectorAll('.borde nav a')];
  const alas = document.querySelector('.alas');
  const titulo = document.title;
  let actual = -1, ultimo = proyectos[0], primera = true;

  const centrar = (tira, a) => tira.scrollTo({ left: a.offsetLeft - (tira.clientWidth - a.offsetWidth) / 2 });

  // Al pie de cada proyecto, el anterior y el siguiente.
  proyectos.forEach((p, i) => {
    const pie = document.createElement('p');
    pie.className = 'vecinos';
    for (const [k, clase] of [[i - 1, 'previo'], [i + 1, 'proximo']]) {
      const otro = proyectos[k];
      if (!otro) continue;
      const a = document.createElement('a');
      a.href = `#${otro.id}`;
      a.className = clase;
      a.textContent = `${clase === 'previo' ? 'Anterior' : 'Siguiente'}: ${otro.querySelector('h3').textContent}`;
      pie.append(a);
    }
    p.append(pie);
  });

  function ir() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id === 'contenido' && actual >= 0) return;
    const destino = document.getElementById(id);
    const proyecto = destino?.closest('.proyecto');
    const pantalla = destino?.closest('main > section') || pantallas[0];
    const orden = pantallas.indexOf(pantalla);
    if (proyecto) ultimo = proyecto;
    const lugar = orden * 100 + (pantalla.id === 'proyectos' ? proyectos.indexOf(ultimo) : 0);
    const sentido = Math.sign(lugar - actual);
    const cambio = actual < 0 || Math.floor(actual / 100) !== orden;
    actual = lugar;

    for (const p of pantallas) p.hidden = p !== pantalla;
    for (const p of proyectos) {
      p.hidden = p !== ultimo;
      if (p.hidden || pantalla.id !== 'proyectos') p.querySelector('video')?.pause();
    }
    for (const a of menu) {
      const es = a.hash === `#${pantalla.id}`;
      if (es) { a.setAttribute('aria-current', 'page'); centrar(a.parentElement, a); } else a.removeAttribute('aria-current');
    }
    for (const a of alas.children) {
      const es = a.hash === `#${ultimo.id}`;
      if (es) { a.setAttribute('aria-current', 'page'); centrar(alas, a); } else a.removeAttribute('aria-current');
    }
    const cabeza = pantalla.id === 'proyectos' ? ultimo.querySelector('h3') : pantalla.querySelector('h1, h2');
    document.title = orden === 0 ? titulo : `${cabeza.textContent}, ${titulo}`;
    scrollTo(0, 0);
    dispatchEvent(new CustomEvent('seccion', { detail: { portada: orden === 0, nivel: orden ? 0.2 + 0.75 * orden / (pantallas.length - 1) : 0, sentido } }));

    if (!primera) {
      const entra = cambio ? pantalla : ultimo;
      entra.style.setProperty('--sentido', sentido);
      entra.classList.remove('entra');
      void entra.offsetWidth;
      entra.classList.add('entra');
      // Quien navega con teclado o lector de pantalla sigue desde el título nuevo.
      if (cambio || document.activeElement?.closest('.vecinos')) {
        cabeza.tabIndex = -1;
        cabeza.focus({ preventScroll: true });
      }
    }
    primera = false;
  }
  addEventListener('hashchange', ir);

  // En el celular las columnas se ven de a una.
  for (const columnas of document.querySelectorAll('.tres')) {
    const grupo = document.createElement('div');
    grupo.className = 'partes chips';
    grupo.setAttribute('role', 'group');
    grupo.setAttribute('aria-label', 'Elegir una parte');
    const partes = [...columnas.children];
    const elegir = (k) => partes.forEach((p, i) => {
      p.classList.toggle('activa', i === k);
      grupo.children[i].setAttribute('aria-pressed', i === k);
    });
    partes.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.dataset.parte;
      b.addEventListener('click', () => elegir(i));
      grupo.append(b);
    });
    columnas.before(grupo);
    elegir(0);
  }

  // Flechas del teclado para pasar de un proyecto a otro.
  addEventListener('keydown', (e) => {
    if (document.getElementById('proyectos').hidden || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest('input, textarea, video, pre, .demo')) return;
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const otro = paso && proyectos[proyectos.indexOf(ultimo) + paso];
    if (!otro) return;
    e.preventDefault();
    const enAlas = document.activeElement?.closest('.alas');
    location.hash = otro.id;
    if (enAlas) alas.querySelector(`[href="#${otro.id}"]`).focus({ preventScroll: true });
  });

  ir();
})();

// Repositorios: un carril a la vez, y la búsqueda los recorre todos.
(() => {
  const campo = document.getElementById('filtro');
  const cuenta = document.getElementById('cuenta');
  const caja = document.querySelector('.pileta-repos');
  if (!campo) return;
  const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const carriles = [...caja.querySelectorAll('.carril')].map((nodo) => ({
    nodo,
    nombre: nodo.querySelector('h3').lastChild.textContent,
    filas: [...nodo.querySelectorAll('li')].map((li) => ({ li, texto: plano(li.textContent) })),
  }));
  const total = carriles.reduce((n, c) => n + c.filas.length, 0);
  let elegido = 0;

  const lista = document.createElement('div');
  lista.className = 'salidas';
  lista.setAttribute('role', 'group');
  lista.setAttribute('aria-label', 'Elegir un tema');
  const botones = carriles.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const n = document.createElement('span');
    n.className = 'num';
    n.setAttribute('aria-hidden', 'true');
    n.textContent = i + 1;
    const cuantos = document.createElement('span');
    cuantos.className = 'cuantos';
    b.append(n, c.nombre, cuantos);
    b.addEventListener('click', () => { elegido = i; campo.value = ''; mostrar(); });
    lista.append(b);
    return b;
  });
  caja.prepend(lista);

  const chips = [...document.querySelectorAll('.buscar .chips button')];
  for (const c of chips) c.addEventListener('click', () => {
    campo.value = c.getAttribute('aria-pressed') === 'true' ? '' : c.textContent;
    mostrar();
  });

  function mostrar() {
    const q = plano(campo.value.trim());
    for (const c of chips) c.setAttribute('aria-pressed', plano(c.textContent) === q);
    let visibles = 0;
    carriles.forEach((c, i) => {
      const todo = plano(c.nombre).includes(q);
      let n = 0;
      for (const f of c.filas) {
        const ok = todo || f.texto.includes(q);
        f.li.hidden = !ok;
        if (ok) n++;
      }
      c.nodo.hidden = q ? n === 0 : i !== elegido;
      botones[i].setAttribute('aria-pressed', !q && i === elegido);
      botones[i].lastChild.textContent = n;
      botones[i].classList.toggle('vacio', n === 0);
      visibles += n;
    });
    caja.classList.toggle('buscando', q !== '');
    const b = botones[elegido];
    lista.scrollTo({ left: b.offsetLeft - (lista.clientWidth - b.offsetWidth) / 2 });
    cuenta.textContent = !q ? `${total} repositorios`
      : visibles === 0 ? 'Ninguno coincide. Prueba con un lenguaje, como «Elixir».'
      : visibles === 1 ? '1 repositorio' : `${visibles} repositorios`;
  }
  campo.addEventListener('input', mostrar);
  mostrar();
})();

// Experiencia: cada trabajo es un carril en el tiempo, y la cartela cuenta el que se elige.
(() => {
  const linea = document.querySelector('.linea');
  if (!linea) return;
  const filas = [...linea.children];
  const mes = (t) => { const [a, m] = t.split('-').map(Number); return a * 12 + m - 1; };
  const hoy = new Date();
  const ahora = hoy.getFullYear() * 12 + hoy.getMonth();
  const inicio = Math.min(...filas.map((f) => mes(f.dataset.desde)));
  const fin = Math.max(ahora, ...filas.map((f) => (f.dataset.hasta ? mes(f.dataset.hasta) : 0))) + 1;
  const pct = (m) => `${((m - inicio) / (fin - inicio) * 100).toFixed(2)}%`;

  const tiempo = document.createElement('div');
  tiempo.className = 'tiempo';
  const anios = document.createElement('div');
  anios.className = 'anios';
  anios.setAttribute('aria-hidden', 'true');
  for (let a = Math.ceil(inicio / 12); a * 12 < fin; a++) {
    const s = document.createElement('span');
    s.textContent = a;
    s.style.left = pct(a * 12);
    anios.append(s);
  }
  tiempo.append(anios);
  const botones = filas.map((f) => {
    const b = document.createElement('button');
    b.type = 'button';
    const nombre = document.createElement('span');
    nombre.textContent = f.querySelector('h3').textContent;
    const pista = document.createElement('span');
    pista.className = 'pista';
    const barra = document.createElement('i');
    const a = mes(f.dataset.desde), z = f.dataset.hasta ? mes(f.dataset.hasta) + 1 : fin;
    barra.style.left = pct(a);
    barra.style.width = `${((z - a) / (fin - inicio) * 100).toFixed(2)}%`;
    if (!f.dataset.hasta) barra.className = 'sigue';
    pista.append(barra);
    b.append(nombre, pista);
    b.addEventListener('click', () => elegir(f));
    tiempo.append(b);
    return b;
  });
  linea.before(tiempo);
  linea.setAttribute('aria-live', 'polite');
  function elegir(f) {
    filas.forEach((o, i) => { o.hidden = o !== f; botones[i].setAttribute('aria-pressed', o === f); });
  }
  elegir(filas[1]);
})();
