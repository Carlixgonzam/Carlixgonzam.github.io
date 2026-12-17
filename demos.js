// Demo de SwimmingDSL: la gramática de sesiones de src/SwimSyntax.rsc, reducida,
// con las mismas fórmulas de distancia y tiempo de src/Semantics.rsc.
(() => {
  const demo = document.getElementById('demo-nado');
  if (!demo) return;
  const editor = demo.querySelector('textarea');
  const marca = demo.querySelector('.linea-activa');
  const pileta = demo.querySelector('.pileta');
  const resumen = demo.querySelector('.resumen');
  const nadar = demo.querySelector('.nadar');
  const volver = demo.querySelector('.volver');
  const ejemplo = editor.value;
  const quieta = matchMedia('(prefers-reduced-motion: reduce)');

  const ESTILO = { freestyle: 'libre', backstroke: 'espalda', breaststroke: 'pecho', butterfly: 'mariposa' };
  const RITMO = { easy: 'suave', moderate: 'medio', hard: 'fuerte' };
  const EQUIPO = { fins: 'aletas', paddles: 'paletas', board: 'tabla', pullbuoy: 'pullbuoy', snorkel: 'snorkel' };
  const TECNICA = ['catchup', 'onesided', 'fingertip', 'sixKick', 'sculling'];
  // Combinaciones que acepta la gramática: Style, Intensity, Pace, Equipment, Target.
  const NADO = new Set(['SIPET', 'SIPE', 'SIPT', 'SIP', 'SIE', 'SI', 'SP', 'IPE', 'IP', 'IE', 'P', '']);
  const PATADA = new Set(['IE', 'I', 'E', '']);

  function leer(codigo) {
    const fichas = [];
    codigo.split('\n').forEach((l, i) => {
      for (const m of l.matchAll(/[A-Za-z][A-Za-z0-9_]*|\d+|[^\s]/g)) fichas.push({ v: m[0], n: i + 1 });
    });
    let k = 0;
    const ver = () => fichas[k]?.v;
    const linea = () => (fichas[k] || fichas[k - 1] || { n: 1 }).n;
    const fallo = (que) => { throw { n: linea(), m: ver() === undefined ? `${que}, pero el código se acaba` : `${que}, pero dice «${ver()}»` }; };
    const toma = (v) => { if (ver() !== v) fallo(`falta «${v}»`); k++; };
    const num = () => { if (!/^\d+$/.test(ver() || '')) fallo('falta un número'); return +fichas[k++].v; };

    function ejercicio() {
      const ex = { tipo: ver(), partes: [] };
      let forma = '';
      if (ex.tipo === 'drill') {
        k++;
        if (!TECNICA.includes(ver())) fallo(`falta el ejercicio de técnica (${TECNICA.join(', ')})`);
        ex.tecnica = fichas[k++].v;
      } else if (ex.tipo === 'swim' || ex.tipo === 'kick') k++;
      else fallo('esperaba swim, kick o drill');
      ex.metros = num();
      toma('m');
      for (;;) {
        const v = ver();
        if (ESTILO[v]) { forma += 'S'; ex.partes.push(ESTILO[v]); k++; }
        else if (RITMO[v]) { forma += 'I'; ex.ritmo = v; ex.partes.push(RITMO[v]); k++; }
        else if (v === 'pace') { forma += 'P'; k++; ex.pace = num(); }
        else if (v === 'with') {
          forma += 'E'; k++;
          if (!EQUIPO[ver()]) fallo('falta el equipo (fins, paddles, board, pullbuoy o snorkel)');
          ex.partes.push(`con ${EQUIPO[fichas[k++].v]}`);
        } else if (v === 'target') { forma += 'T'; k++; num(); toma(':'); num(); }
        else break;
      }
      const vale = ex.tipo === 'swim' ? NADO.has(forma) : ex.tipo === 'kick' ? PATADA.has(forma) : forma === '' || forma === 'I';
      if (!vale) { k--; throw { n: linea(), m: 'esas opciones no van juntas o van en otro orden' }; }
      return ex;
    }
    function bloque() {
      const n = linea();
      if (!/^\d+$/.test(ver() || '')) return { n, veces: 1, descanso: 0, ex: ejercicio() };
      const veces = num();
      if (!veces) { k--; throw { n, m: 'las repeticiones deben ser más de cero' }; }
      if (veces > 100) { k--; throw { n, m: 'en esta demo caben hasta 100 repeticiones' }; }
      toma('x');
      const ex = ejercicio();
      let descanso = 0;
      if (ver() === 'rest') { k++; descanso = num(); toma('s'); }
      return { n, veces, descanso, ex };
    }
    toma('session');
    if (!/^[A-Za-z]/.test(ver() || '')) fallo('falta el nombre de la sesión');
    k++;
    toma('{');
    const bloques = [];
    const seccion = (v) => ['warmup', 'main', 'cooldown'].includes(v);
    const secciones = seccion(ver());
    while (ver() !== '}') {
      if (secciones) {
        if (!seccion(ver())) fallo('esperaba warmup, main o cooldown');
        k++;
        toma('{');
        while (ver() !== '}') bloques.push(bloque());
        k++;
      } else bloques.push(bloque());
    }
    k++;
    if (k < fichas.length) fallo('la sesión ya terminó');
    return bloques;
  }

  const metros = (b) => b.veces * b.ex.metros;
  const segundos = (b) => b.veces * Math.floor(b.ex.metros * (b.ex.pace || 0) / 100) + (b.veces - 1) * b.descanso;
  const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const NOMBRE = { swim: 'nado', kick: 'patada', drill: 'técnica' };
  let filas = [], id = 0;

  function parar() {
    cancelAnimationFrame(id);
    id = 0;
    nadar.textContent = 'Nadar la sesión';
    marca.hidden = true;
    pileta.querySelector('.nadador')?.remove();
  }
  function revisar() {
    parar();
    let bloques;
    try {
      bloques = leer(editor.value);
      if (!bloques.length) throw { n: 1, m: 'la sesión está vacía' };
    } catch (e) {
      if (e.n === undefined) throw e;
      demo.classList.add('con-error');
      resumen.textContent = `Línea ${e.n}: ${e.m}.`;
      ponerMarca(e.n);
      nadar.disabled = true;
      return;
    }
    demo.classList.remove('con-error');
    nadar.disabled = false;
    const mayor = Math.max(...bloques.map(metros), 1);
    pileta.replaceChildren();
    filas = bloques.map((b) => {
      const li = document.createElement('li');
      const txt = document.createElement('span');
      txt.textContent = `${b.veces > 1 ? `${b.veces} × ` : ''}${b.ex.metros} m de ${[NOMBRE[b.ex.tipo], ...b.ex.partes].join(', ')}`;
      const tramo = document.createElement('div');
      tramo.className = `tramo ${b.ex.ritmo || ''}`;
      tramo.style.width = `${Math.max(metros(b) / mayor * 100, 3)}%`;
      const n = Math.min(b.veces, 40);
      const barras = Array.from({ length: n }, () => {
        const i = document.createElement('i');
        i.append(document.createElement('b'));
        tramo.append(i);
        return i.firstChild;
      });
      li.append(txt, tramo);
      pileta.append(li);
      return { b, tramo, barras };
    });
    const m = bloques.reduce((s, b) => s + metros(b), 0);
    const s = bloques.reduce((t, b) => t + segundos(b), 0);
    resumen.textContent = `${m.toLocaleString('es-CO')} metros${s ? `, unos ${reloj(s)} minutos con los ritmos y descansos escritos` : ''}.`;
  }
  function ponerMarca(n) {
    const est = getComputedStyle(editor);
    marca.hidden = false;
    marca.style.transform = `translateY(${parseFloat(est.paddingTop) + (n - 1) * parseFloat(est.lineHeight) - editor.scrollTop}px)`;
  }
  const llenar = (f, p) => f.barras.forEach((b, i) => {
    b.style.transform = `scaleX(${Math.max(0, Math.min(1, p * f.barras.length - i))})`;
  });

  nadar.addEventListener('click', () => {
    if (id) { parar(); filas.forEach((f) => llenar(f, 0)); return; }
    filas.forEach((f) => llenar(f, 0));
    if (quieta.matches) { filas.forEach((f) => llenar(f, 1)); return; }
    nadar.textContent = 'Parar';
    const nadador = document.createElement('div');
    nadador.className = 'nadador';
    let i = -1, inicio = 0, dura = 0;
    const paso = (ahora) => {
      if (i < 0 || ahora - inicio >= dura) {
        if (i >= 0) llenar(filas[i], 1);
        if (++i >= filas.length) { parar(); return; }
        inicio = ahora;
        dura = Math.max(650, Math.min(2600, metros(filas[i].b) * 2.6));
        filas[i].tramo.append(nadador);
        ponerMarca(filas[i].b.n);
      }
      const p = Math.min((ahora - inicio) / dura, 1);
      llenar(filas[i], p);
      nadador.style.left = `max(36px, ${p * 100}%)`;
      nadador.style.setProperty('--brazada', Math.sin(ahora / 90));
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
  });
  volver.addEventListener('click', () => { editor.value = ejemplo; revisar(); });
  editor.addEventListener('input', revisar);
  editor.addEventListener('scroll', () => { if (!id) marca.hidden = true; });
  demo.classList.add('lista');
  revisar();
})();

// Demo de Rascal Automata: EndsIn01, de examples/2-nfa.auto.
(() => {
  const demo = document.getElementById('demo-automata');
  if (!demo) return;
  const entrada = demo.querySelector('input');
  const cinta = demo.querySelector('.cinta');
  const estado = demo.querySelector('.estado');
  const correr = demo.querySelector('.correr');
  const paso = demo.querySelector('.paso');
  const ARCOS = [['A', '0', 'A'], ['A', '1', 'A'], ['A', '0', 'B'], ['B', '1', 'C']];
  let pos = 0, vivos = new Set(['A']), usados = [], id = 0;

  const lista = (s) => [...s].sort().join(' y ') || 'ninguno';
  function pintar() {
    const w = entrada.value;
    cinta.replaceChildren(...[...w].map((c, i) => {
      const s = document.createElement('span');
      s.textContent = c;
      if (i < pos) s.className = 'leida';
      if (i === pos - 1) s.className = 'actual';
      return s;
    }));
    for (const g of demo.querySelectorAll('[data-nodo]')) g.classList.toggle('vivo', vivos.has(g.dataset.nodo));
    for (const g of demo.querySelectorAll('[data-arco]')) g.classList.toggle('vivo', usados.includes(g.dataset.arco));
    const fin = pos === w.length;
    demo.classList.toggle('acepta', fin && vivos.has('C'));
    estado.textContent = !w ? 'Escribe una cadena de ceros y unos.'
      : pos === 0 ? 'Empieza en A.'
      : fin ? (vivos.has('C') ? 'Aceptada: termina en 01.' : `Rechazada: quedó en ${lista(vivos)}, y ninguno es final.`)
      : `Leyó ${w[pos - 1]}. Puede estar en ${lista(vivos)}.`;
    paso.disabled = correr.disabled = !w;
  }
  function reiniciar() {
    clearInterval(id);
    id = 0;
    correr.textContent = 'Correr';
    pos = 0;
    vivos = new Set(['A']);
    usados = [];
  }
  function avanzar() {
    const w = entrada.value;
    if (pos >= w.length) reiniciar();
    const arcos = ARCOS.filter(([de, c]) => vivos.has(de) && c === w[pos]);
    vivos = new Set(arcos.map((a) => a[2]));
    usados = arcos.map(([de, , a]) => de + a);
    pos++;
    pintar();
  }
  entrada.addEventListener('input', () => {
    entrada.value = entrada.value.replace(/[^01]/g, '');
    reiniciar();
    pintar();
  });
  paso.addEventListener('click', () => { if (id) { clearInterval(id); id = 0; correr.textContent = 'Correr'; } avanzar(); });
  correr.addEventListener('click', () => {
    if (id) { reiniciar(); pintar(); return; }
    reiniciar();
    pintar();
    correr.textContent = 'Parar';
    id = setInterval(() => {
      avanzar();
      if (pos >= entrada.value.length) { clearInterval(id); id = 0; correr.textContent = 'Correr'; }
    }, 750);
  });
  entrada.form?.addEventListener('submit', (e) => { e.preventDefault(); if (!correr.disabled) correr.click(); });
  pintar();
})();

// Salas de CS Museum: cada botón pone su animación.
(() => {
  const demo = document.getElementById('demo-museo');
  if (!demo) return;
  const video = demo.querySelector('video');
  const raiz = video.src.slice(0, video.src.lastIndexOf('/') + 1);
  const botones = [...demo.querySelectorAll('button')];
  for (const b of botones) {
    b.addEventListener('click', () => {
      for (const o of botones) o.setAttribute('aria-pressed', o === b);
      video.poster = `${raiz}${b.dataset.sala}.jpg`;
      video.src = `${raiz}${b.dataset.sala}.mp4`;
      video.setAttribute('aria-label', `Animación de la sala: ${b.textContent}`);
      video.play().catch(() => {});
    });
  }
})();

// Demo de ArchGuard-M3: examples/sample.arch con las reglas de src/check/DriftValidator.rsc.
(() => {
  const demo = document.getElementById('demo-arch');
  if (!demo) return;
  const PERMITE = { orders: ['payments', 'inventory'], inventory: ['database'] };
  const PROHIBE = { orders: ['analytics'], payments: ['orders'] };
  const ESPERA = { payments: ['database'] };
  const botones = [...demo.querySelectorAll('[data-de]')];
  const estado = demo.querySelector('.estado');
  const lista = demo.querySelector('.hallazgos');

  function revisar() {
    const usa = {};
    for (const b of botones) if (b.getAttribute('aria-pressed') === 'true') (usa[b.dataset.de] ??= []).push(b.dataset.a);
    const tiene = (de, a) => (usa[de] || []).includes(a);
    const hallazgos = [];
    const clase = {};
    for (const [de, v] of Object.entries(PROHIBE)) for (const a of v) if (tiene(de, a)) {
      hallazgos.push([10, `${de} usa ${a}, y está prohibido`]);
      clase[`${de}-${a}`] = 'mala';
    }
    for (const [de, v] of Object.entries(PERMITE)) for (const a of usa[de] || []) if (!v.includes(a)) {
      hallazgos.push([5, `${de} usa ${a}, que no está entre lo permitido`]);
      clase[`${de}-${a}`] ??= 'dudosa';
    }
    for (const [de, v] of Object.entries(ESPERA)) for (const a of v) if (!tiene(de, a)) {
      hallazgos.push([1, `falta que ${de} use ${a}`]);
      clase[`${de}-${a}`] = 'falta';
    }
    const alcanza = (de, meta, vistos = new Set()) => (usa[de] || []).some((a) => a === meta || (!vistos.has(a) && alcanza(a, meta, vistos.add(a))));
    const ciclo = ['analytics', 'database', 'inventory', 'orders', 'payments'].filter((n) => alcanza(n, n));
    if (ciclo.length) hallazgos.push([10, `hay un ciclo entre ${ciclo.slice(0, -1).join(', ')} y ${ciclo.at(-1)}`]);

    for (const p of demo.querySelectorAll('[data-arista]')) {
      const [de, a] = p.dataset.arista.split('-');
      p.setAttribute('class', `dep ${tiene(de, a) ? 'hay' : ''} ${clase[p.dataset.arista] || ''}`);
    }
    for (const g of demo.querySelectorAll('[data-servicio]')) g.classList.toggle('ciclo', ciclo.includes(g.dataset.servicio));
    const deuda = hallazgos.reduce((s, h) => s + h[0], 0);
    estado.textContent = deuda ? `Deuda técnica: ${deuda} ${deuda === 1 ? 'punto' : 'puntos'}` : 'Deuda técnica: 0 puntos. El código cumple las reglas.';
    lista.replaceChildren(...hallazgos.map(([n, m]) => {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = `+${n}`;
      li.append(b, ` ${m}`);
      return li;
    }));
  }
  for (const b of botones) b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    revisar();
  });
  revisar();
})();

