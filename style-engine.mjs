export const categories = ['Top', 'Bottom', 'Shoes', 'Layer', 'One-piece', 'Accessory'];
export const colors = {
  Black:'#282832', White:'#fffdf2', Cream:'#ead9b5', Gray:'#9b9ca5', Navy:'#283450',
  Blue:'#5185b9', Brown:'#79523a', Tan:'#be966c', Olive:'#747a45', Green:'#428363',
  Red:'#a73749', Pink:'#db8ba6', Purple:'#7956a2', Yellow:'#edbf50', Orange:'#d9783e', Multicolor:'#a7758b'
};
export const seasons = ['Spring', 'Summer', 'Fall', 'Winter'];
export const formalities = ['Casual', 'Smart casual', 'Business', 'Formal'];
export const weather = ['Hot', 'Mild', 'Cool', 'Cold'];
const weatherSeasons = { Hot:['Summer'], Mild:['Spring','Fall'], Cool:['Spring','Fall','Winter'], Cold:['Winter'] };
const neutral = new Set(['Black','White','Cream','Gray','Navy','Brown','Tan']);
export const outfitKey = ids => JSON.stringify([...ids].sort());

export function suggest(items, {occasion, temperature, lock}, limit = 5) {
  const target = formalities.indexOf(occasion);
  const locked = items.find(item => item.id === lock && !item.laundry);
  if (lock && !locked) return {message:'That piece is unavailable. Choose a clean piece to lock.', outfits:[]};
  const eligible = items.filter(item => !item.laundry && (!locked || item.sample === locked.sample));
  const score = item => {
    const seasonal = !item.seasons.length || item.seasons.some(season => weatherSeasons[temperature].includes(season));
    return (seasonal ? 4 : -4) - 3 * Math.abs(formalities.indexOf(item.formality) - target);
  };
  const layersWanted = temperature === 'Cool' || temperature === 'Cold';
  const results = [];
  for (const sample of [false,true]) {
    const group = category => eligible.filter(item => item.category === category && item.sample === sample)
      .sort((a,b) => score(b) - score(a)).slice(0,14);
    const slot = (category, optional = false) => {
      if (locked?.category === category) return locked.sample === sample ? [locked] : [];
      return optional ? [null, ...group(category)] : group(category);
    };
    const layers = slot('Layer', true);
    const accessories = locked?.category === 'Accessory' ? slot('Accessory') : [null];
    const bases = [];
    if (locked?.category !== 'One-piece') {
      for (const top of slot('Top')) for (const bottom of slot('Bottom')) bases.push([top,bottom]);
    }
    if (!['Top','Bottom'].includes(locked?.category)) {
      for (const piece of slot('One-piece')) bases.push([piece]);
    }
    for (const base of bases) for (const shoes of slot('Shoes')) {
      for (const layer of layers) for (const accessory of accessories) {
        const pieces = [...base, shoes, layer, accessory].filter(Boolean);
        const accents = new Set(pieces.map(item => item.color).filter(color => !neutral.has(color)));
        const fit = pieces.reduce((sum,item) => sum + score(item),0) / pieces.length;
        const layerFit = layersWanted ? (layer ? 3 : -3) : (layer ? -2 : 1);
        results.push({ids:pieces.map(item => item.id), score:fit + layerFit - Math.max(0,accents.size-1)*2,
          note:layersWanted ? (layer ? 'Includes a layer for cooler weather.' : 'No layer included. Check your warmth before heading out.') :
          (layer ? 'Includes a layer.' : 'No extra layer included.')});
      }
    }
    if (results.length) break;
  }
  results.sort((a,b) => b.score - a.score);
  return {outfits:results.slice(0,limit), message:results.length ? '' :
    'Add clean shoes and either a top with bottoms or a one-piece. Check the category of your locked item.'};
}
