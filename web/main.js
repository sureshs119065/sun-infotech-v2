import './bubble.js';
import { visit } from './track.js';
visit();
import './shop.js';

const $ = (id) => document.getElementById(id);
const fail = (text) => { $('status').textContent = text; $('bar').hidden = true; };

async function start() {
  // The 3D code is fetched separately, so the Catalogue is usable first.
  let stage, createStage, createTour;
  try {
    const [scene, tour] = await Promise.all([import('./scene.js'), import('./tour.js')]);
    ({ createStage } = scene);
    ({ createTour } = tour);
  } catch (e) { console.error(e); return fail('The store did not load. Check your connection and reload the page.'); }
  try { stage = createStage($('view')); }
  catch (e) { console.error(e); return fail('This browser cannot show 3D. Try a current version of Chrome, Safari or Firefox.'); }
  try { await stage.load((p) => { $('bar').value = p; $('status').textContent = `Loading ${Math.round(p * 100)}%`; }); }
  catch (e) { console.error(e); return fail('The store did not load. Check your connection and reload the page.'); }
  import('./spanish.js').then((s) => s.addSpanish(stage)).catch(console.error);
  import('./french.js').then((f) => f.addFrench(stage)).catch(console.error);
  import('./real.js').then((m) => m.addReal(stage)).catch(console.error);
  import('./card.js').then((m) => m.addCard(stage)).catch(console.error);
  import('./models.js').then((m) => m.addModels(stage)).catch(console.error);
  import('./welcome.js').then((w) => w.addWelcome(stage)).catch(console.error);
  import('./offers3d.js').then((m) => m.addOffers(stage)).catch(console.error);
  const tour = createTour(stage, $('stops'));
  $('loader').hidden = true;
  let people;
  stage.run((dt) => { tour.update(dt); people?.(dt); });
  // Characters load after the shop is on screen. The shop still works without them.
  import('./humans.js').then(async (m) => { people = await m.addHumans(stage); }).catch(console.error);
  import('./day.js').then((d) => d.addDay(stage)).catch(console.error);
}

start();
