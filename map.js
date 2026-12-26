/* Interaktivna karta svijeta – Natural Earth / world-atlas. */
let worldPromise;
function loadWorld(){
  worldPromise ??= d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json')
    .then(t=>topojson.feature(t,t.objects.countries).features)
    .catch(e=>{worldPromise=null;throw e});
  return worldPromise;
}
const isoNum=id=>String(id).padStart(3,'0');
async function worldMap(box,onSelect){
  const features=await loadWorld();
  const svg=d3.select(box).append('svg').attr('class','map').attr('viewBox','0 0 800 500').attr('role','img').attr('aria-label','Interaktivna karta svijeta');
  const g=svg.append('g');
  const path=d3.geoPath(d3.geoNaturalEarth1().fitSize([800,500],{type:'Sphere'}));
  let locked=false;
  const paths=g.selectAll('path').data(features).join('path').attr('d',path)
    .attr('tabindex',0).attr('data-country',f=>isoNum(f.id)).attr('aria-label',f=>`Država ${isoNum(f.id)}`)
    .on('click',function(_,f){
      if(locked)return;
      paths.classed('sel',false);d3.select(this).classed('sel',true).raise();onSelect(isoNum(f.id));
    });
  // Transformacija se primjenjuje najviše jednom po sličici; clickDistance dopušta lagani pomak prsta pri dodiru.
  let frame=0,transform;
  const zoom=d3.zoom().scaleExtent([1,40]).translateExtent([[0,0],[800,500]]).extent([[0,0],[800,500]]).clickDistance(8)
    .on('zoom',e=>{
      transform=e.transform;
      if(e.sourceEvent&&e.sourceEvent.type!=='wheel')svg.classed('moving',true);
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;g.attr('transform',transform)});
    })
    .on('end',()=>svg.classed('moving',false));
  svg.call(zoom);
  const bar=d3.select(box).append('div').attr('class','map-controls');
  [['Približi +',2],['Udalji −',.5]].forEach(([label,k])=>bar.append('button').attr('type','button').text(label).on('click',()=>svg.transition().duration(250).call(zoom.scaleBy,k)));
  return(right,chosen)=>{
    locked=true;
    paths.classed('sel',false).classed('wrong',f=>isoNum(f.id)===chosen&&chosen!==right).classed('right',f=>isoNum(f.id)===right);
  };
}
async function countryShape(box,num){
  const polys=(await loadWorld()).filter(f=>isoNum(f.id)===String(num).padStart(3,'0')).flatMap(f=>
    f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)
    .map(c=>({type:'Polygon',coordinates:c}));
  if(!polys.length)throw new Error('Oblik države nije dostupan.');
  const main=d3.greatest(polys,d3.geoArea);
  const center=d3.geoCentroid(main);
  const projection=d3.geoMercator().rotate([-center[0],0]).fitSize([220,220],main);
  d3.select(box).append('svg').attr('class','shape').attr('viewBox','0 0 220 220')
    .append('path').attr('d',d3.geoPath(projection)(main));
}
