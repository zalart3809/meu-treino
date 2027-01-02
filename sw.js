// Mude VERSION a cada publicação para renovar todo o cache.
const VERSION = '7';
const PREFIX = 'meu-treino-';
const CACHE = PREFIX + VERSION;
const NAV_TIMEOUT = 2500;

const ESSENTIAL = ['./', 'index.html', 'plano.js', 'exercicios.js'];
const FOTOS = 'fotos-exercicios-1'; // troque o número se trocar alguma foto
const LISTA = ['ex-abdominal-com-roda-ab-wheel.jpg', 'ex-abdominal-maquina-com-carga.jpg', 'ex-abdominal-na-polia-alta.jpg', 'ex-abdominal-reverso-no-banco.jpg', 'ex-abdominal-supra.jpg', 'ex-agachamento-goblet.jpg', 'ex-agachamento-hack.jpg', 'ex-agachamento-livre.jpg', 'ex-agachamento-smith.jpg', 'ex-barra-fixa.jpg', 'ex-cadeira-extensora.jpg', 'ex-cadeira-flexora.jpg', 'ex-coice-no-cabo.jpg', 'ex-crucifixo-crossover.jpg', 'ex-crucifixo-inverso-halteres.jpg', 'ex-crucifixo-inverso-maquina.jpg', 'ex-crucifixo-inverso-no-cabo.jpg', 'ex-crucifixo-maquina.jpg', 'ex-crucifixo-reto-halteres.jpg', 'ex-desenvolvimento-barra.jpg', 'ex-desenvolvimento-de-ombro-maquina.jpg', 'ex-desenvolvimento-halteres.jpg', 'ex-desenvolvimento-smith.jpg', 'ex-elevacao-de-joelhos-com-retroversao.jpg', 'ex-elevacao-de-joelhos-na-barra.jpg', 'ex-elevacao-lateral-halteres.jpg', 'ex-elevacao-lateral-maquina.jpg', 'ex-elevacao-lateral-no-cabo.jpg', 'ex-elevacao-pelvica-com-barra.jpg', 'ex-elevacao-pelvica-maquina.jpg', 'ex-encolhimento-com-barra.jpg', 'ex-encolhimento-com-halteres.jpg', 'ex-encolhimento-no-cabo.jpg', 'ex-extensora-unilateral.jpg', 'ex-face-pull.jpg', 'ex-flexao-de-braco.jpg', 'ex-flexora-em-pe.jpg', 'ex-leg-press-45.jpg', 'ex-mesa-flexora.jpg', 'ex-pallof-press-na-polia.jpg', 'ex-panturrilha-em-pe.jpg', 'ex-panturrilha-no-leg-press.jpg', 'ex-panturrilha-no-smith.jpg', 'ex-panturrilha-sentado-com-halter.jpg', 'ex-panturrilha-sentado.jpg', 'ex-ponte-de-gluteo-com-barra.jpg', 'ex-prancha-abdominal.jpg', 'ex-prancha-lateral.jpg', 'ex-pulldown-bracos-estendidos.jpg', 'ex-pulldown-com-corda.jpg', 'ex-pullover-com-halter.jpg', 'ex-puxada-alta-neutra.jpg', 'ex-puxada-alta-pronada.jpg', 'ex-puxada-alta-supinada.jpg', 'ex-remada-articulada.jpg', 'ex-remada-baixa-neutra.jpg', 'ex-remada-cavalinho.jpg', 'ex-remada-curvada-barra.jpg', 'ex-remada-unilateral-halter.jpg', 'ex-remada-unilateral-maquina.jpg', 'ex-rosca-concentrada.jpg', 'ex-rosca-direta-barra-reta.jpg', 'ex-rosca-direta-barra-w.jpg', 'ex-rosca-direta-halteres.jpg', 'ex-rosca-direta-no-cabo.jpg', 'ex-rosca-inclinada-halteres.jpg', 'ex-rosca-inversa-barra-w.jpg', 'ex-rosca-inversa-no-cabo.jpg', 'ex-rosca-martelo-na-corda.jpg', 'ex-rosca-martelo.jpg', 'ex-rosca-scott-barra-w.jpg', 'ex-rosca-scott-halter.jpg', 'ex-rosca-scott-maquina.jpg', 'ex-stiff-com-halteres.jpg', 'ex-stiff-no-smith.jpg', 'ex-stiff-terra-romeno.jpg', 'ex-supino-inclinado-barra.jpg', 'ex-supino-inclinado-halteres.jpg', 'ex-supino-inclinado-maquina.jpg', 'ex-supino-inclinado-smith.jpg', 'ex-supino-reto-barra.jpg', 'ex-supino-reto-halteres.jpg', 'ex-supino-reto-maquina.jpg', 'ex-supino-reto-smith.jpg', 'ex-triceps-barra-reta-na-polia.jpg', 'ex-triceps-barra-v-na-polia.jpg', 'ex-triceps-corda.jpg', 'ex-triceps-frances-com-halter.jpg', 'ex-triceps-frances-na-polia.jpg', 'ex-triceps-polia-pegada-inversa.jpg', 'ex-triceps-testa-barra-w.jpg'];
const LEITOR = 'leitor-laudo-1'; // leitor de fotos: pesado e fixo, guardado no primeiro uso
const EXTRA = ['laudo.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

const abs = (path) => new URL(path, self.registration.scope).href;
const isShell = (url) => {
  const clean = url.origin + url.pathname;
  return clean === abs('./') || clean === abs('index.html');
};

// Respostas com redirected:true são recusadas em navegações: recria sem a marca.
async function clean(res) {
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function precache(cache, path) {
  const res = await fetch(abs(path), { cache: 'reload' });
  if (!res.ok) throw new Error(path + ': ' + res.status);
  await cache.put(abs(path), await clean(res));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ESSENTIAL.map((p) => precache(cache, p)));
    // A falta de um ícone não deve impedir o uso offline.
    await Promise.all(EXTRA.map((p) => precache(cache, p).catch(() => {})));
    // Fotos: baixa o que falta sem segurar a instalação por erro.
    const fotos = await caches.open(FOTOS);
    await Promise.all(LISTA.map(async (p) => { if (!(await fotos.match(abs(p)))) await precache(fotos, p).catch(() => {}); }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function navigate(event, url) {
  const cache = await caches.open(CACHE);

  // redirect:'manual' deixa o próprio navegador seguir o redirecionamento.
  const network = fetch(url.href, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin' });
  const save = network.then(async (res) => {
    if (res.status !== 200 || !isShell(url)) return;
    const copy = res.clone();
    await Promise.all([cache.put(abs('./'), res.clone()), cache.put(abs('index.html'), copy)]);
  });
  event.waitUntil(save.catch(() => {}));

  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(resolve, NAV_TIMEOUT, null); });
  const res = await Promise.race([network.catch(() => null), timeout]);
  clearTimeout(timer);
  if (res && (res.ok || res.type === 'opaqueredirect')) return res;

  const cached = (await cache.match(url.href, { ignoreSearch: true }))
    || (await cache.match(abs('./')))
    || (await cache.match(abs('index.html')));
  // Erro 4xx de uma página que não é o app: mostra o erro real.
  if (res && res.status < 500 && !isShell(url)) return res;
  return cached || res || network;
}

async function asset(event, request) {
  const foto = /\/ex-[\w-]+\.jpg$/.test(request.url);
  if (foto || /\/(tesseract[\w.-]*|por\.traineddata\.gz)$/.test(request.url)) {
    const guardado = await caches.open(foto ? FOTOS : LEITOR);
    const ok = await guardado.match(request.url);
    if (ok) return ok;
    const novo = await clean(await fetch(request.url, { credentials: 'same-origin' }));
    if (novo.status === 200) await guardado.put(request.url, novo.clone()).catch(() => {});
    return novo;
  }
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const update = fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (raw) => {
    const res = await clean(raw);
    if (res.status === 200) await cache.put(request.url, res.clone());
    return res;
  });
  event.waitUntil(update.catch(() => {}));
  if (cached) return cached;
  return update.catch(async () => (await cache.match(request, { ignoreSearch: true })) || Response.error());
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (!url.href.startsWith(self.registration.scope) || request.headers.has('range')) return;
  url.hash = '';
  event.respondWith(request.mode === 'navigate' ? navigate(event, url) : asset(event, request));
});

// Fim do descanso, vindo do servidor de avisos. O iPhone exige mostrar uma notificação a cada aviso.
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    const r = await (await caches.open('aviso')).match(abs('_aviso')).catch(() => null);
    const body = r ? await r.text() : '';
    const antes = await self.registration.getNotifications().catch(() => []);
    await self.registration.showNotification('Descanso acabou', { body: body || 'Hora da próxima série', tag: 'descanso-' + Date.now(), icon: abs('icon-192.png'), badge: abs('icon-192.png'), vibrate: [600, 200, 600, 200, 900] });
    antes.forEach((n) => n.close());
  })());
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    return l.length ? l[0].focus() : self.clients.openWindow(abs('./'));
  })());
});
