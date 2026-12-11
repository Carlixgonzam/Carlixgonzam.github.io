const studies = [
  {
    id: 'sculpter',
    name: 'SCuLPTER',
    type: 'Lenguaje físico · Scala · trabajo en equipo',
    description: 'Un lenguaje que pasa de bloques manipulables a un programa ejecutable. El parser convierte los tokens en un árbol; la galería muestra piezas reales del vocabulario visual del proyecto.',
    repo: 'https://github.com/Darkoyd/SCuLPTER',
    source: 'https://github.com/Darkoyd/SCuLPTER/blob/main/src/main/scala/sculpter/Parser.scala',
    filename: 'src/main/scala/sculpter/Parser.scala',
    snippet: [
      'def program(): Program =',
      '  var statements = List[Statement]()',
      '  while (!isAtEnd()) {',
      '    try {',
      '      val stmt = statement()',
      '      statements = statements :+ stmt',
      '    } catch {',
      '      case e: ParseError =>',
      '        synchronize()',
      '    }',
      '  }',
      '  Program(statements)'
    ].join('\n'),
    images: [
      {src:'assets/sculpter-block.webp', alt:'Render rojo de un bloque físico SCuLPT', caption:'Bloque modular · render del repositorio SCuLPTER'},
      {src:'assets/sculpter-ops.webp', alt:'Render de piezas de operaciones de SCuLPTER', caption:'Operadores del vocabulario físico · render del proyecto'},
      {src:'assets/sculpter-connectors.webp', alt:'Render de conectores azules de SCuLPTER', caption:'Conectores · render del proyecto'}
    ]
  },
  {
    id: 'archguard',
    name: 'ArchGuard-M3',
    type: 'Análisis estático · Rascal · arquitectura',
    description: 'Una arquitectura se escribe como contrato y se compara con las dependencias que aparecen en el código. Los grafos permiten ver vínculos permitidos, faltantes y prohibidos.',
    repo: 'https://github.com/Carlixgonzam/ArchGuard-M3',
    source: 'https://github.com/Carlixgonzam/ArchGuard-M3/blob/main/examples/sample.arch',
    filename: 'examples/sample.arch',
    snippet: [
      'service "Orders" permits {"Payments", "Inventory"}',
      'service "Orders" forbids {"Analytics"}',
      'service "Payments" dependsOn {"Database"}',
      'service "Inventory" permits {"Database"}',
      'service "Payments" forbids {"Orders"}'
    ].join('\n'),
    images: [
      {src:'assets/archguard-graph.webp', alt:'Grafo de dependencias permitidas y faltantes de ArchGuard', caption:'Grafo de dependencias · salida generada por ArchGuard-M3'},
      {src:'assets/archguard-violations.webp', alt:'Grafo de violaciones arquitectónicas de ArchGuard', caption:'Violaciones detectadas · salida generada por ArchGuard-M3'}
    ]
  },
  {
    id: 'wikirace',
    name: 'WikiRace',
    type: 'Elixir · OTP · concurrencia',
    description: 'Una búsqueda concurrente de rutas entre artículos, acompañada por una plataforma donde los equipos pueden seguir el estado de la carrera.',
    repo: 'https://github.com/Carlixgonzam/paralelism-project/tree/fase5',
    source: 'https://github.com/Carlixgonzam/paralelism-project/blob/fase5/player/lib/player/search.ex',
    filename: 'player/lib/player/search.ex',
    snippet: [
      'defmodule Player.Search do',
      '  use GenServer, restart: :temporary',
      '  @tabla :race_status',
      '  @trabajadores 16',
      '  @profundidad 2',
      '',
      '  alias Player.Links',
      '  alias WikiRace.Harness',
      '  alias WikiRace.Status',
      '',
      '  @tabla :race_status',
      '  @trabajadores 16',
      '  @profundidad 2'
    ].join('\n'),
    images: [
      {src:'assets/wikirace.webp', alt:'Carrera en curso en WikiRace', caption:'Carrera en curso · captura de la plataforma'},
      {src:'assets/wikirace-standings.webp', alt:'Tabla de posiciones de WikiRace', caption:'Clasificación de equipos · captura de la plataforma'},
      {src:'assets/wikirace-finished.webp', alt:'Carrera terminada en WikiRace', caption:'Resultados de una carrera · captura de la plataforma'}
    ]
  },
  {
    id: 'campusswap',
    name: 'CampusSwap',
    type: 'Kotlin · Jetpack Compose · proyecto de Móviles',
    description: 'Aplicación de intercambio estudiantil desarrollada en equipo. Mi contribución se centró en el chat y en la propuesta de lugares y horarios de encuentro dentro del campus.',
    repo: 'https://github.com/Moviles-G23-20262/Kotlin-App',
    source: 'https://github.com/Moviles-G23-20262/Kotlin-App/blob/main/app/src/main/java/com/campusswap/app/viewmodel/MeetingPointViewModel.kt',
    filename: 'MeetingPointViewModel.kt',
    snippet: [
      'val located = points.points.filter { it.location != null }',
      'val byId = located.associateBy { it.id }',
      'val ranked = strategy.rank(',
      '    located.map { ZoneCandidate(it.id, it.isMonitored, it.location!!) }, me, other)',
      'val projection = CampusMapProjection()'
    ].join('\n'),
    images: [
      {src:'assets/campusswap-chat.webp', alt:'Mockup del chat de CampusSwap', caption:'Chat entre comprador y vendedor · mockup del equipo'},
      {src:'assets/campusswap-meeting.webp', alt:'Mockup del mapa para elegir punto de encuentro', caption:'Propuesta de punto de encuentro · mockup del equipo'},
      {src:'assets/campusswap-confirmed.webp', alt:'Mockup de confirmación del encuentro en el chat', caption:'Encuentro confirmado en el chat · mockup del equipo'}
    ]
  }
];

