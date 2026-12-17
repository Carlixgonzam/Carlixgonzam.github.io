// El agua de toda la página. El nombre y las corcheras de la portada se dibujan una
// sola vez como texturas; la GPU pone las baldosas, la luz y el movimiento.
(() => {
  const piscina = document.querySelector('.piscina');
  const boton = document.getElementById('pausa');
  if (!piscina) return;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'agua';
  lienzo.setAttribute('aria-hidden', 'true');
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  const GOTAS = 14;
  const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
  const FRAG = `
    precision highp float;
    uniform vec2 tam; uniform float escala, t, calma, texto, desliz, nombre, hondo;
    uniform vec3 agua;
    uniform sampler2D fondo, flote;
    uniform vec4 gotas[${GOTAS}];

    vec2 ola(vec2 p, float ang, float largo, float vel, float alto) {
      vec2 d = vec2(cos(ang), sin(ang));
      return d * alto * cos(dot(p, d) * 6.2832 / largo + t * vel);
    }
    vec2 oleaje(vec2 p) {
      p += 22. * sin(p.yx * .0075 + t * .35);
      return ola(p, .35, 330., .8, 4.6) + ola(p, 1.9, 210., 1.05, 3.6)
           + ola(p, 2.75, 135., 1.35, 2.1) + ola(p, 4.3, 84., 1.7, .9);
    }
    vec2 ondas(vec2 p) {
      vec2 s = vec2(0.);
      for (int i = 0; i < ${GOTAS}; i++) {
        vec4 g = gotas[i];
        if (g.w <= 0.) continue;
        vec2 v = p - g.xy;
        float d = length(v), r = g.z * 170., e = (d - r) / (26. + r * .16);
        s += v / max(d, 1.) * cos((d - r) * .13) * exp(-e * e - g.z * 1.5) * smoothstep(0., .12, g.z) * g.w;
      }
      return s;
    }
    float luz(vec2 p) {
      vec2 q = mod(p / 560. * 6.2832, 6.2832) - 250., i = q;
      float c = 1., s = t * .45 + 20.;
      for (int n = 0; n < 4; n++) {
        float k = s * (1. - 3.5 / float(n + 1));
        i = q + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
        c += 1. / length(vec2(q.x / (sin(i.x + k) / .005), q.y / (cos(i.y + k) / .005)));
      }
      c = 1.17 - pow(c / 4., 1.4);
      return min(pow(abs(c), 8.), 1.);
    }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, tam.y * escala - gl_FragCoord.y) / escala;
      vec2 o = oleaje(p) * calma, w = ondas(p) * 15. * calma;
      vec2 d = o + w;
      vec2 q = p + d + vec2(0., desliz);
      vec2 m = abs(mod(q + 20., 40.) - 20.);
      vec3 c = agua + .13 * (1. - agua) * (1. - smoothstep(.6, 1.6, min(m.x, m.y)));
      float cabe = nombre * step(q.y, tam.y - 2.);
      vec4 n = texture2D(fondo, q / tam) * cabe;
      c = n.rgb + c * (1. - n.a);
      vec2 s = p + vec2(0., desliz);
      c *= 1. - .3 * texture2D(flote, (s + d * .8 - vec2(5., 15.)) / tam).a * cabe;
      float zona = mix(1., .22, smoothstep(texto - 30., texto + 50., s.y));
      c = mix(c, c * vec3(.3, .5, .6), hondo);
      c += luz(q + d * .5) * .3 * mix(.3, zona, nombre);
      c += dot(w, vec2(-.6, -.8)) * .014;
      vec4 f = texture2D(flote, (s + vec2(0., o.y * .22) + w * .3) / tam) * cabe;
      gl_FragColor = vec4(f.rgb + c * (1. - f.a), 1.);
    }`;
  const compilar = (tipo, fuente) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);
  const U = { tam: u('tam'), escala: u('escala'), t: u('t'), calma: u('calma'), texto: u('texto'), gotas: u('gotas'), desliz: u('desliz'), nombre: u('nombre'), hondo: u('hondo') };
  gl.uniform1i(u('fondo'), 0);
  gl.uniform1i(u('flote'), 1);
  const texturas = [0, 1].map((n) => {
    const x = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + n);
    gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x;
  });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  let ancho = 0, alto = 0, calidad = 1, pintado = false;
  let nombre = 1, metaNombre = 1, hondo = 0, metaHondo = 0;
  const css = getComputedStyle(document.documentElement);
  const color = (n) => css.getPropertyValue(n).trim();
  const hex = parseInt(color('--agua').slice(1), 16);
  gl.uniform3f(u('agua'), (hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255);

  const hoja = (escala) => {
    const c = document.createElement('canvas');
    c.width = Math.round(ancho * escala);
    c.height = Math.round(alto * escala);
    const x = c.getContext('2d');
    x.scale(c.width / ancho, c.height / alto);
    return [c, x];
  };
  const subir = (n, c) => {
    gl.activeTexture(gl.TEXTURE0 + n);
    gl.bindTexture(gl.TEXTURE_2D, texturas[n]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  };

  function pintar() {
    ancho = lienzo.clientWidth;
    alto = lienzo.clientHeight;
    // Con otra sección abierta la portada no tiene medidas: se pinta al volver.
    pintado = !piscina.hidden;
    if (!pintado) { medir(); return; }
    // Las medidas van desde el borde de la página, donde empieza el lienzo.
    const caja = { left: 0, top: -scrollY };
    const limite = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const nitidez = Math.min(devicePixelRatio || 1, 2, limite / ancho, limite / alto);

    const [fondo, x] = hoja(nitidez);
    const pal = [...piscina.querySelectorAll('.nado')];
    const est = getComputedStyle(pal[0]);
    const fs = parseFloat(est.fontSize);
    x.font = `${est.fontWeight} ${fs}px ${est.fontFamily}`;
    const m = x.measureText('Gl');
    for (const nado of pal) {
      const span = nado.firstElementChild;
      const r = span.getBoundingClientRect();
      const texto = span.firstChild;
      const base = r.top - caja.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      x.fillStyle = '#fff';
      // Letra por letra, en la posición que les dio el navegador.
      const rango = document.createRange();
      for (let i = 0; i < texto.length; i++) {
        rango.setStart(texto, i);
        rango.setEnd(texto, i + 1);
        x.fillText(texto.data[i], rango.getBoundingClientRect().left - caja.left, base);
      }
      const n = nado.getBoundingClientRect();
      const x0 = r.right - caja.left + fs * 0.22;
      const x1 = n.right - caja.left - parseFloat(est.paddingRight);
      const y = n.top - caja.top + n.height / 2;
      const g = fs * 0.13;
      x.fillStyle = color('--honda');
      if (x1 - x0 > g) {
        x.fillRect(x0, y - g / 2, x1 - x0, g);
        x.fillRect(x1 - g, y - fs * 0.17, g, fs * 0.34);
      }
    }
    subir(0, fondo);

    const [flote, z] = hoja(nitidez);
    for (const c of piscina.querySelectorAll('.corchera')) {
      const r = c.getBoundingClientRect();
      const y = r.top - caja.top;
      z.fillStyle = 'rgba(5,47,71,.8)';
      z.fillRect(0, y + r.height / 2 - 1, ancho, 2);
      for (let i = 0, k = 0; i < ancho; i += 30, k++) {
        z.fillStyle = k % 2 ? '#fff' : color('--boya');
        z.beginPath();
        if (z.roundRect) z.roundRect(i, y, 26, r.height, 4); else z.rect(i, y, 26, r.height);
        z.fill();
      }
    }
    subir(1, flote);
    gl.uniform1f(U.texto, piscina.querySelector('.superficie').getBoundingClientRect().top - caja.top);
    medir();
  }
  function medir() {
    const escala = Math.min(devicePixelRatio || 1, 1.5) * calidad;
    lienzo.width = Math.round(ancho * escala);
    lienzo.height = Math.round(alto * escala);
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.uniform2f(U.tam, ancho, alto);
    gl.uniform1f(U.escala, lienzo.width / ancho);
    gl.uniform1f(U.calma, Math.max(0.5, Math.min(1.1, ancho / 1300)));
  }

  const gotas = Array.from({ length: GOTAS }, () => ({ x: 0, y: 0, t: -99, f: 0 }));
  const datos = new Float32Array(GOTAS * 4);
  let turno = 0, reloj = 12, antes = 0;
  const gota = (x, y, f) => { gotas[turno++ % GOTAS] = { x, y, t: reloj, f }; };

  function dibujar() {
    gotas.forEach((g, i) => {
      const edad = reloj - g.t;
      datos.set([g.x, g.y, edad, edad < 4 ? g.f : 0], i * 4);
    });
    gl.uniform1f(U.t, reloj);
    gl.uniform1f(U.desliz, scrollY);
    gl.uniform1f(U.nombre, pintado ? nombre : 0);
    gl.uniform1f(U.hondo, hondo);
    gl.uniform4fv(U.gotas, datos);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const quieta = matchMedia('(prefers-reduced-motion: reduce)');
  let perdida = false, pausada = false, id = 0, lentos = 0, cuadros = 0, entrada = 0;
  function cuadro(ahora) {
    id = requestAnimationFrame(cuadro);
    const dt = Math.min((ahora - antes) / 1000, 0.05);
    // Si el equipo no alcanza, baja la resolución antes que la fluidez.
    if (ahora - antes > 24) lentos++;
    if (++cuadros === 45) {
      if (lentos > 18 && calidad > 0.45) { calidad *= 0.75; medir(); }
      cuadros = lentos = 0;
    }
    antes = ahora;
    reloj += dt;
    nombre += Math.sign(metaNombre - nombre) * Math.min(dt * 4, Math.abs(metaNombre - nombre));
    hondo += (metaHondo - hondo) * Math.min(dt * 5, 1);
    // Al abrir, alguien cruza el primer carril.
    if (entrada < 11 && metaNombre && reloj - 12.4 > entrada * 0.14) {
      gota(ancho * (entrada + 0.5) / 11, piscina.offsetTop + piscina.querySelector('.nado').offsetHeight / 2, 1.1);
      entrada++;
    }
    dibujar();
  }
  function ajustar() {
    const correr = !perdida && !pausada && !quieta.matches && !document.hidden;
    if (correr && !id) { antes = performance.now(); id = requestAnimationFrame(cuadro); }
    if (!correr && id) { cancelAnimationFrame(id); id = 0; }
    if (boton) boton.hidden = quieta.matches;
  }

  // Al cambiar de sección pasa una ola en el sentido del cambio.
  let lista = false;
  addEventListener('seccion', (e) => {
    const { portada, nivel, sentido } = e.detail;
    metaNombre = portada ? 1 : 0;
    metaHondo = nivel;
    if (!lista) { nombre = metaNombre; hondo = metaHondo; return; }
    if (portada && !pintado) pintar();
    if (id) for (let i = 0; i < 5; i++) gota(sentido < 0 ? ancho : 0, alto * (i + 0.5) / 5, 0.7);
    else { nombre = metaNombre; hondo = metaHondo; dibujar(); }
  });

  const fuente = getComputedStyle(piscina.querySelector('.nado'));
  document.fonts.load(`${fuente.fontWeight} 100px ${fuente.fontFamily}`, 'Carla González').catch(() => {}).then(() => {
    document.body.prepend(lienzo);
    lista = true;
    pintar();
    dibujar();
    document.documentElement.classList.add('viva');
    ajustar();
    let espera;
    new ResizeObserver(() => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (lienzo.clientWidth !== ancho || lienzo.clientHeight !== alto) { pintar(); dibujar(); }
      }, 120);
    }).observe(lienzo);
    addEventListener('scroll', () => { if (!id) dibujar(); }, { passive: true });
    document.addEventListener('visibilitychange', ajustar);
    quieta.addEventListener('change', ajustar);
  });

  let ux = 0, uy = 0;
  addEventListener('pointermove', (e) => {
    const x = e.clientX, y = e.clientY;
    const paso = Math.hypot(x - ux, y - uy);
    if (paso < 55) return;
    ux = x; uy = y;
    gota(x, y, Math.min(0.35 + paso / 260, 0.9));
  }, { passive: true });
  addEventListener('pointerdown', (e) => gota(e.clientX, e.clientY, 1.4), { passive: true });
  boton?.addEventListener('click', () => {
    pausada = !pausada;
    boton.title = pausada ? 'Mover el agua' : 'Pausar el agua';
    boton.setAttribute('aria-label', boton.title);
    boton.classList.toggle('quieta', pausada);
    ajustar();
  });
  lienzo.addEventListener('webglcontextlost', () => {
    document.documentElement.classList.remove('viva');
    lienzo.remove();
    perdida = true;
    ajustar();
  });
})();
