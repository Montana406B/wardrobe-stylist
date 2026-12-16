import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {suggest} from './style-engine.mjs';
import {validateBackup} from './storage.mjs';

const piece = (id,category,overrides = {}) => ({id,name:id,category,color:'Navy',seasons:[],
  formality:'Casual',laundry:false,sample:false,photo:null,...overrides});
const basics = [piece('shirt','Top'),piece('pants','Bottom'),piece('shoes','Shoes')];
const filters = {occasion:'Casual',temperature:'Mild',lock:''};

test('builds complete outfits and excludes laundry, including unavailable locks', () => {
  const items = [...basics,piece('dirty','Shoes',{laundry:true})];
  assert.deepEqual(suggest(items,filters).outfits.map(outfit => outfit.ids),[['shirt','pants','shoes']]);
  assert.deepEqual(suggest(items,{...filters,lock:'dirty'}).outfits,[]);
  assert.deepEqual(suggest([basics[0],basics[2]],filters).outfits,[]);
});

test('locks each supported category, including layer, one-piece and accessory', () => {
  const items = [...basics,piece('coat','Layer'),piece('dress','One-piece'),piece('watch','Accessory')];
  for (const item of items) {
    const {outfits} = suggest(items,{...filters,lock:item.id});
    assert.ok(outfits.length);
    assert.ok(outfits.every(outfit => outfit.ids.includes(item.id)));
  }
});

test('ranks occasion, season, color and layers', () => {
  const items = [
    piece('summer tee','Top',{seasons:['Summer'],color:'Orange'}),
    piece('winter shirt','Top',{seasons:['Winter'],formality:'Business',color:'Cream'}),
    piece('chinos','Bottom',{color:'Olive',formality:'Business'}),
    piece('boots','Shoes',{formality:'Business'}),
    piece('jacket','Layer',{seasons:['Winter'],formality:'Business'})
  ];
  const cold = suggest(items,{occasion:'Business',temperature:'Cold'}).outfits[0];
  assert.deepEqual(cold.ids,['winter shirt','chinos','boots','jacket']);
  const hot = suggest(items,{occasion:'Casual',temperature:'Hot'}).outfits[0];
  assert.deepEqual(hot.ids,['summer tee','chinos','boots']);
});

test('keeps samples out of personal outfits and supports a locked sample', () => {
  const samples = basics.map(item => ({...item,id:'sample-' + item.id,sample:true}));
  const items = [...basics,...samples];
  assert.deepEqual(suggest(items,filters).outfits[0].ids,['shirt','pants','shoes']);
  assert.deepEqual(suggest(items,{...filters,lock:'sample-shirt'}).outfits[0].ids,
    ['sample-shirt','sample-pants','sample-shoes']);
  assert.deepEqual(suggest(samples,filters).outfits[0].ids,['sample-shirt','sample-pants','sample-shoes']);
});

test('round-trips photos, tags, laundry and favorite references', () => {
  const state = {items:[{...basics[0],photo:'data:image/jpeg;base64,/9g=',laundry:true,seasons:['Winter']},...basics.slice(1)],
    favorites:[{ids:basics.map(item => item.id)}]};
  const parsed = JSON.parse(JSON.stringify({format:'wardrobe-stylist',version:1,...state}));
  assert.deepEqual(validateBackup(parsed),state);
  assert.throws(() => validateBackup({...parsed,version:2}),/version/);
  assert.throws(() => validateBackup({...parsed,items:parsed.items.slice(1)}),/favorite/);
  assert.throws(() => validateBackup({...parsed,items:[...parsed.items,parsed.items[0]]}),/invalid wardrobe item/);
  parsed.items[0].photo = 'https://example.com/photo.jpg';
  assert.throws(() => validateBackup(parsed),/invalid wardrobe item/);
});

test('service worker serves a cached shell and modules under a GitHub Pages project path', async () => {
  const scope = 'https://user.github.io/wardrobe/';
  const handlers = new Map();
  const files = new Map();
  const cache = {
    async addAll(requests) {
      for (const request of requests) {
        const file = new URL(request.url).pathname.slice('/wardrobe/'.length) || 'index.html';
        files.set(request.url,await readFile(new URL(file,import.meta.url)));
      }
    },
    async match(request) { return files.get(new URL(request.url ?? request,scope).href); }
  };
  vm.runInNewContext(await readFile(new URL('./sw.js',import.meta.url),'utf8'),{
    self:{registration:{scope},addEventListener:(name,handler) => handlers.set(name,handler)},
    URL,Request,caches:{open:async () => cache},
    fetch:() => { throw new Error('Network unavailable'); }
  });
  let response;
  handlers.get('install')({waitUntil:promise => { response = promise; }});
  await response;
  const manifest = JSON.parse(files.get(scope + 'manifest.webmanifest'));
  assert.equal(new URL(manifest.start_url,scope).href,scope);
  for (const icon of manifest.icons) {
    const png = files.get(new URL(icon.src,scope).href);
    assert.equal(png.readUInt32BE(16),Number(icon.sizes.split('x')[0]));
  }
  for (const [path,mode,expected] of [['?offline=1','navigate','index.html'],['app.mjs','cors','app.mjs']]) {
    response = undefined;
    handlers.get('fetch')({request:{url:scope + path,method:'GET',mode},respondWith:promise => { response = promise; }});
    assert.deepEqual(await response,files.get(scope + expected));
  }
});