const tabs = document.querySelector('#lab-tabs');
const panel = document.querySelector('#lab-panel');
const image = document.querySelector('#lab-image');
const caption = document.querySelector('#lab-caption');
const counter = document.querySelector('#lab-counter');
const name = document.querySelector('#lab-name');
const type = document.querySelector('#lab-type');
const description = document.querySelector('#lab-description');
const filename = document.querySelector('#lab-filename');
const snippet = document.querySelector('#lab-snippet');
const source = document.querySelector('#lab-source');
const repo = document.querySelector('#lab-repo');
const copy = document.querySelector('#lab-copy');
let active = 0;
let frame = 0;

function renderStudy(index, frameIndex = 0) {
  active = (index + studies.length) % studies.length;
  const study = studies[active];
  frame = (frameIndex + study.images.length) % study.images.length;
  const current = study.images[frame];
  image.src = current.src;
  image.alt = current.alt;
  image.parentElement.dataset.project = study.id;
  caption.textContent = current.caption;
  counter.textContent = String(frame + 1).padStart(2, '0') + ' / ' + String(study.images.length).padStart(2, '0');
  name.textContent = study.name;
  type.textContent = study.type;
  description.textContent = study.description;
  filename.textContent = study.filename;
  snippet.textContent = study.snippet;
  source.href = study.source;
  repo.href = study.repo;
  copy.textContent = 'Copiar código';
  panel.setAttribute('aria-labelledby', 'tab-' + study.id);
  tabs.querySelectorAll('button').forEach((button, buttonIndex) => {
    const selected = buttonIndex === active;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
}

studies.forEach((study, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'tab-' + study.id;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', 'lab-panel');
  button.textContent = String(index + 1).padStart(2, '0') + ' / ' + study.name;
  button.addEventListener('click', () => renderStudy(index));
  tabs.append(button);
});
tabs.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? studies.length - 1 : active + (event.key === 'ArrowRight' ? 1 : -1);
  renderStudy(next);
  tabs.querySelectorAll('button')[active].focus();
});
document.querySelector('#lab-prev').addEventListener('click', () => renderStudy(active, frame - 1));
document.querySelector('#lab-next').addEventListener('click', () => renderStudy(active, frame + 1));
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(studies[active].snippet);
    copy.textContent = 'Copiado';
  } catch {
    copy.textContent = 'No disponible';
  }
});
const requestedStudy = new URLSearchParams(location.search).get('project');
renderStudy(Math.max(0, studies.findIndex(study => study.id === requestedStudy)));

const search = document.querySelector('#archive-search');
const rows = [...document.querySelectorAll('.archive-list a')];
const count = document.querySelector('#archive-count');
const empty = document.querySelector('#archive-empty');
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
function filterArchive() {
  const query = normalize(search.value.trim());
  let shown = 0;
  rows.forEach(row => {
    const visible = !query || normalize(row.textContent).includes(query);
    row.hidden = !visible;
    shown += Number(visible);
  });
  count.textContent = shown + ' proyectos';
  empty.hidden = shown > 0;
}
search.addEventListener('input', filterArchive);
filterArchive();
