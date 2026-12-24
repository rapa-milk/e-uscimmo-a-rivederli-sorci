// Fa funzionare l'app senza rete.
// Pagina: prima la rete (così gli aggiornamenti arrivano da soli), poi la copia salvata.
// Immagini e resto: subito la copia salvata, aggiornata in sottofondo.
// Le partite NON passano di qui: stanno in localStorage.
const CACHE='sorci-app';
const PERS=['b','t','rt'], GIOC=['b','c','ca','can','sc','so','t','g'];
const FILE=[
  './','giocatori.html','manifest.webmanifest',
  ...['scatola','carillon','cannocchiale','campanella','soldatino','bambola','trottola','giocattolo-rotto'].map(g=>`assets/giocattoli/${g}.png`),
  'assets/icone/icona-180.png','assets/icone/icona-192.png','assets/icone/icona-512.png','assets/icone/icona-android-512.png',
  'assets/tavolo-legno.png','assets/token-topo-mostra.png','assets/token-bambino-mostra.png',
  'assets/token-spada.png','assets/token-morto/token-voto.png','assets/token-morto/token-morto.png',
  ...PERS.flatMap(p=>GIOC.map(g=>`assets/token-personaggio-giocattolo/token-${p}-${g}.png`))
];
const ATTESA=3000;   // con rete lenta, dopo 3 secondi si usa la copia salvata

self.addEventListener('install',e=>e.waitUntil(
  caches.open(CACHE).then(c=>c.addAll(FILE.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

async function pagina(e){
  const c=await caches.open(CACHE);
  // due pagine distinte: l'app del master e le regole per i giocatori
  const nome=/\/giocatori(\.html)?$/.test(new URL(e.request.url).pathname)?'giocatori.html':'./';
  const rete=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(nome,r.clone());return r;});
  e.waitUntil(rete.catch(()=>{}));
  const copia=await c.match(nome);
  if(!copia)return rete;
  const tardi=new Promise(ok=>setTimeout(()=>ok(null),ATTESA));
  const r=await Promise.race([rete.catch(()=>null),tardi]);
  return r&&r.ok?r:copia;
}
async function risorsa(e){
  const c=await caches.open(CACHE);
  const copia=await c.match(e.request);
  const rete=fetch(e.request).then(async r=>{if(r.ok||r.type==='opaque')await c.put(e.request,r.clone());return r;});
  if(!copia)return rete;
  e.waitUntil(rete.catch(()=>{}));
  return copia;
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const mia=u.origin===self.location.origin, font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!mia&&!font)return;
  e.respondWith(e.request.mode==='navigate'?pagina(e):risorsa(e));
});