// Demo de WikiRace: un coordinador reparte caminos, los procesos piden trabajo al quedar
// libres y, si uno se cae, su camino vuelve al frente de la cola, como en search.ex.
(() => {
  const demo = document.getElementById('demo-wiki');
  if (!demo) return;
  const ENLACES = {
    'Natación': 'Piscina|Juegos Olímpicos|Agua|Brazada|Deporte|Cronómetro',
    'Piscina': 'Agua|Cloro|Azulejo|Natación', 'Juegos Olímpicos': 'Grecia|Deporte|Atletismo|París',
    'Agua': 'Hidrógeno|Río|Química|Hielo', 'Brazada': 'Mariposa|Natación|Hombro', 'Deporte': 'Fútbol|Atletismo|Salud',
    'Cronómetro': 'Reloj|Tiempo|Relojería', 'Cloro': 'Química|Sal', 'Azulejo': 'Mosaico|Geometría',
    'Grecia': 'Atenas|Filosofía|Alfabeto griego', 'Atletismo': 'Maratón|Deporte', 'París': 'Torre Eiffel|Sena',
    'Hidrógeno': 'Química|Estrella', 'Río': 'Agua|Delta', 'Química': 'Tabla periódica|Molécula', 'Hielo': 'Glaciar|Agua',
    'Mariposa': 'Insecto|Oruga', 'Hombro': 'Anatomía', 'Fútbol': 'Balón|Mundial', 'Salud': 'Medicina',
    'Reloj': 'Engranaje|Péndulo|Tiempo', 'Tiempo': 'Física|Calendario', 'Relojería': 'Suiza|Engranaje', 'Sal': 'Mar',
    'Mosaico': 'Teselado|Roma', 'Geometría': 'Euclides|Teselado', 'Filosofía': 'Lógica|Aristóteles',
    'Alfabeto griego': 'Letra|Fonética', 'Engranaje': 'Máquina', 'Física': 'Energía', 'Lógica': 'Aristóteles|Lenguaje formal',
    'Máquina': 'Motor|Máquina de Turing', 'Lenguaje formal': 'Gramática|Autómata finito', 'Máquina de Turing': 'Alan Turing|Autómata finito',
  };
  const META = 'Autómata finito';
  const VECINOS = new Set(['Lenguaje formal', 'Máquina de Turing']);
  const caja = demo.querySelector('.procesos');
  const boton = demo.querySelector('.correr');
  const estado = demo.querySelector('.estado');
  const dato = (n) => demo.querySelector(`[data-n="${n}"]`);
  let alta, cola, vistos, procesos, leidas, caidos, activa = false;

  const azar = (a, b) => a + Math.random() * (b - a);
  const contar = () => {
    dato('leidas').textContent = leidas;
    dato('cola').textContent = alta.length + cola.length;
    dato('caidos').textContent = caidos;
  };
  function repartir() {
    if (!activa) return;
    for (const p of procesos) {
      if (p.camino || p.caido) continue;
      const camino = alta.shift() || cola.shift();
      if (!camino) { p.b.textContent = 'libre'; p.b.className = ''; continue; }
      p.camino = camino;
      const dura = azar(700, 1900);
      p.b.textContent = camino.at(-1);
      p.b.className = 'lee';
      p.b.style.setProperty('--dura', `${dura}ms`);
      p.reloj = setTimeout(() => leer(p), dura);
    }
    contar();
    if (procesos.every((p) => !p.camino && !p.caido)) terminar('No quedan caminos por explorar.');
  }
  function leer(p) {
    const camino = p.camino;
    p.camino = null;
    leidas++;
    for (const a of (ENLACES[camino.at(-1)] || '').split('|')) {
      if (!a || vistos.has(a)) continue;
      vistos.add(a);
      const nuevo = [...camino, a];
      if (a === META) {
        contar();
        p.b.className = 'gana';
        terminar(`Camino encontrado: ${nuevo.join(', ')}.`);
        return;
      }
      (VECINOS.has(a) ? alta : cola).push(nuevo);
    }
    repartir();
  }
  function tumbar(p) {
    if (!activa || p.caido) return;
    clearTimeout(p.reloj);
    caidos++;
    if (p.camino) {
      cola.unshift(p.camino);
      estado.textContent = `Se cayó el proceso que leía «${p.camino.at(-1)}». El camino volvió a la cola.`;
    } else estado.textContent = 'Se cayó un proceso libre. El coordinador crea otro.';
    p.camino = null;
    p.caido = true;
    p.b.textContent = 'caído';
    p.b.className = 'caido';
    repartir();
    p.reloj = setTimeout(() => { p.caido = false; repartir(); }, 900);
  }
  function terminar(mensaje) {
    activa = false;
    for (const p of procesos) {
      clearTimeout(p.reloj);
      p.camino = null;
      p.caido = false;
      if (p.b.className !== 'gana') { p.b.className = ''; p.b.textContent = 'libre'; }
    }
    estado.textContent = mensaje;
    boton.textContent = 'Otra carrera';
  }
  procesos = Array.from({ length: 8 }, () => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'libre';
    caja.append(b);
    const p = { b, camino: null, caido: false, reloj: 0 };
    b.addEventListener('click', () => tumbar(p));
    return p;
  });
  boton.addEventListener('click', () => {
    if (activa) { terminar('Carrera detenida.'); return; }
    alta = [];
    cola = [['Natación']];
    vistos = new Set(['Natación']);
    leidas = caidos = 0;
    activa = true;
    boton.textContent = 'Parar';
    estado.textContent = 'Buscando. Un clic en un proceso lo tumba.';
    repartir();
  });
})();
