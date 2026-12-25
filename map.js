/* Karta svijeta: stvarne granice (Natural Earth preko paketa world-atlas) */
let worldPromise;
function loadWorld(){
  worldPromise ??= d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json')
    .then(t=>topojson.feature(t,t.objects.countries).features)
    .catch(e=>{worldPromise=null;throw e});
  return worldPromise;
}

// Interaktivna karta sa zumom; vraća funkciju koja otkriva točan odgovor
async function worldMap(box,onSelect){
  const features=await loadWorld();
  const svg=d3.select(box).append('svg').attr('class','map').attr('viewBox','0 0 800 500');
  const g=svg.append('g');
  const path=d3.geoPath(d3.geoNaturalEarth1().fitSize([800,500],{type:'Sphere'}));
  let locked=false;
  const paths=g.selectAll('path').data(features).join('path').attr('d',path)
    .on('click',function(_,f){
      if(locked)return;
      paths.classed('sel',false); d3.select(this).classed('sel',true);
      onSelect(f.id);
    });
  const zoom=d3.zoom().scaleExtent([1,40]).translateExtent([[0,0],[800,500]])
    .on('zoom',e=>g.attr('transform',e.transform));
  svg.call(zoom);
  const bar=d3.select(box).append('div');
  [['Približi +',2],['Udalji −',.5]].forEach(([label,k])=>
    bar.append('button').text(label).on('click',()=>svg.transition().call(zoom.scaleBy,k)));
  return (right,chosen)=>{
    locked=true;
    paths.classed('sel',false).classed('wrong',f=>f.id===chosen&&chosen!==right).classed('right',f=>f.id===right);
  };
}

// Oblik države: samo najveći dio (bez udaljenih otoka i teritorija)
async function countryShape(box,num){
  const polys=(await loadWorld()).filter(f=>f.id===num).flatMap(f=>
    f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)
    .map(c=>({type:'Polygon',coordinates:c}));
  const main=d3.greatest(polys,d3.geoArea);
  const center=d3.geoCentroid(main);
  const projection=d3.geoMercator().rotate([-center[0],0]).fitSize([220,220],main);
  d3.select(box).append('svg').attr('class','shape').attr('viewBox','0 0 220 220')
    .append('path').attr('d',d3.geoPath(projection)(main));
}
