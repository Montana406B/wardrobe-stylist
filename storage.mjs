import {categories, colors, seasons, formalities, outfitKey} from './style-engine.mjs';

function openDatabase() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('wardrobe-stylist:' + new URL('./', location.href).pathname,1);
    request.onupgradeneeded = () => request.result.createObjectStore('wardrobe');
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function readState() {
  const db = await openDatabase();
  return new Promise((resolve,reject) => {
    const tx = db.transaction('wardrobe');
    const request = tx.objectStore('wardrobe').get('state');
    tx.oncomplete = () => { db.close(); resolve(request.result ?? {items:[],favorites:[]}); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export async function updateState(update) {
  const db = await openDatabase();
  return new Promise((resolve,reject) => {
    const tx = db.transaction('wardrobe','readwrite');
    const store = tx.objectStore('wardrobe');
    const request = store.get('state');
    let next;
    let failure;
    request.onsuccess = () => {
      try {
        next = update(request.result ?? {items:[],favorites:[]});
        store.put(next,'state');
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };
    tx.oncomplete = () => { db.close(); resolve(next); };
    tx.onabort = () => { db.close(); reject(failure ?? tx.error); };
  });
}

const photoPattern = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
export function validateBackup(data) {
  if (data?.format !== 'wardrobe-stylist' || data.version !== 1 ||
      !Array.isArray(data.items) || !Array.isArray(data.favorites)) throw new Error('Choose a Wardrobe Stylist backup (version 1).');
  const items = new Map();
  for (const item of data.items) {
    if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 100 || items.has(item.id) ||
        typeof item.name !== 'string' || !item.name.trim() || item.name.length > 80 ||
        !categories.includes(item.category) || !Object.hasOwn(colors,item.color) ||
        !formalities.includes(item.formality) || !Array.isArray(item.seasons) ||
        item.seasons.length > seasons.length || !item.seasons.every(season => seasons.includes(season)) ||
        typeof item.laundry !== 'boolean' || typeof item.sample !== 'boolean' ||
        !(item.photo === null || (typeof item.photo === 'string' && item.photo.length < 4000000 && photoPattern.test(item.photo)))) {
      throw new Error('The backup contains an invalid wardrobe item.');
    }
    const {id,name,category,color,formality,laundry,sample,photo} = item;
    items.set(id,{id,name,category,color,formality,laundry,sample,photo,seasons:[...new Set(item.seasons)]});
  }
  const seen = new Set();
  const favorites = data.favorites.map(favorite => {
    const ids = favorite?.ids;
    if (!Array.isArray(ids) || ids.length < 2 || ids.length > 5 ||
        !ids.every(id => items.has(id)) || new Set(ids).size !== ids.length ||
        new Set(ids.map(id => items.get(id).sample)).size !== 1 || seen.has(outfitKey(ids))) {
      throw new Error('The backup contains an invalid favorite.');
    }
    seen.add(outfitKey(ids));
    return {ids};
  });
  return {items:[...items.values()],favorites};
}

export async function preparePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1,1200 / Math.max(image.naturalWidth,image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1,Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d',{alpha:false});
    context.fillStyle = '#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',0.81);
  } catch {
    throw new Error('This photo could not be opened. Try a JPEG or PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
