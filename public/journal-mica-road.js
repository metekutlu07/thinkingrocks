const commons='https://upload.wikimedia.org/wikipedia/commons/';
const nps='https://www.nps.gov/articles/000/hopewell-culture-mica.htm';
const network='https://www.nps.gov/hocu/learn/historyculture/hopewell-exotic-materials.htm';
const garden='https://doi.org/10.15184/aqy.2014.34';
const exhibit='https://dsi.appstate.edu/projects/digital-humanities/garden-creek-virtual-exhibit';
const serpentFile='Serpent_effigy%2C_Hopewell_culture%2C_Turner_Group%2C_Mound_4%2C_altar%2C_Little_Miami_Valley%2C_Ohio%2C_200_BC_to_500_AD%2C_mica_-_Native_American_collection_-_Peabody_Museum%2C_Harvard_University_-_DSC06095.jpg';
const cc='https://creativecommons.org/licenses/';
const images={
 network:{url:'/assets/diaries/entry015/hopewell-mineral-exchanges.svg',width:1000,height:730,source:network,caption:'Thinking Rocks, Hopewell material exchange networks, c. 100 BCE–400 CE. Schematic connections between approximate source regions and the Ohio ceremonial centres; not reconstructed paths. Geographic outlines: [Natural Earth](https://www.naturalearthdata.com/). Sources: [National Park Service](https://www.nps.gov/hocu/learn/historyculture/hopewell-exotic-materials.htm) and [Wright & Loveland (2015)](https://doi.org/10.15184/aqy.2014.34).'},
 mineral:{url:commons+'d/dc/Muscovite-235211.jpg',width:639,height:750,max:560,source:'https://commons.wikimedia.org/wiki/File:Muscovite-235211.jpg',caption:'Muscovite books from the Spruce Pine mining district, Mitchell County, North Carolina; 2.6 × 1.7 × 1.5 cm. Photograph: [Rob Lavinsky, iRocks.com](https://commons.wikimedia.org/wiki/File:Muscovite-235211.jpg), [CC BY-SA 3.0]('+cc+'by-sa/3.0/).'},
 pegmatite:{url:commons+'7/71/Pegmatitic_granite_%28Spruce_Pine_Pegmatite_District%2C_Devonian%3B_Wiseman_Quarry%2C_near_Spruce_Pine%2C_North_Carolina%2C_USA%29_1_%2840770864524%29.jpg',width:2965,height:2996,source:'https://commons.wikimedia.org/wiki/File:Pegmatitic_granite_%28Spruce_Pine_Pegmatite_District%2C_Devonian%3B_Wiseman_Quarry%2C_near_Spruce_Pine%2C_North_Carolina%2C_USA%29_1_%2840770864524%29.jpg',caption:'Pegmatitic granite from the Wiseman Quarry, Spruce Pine district, North Carolina, Devonian (377–404 Ma). Gray glassy quartz, pale feldspar and flaky mica coexist. Photograph: [James St. John](https://commons.wikimedia.org/wiki/File:Pegmatitic_granite_%28Spruce_Pine_Pegmatite_District%2C_Devonian%3B_Wiseman_Quarry%2C_near_Spruce_Pine%2C_North_Carolina%2C_USA%29_1_%2840770864524%29.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).'},
 quartz:{url:commons+'7/7c/Quartz-214787.jpg',width:613,height:700,max:600,source:'https://commons.wikimedia.org/wiki/File:Quartz-214787.jpg',caption:'Skeletal smoky quartz from the Spruce Pine district, Avery County, North Carolina; 8.1 × 4.9 × 4 cm. Photograph: [Rob Lavinsky, iRocks.com](https://commons.wikimedia.org/wiki/File:Quartz-214787.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).'},
 'garden-quartz':{url:'/assets/diaries/entry015/garden-quartz.webp',width:710,height:834,source:'https://doi.org/10.15184/aqy.2014.34',caption:'Crystal quartz debitage, Garden Creek enclosure 1: flakes, angular fragments and blade fragments. Wright and Loveland (2015), figure 9. Supplied reproduction, from [the original Antiquity article](https://doi.org/10.15184/aqy.2014.34).'},
 sheet:{url:commons+'2/29/Csillamlap01.jpg',width:5184,height:3456,source:'https://commons.wikimedia.org/wiki/File:Csillamlap01.jpg',caption:'Interference colours in air films between sheets of muscovite. Photograph: [Zátonyi Sándor (Fizped)](https://commons.wikimedia.org/wiki/File:Csillamlap01.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).'},
 polarized:{url:commons+'b/b1/Muscovite1.jpg',width:830,height:796,source:'https://commons.wikimedia.org/wiki/File:Muscovite1.jpg',caption:'Muscovite in nepheline syenite gneiss, Rio de Janeiro, Brazil, viewed under crossed polarizers. Photomicrograph: [Eurico Zimbres](https://commons.wikimedia.org/wiki/File:Muscovite1.jpg), [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/). This illustrates mica optics, not Appalachian provenance.'},
 serpent:{url:commons+'f/f3/'+serpentFile,width:4473,height:3283,source:'https://collections.peabody.harvard.edu/objects/details/229474',caption:'Serpent effigy cut from mica, with a pearl eye. Turner Group, Mound 4, Little Miami Valley, Ohio; Hopewell period. [Peabody Museum, Harvard University](https://collections.peabody.harvard.edu/objects/details/229474). [Photograph: Daderot](https://commons.wikimedia.org/wiki/File:'+serpentFile+'), public domain.'},
 hand:{url:commons+'2/26/Hand_Hopewell_mica.jpg',width:190,height:300,max:260,source:'https://ohiomemory.org/digital/collection/p267401coll7/id/1263/',caption:'Human hand cut from sheet mica, Hopewell Mound Group, Ross County, Ohio. [NPS archival photograph](https://commons.wikimedia.org/wiki/File:Hand_Hopewell_mica.jpg), public domain. [Ohio History Connection: high-resolution catalogue record] (https://ohiomemory.org/digital/collection/p267401coll7/id/1263/).'.replace('] (','](')},
 claw:{url:'https://www.nps.gov/hocu/images/HOCU_5738d-450.jpg?autorotate=false&maxwidth=650',max:550,source:nps,caption:'Raptor talon cut from a thin, translucent mica sheet. Photograph: Andrew Weiland, [National Park Service]('+nps+').'},
 survey:{url:commons+'d/d9/North_Carolina_Geological_Survey_-_detail_%281946%29.jpg',width:721,height:575,source:'https://commons.wikimedia.org/wiki/File:North_Carolina_Geological_Survey_-_detail_%281946%29.jpg',caption:'Detail of the 1946 North Carolina Geological Survey map of mica deposits in the Franklin–Sylva district. [LithiumFlash, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:North_Carolina_Geological_Survey_-_detail_%281946%29.jpg), [CC BY-SA 4.0]('+cc+'by-sa/4.0/).'},
 capacitors:{url:commons+'f/fd/Silver_mica_capacitors.jpg',width:3008,height:2000,source:'https://commons.wikimedia.org/wiki/File:Silver_mica_capacitors.jpg',caption:'Silver mica capacitors, 1 nF, 500 V. Photograph: [Mataresephotos](https://commons.wikimedia.org/wiki/File:Silver_mica_capacitors.jpg), [CC BY 3.0]('+cc+'by/3.0/).'}
};
const el=(tag,cls='',text='')=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x};
const link=(text,url)=>{const a=el('a','',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const references=[
 ['Wright, A. P., & Loveland, E. (2015). Ritualised craft production at the Hopewell periphery: New evidence from the Appalachian Summit. Antiquity, 89(343), 137–153.',garden],
 ['Wright, A. P. (2014). History, monumentality, and interaction in the Appalachian Summit Middle Woodland. American Antiquity, 79(2), 277–294.','https://doi.org/10.7183/0002-7316.79.2.277'],
 ['Appalachian State University. (2021). Garden Creek virtual exhibit.',exhibit],
 ['Willoughby, C. C., & Hooton, E. A. (1922). The Turner Group of Earthworks, Hamilton County, Ohio. Papers of the Peabody Museum of American Archaeology and Ethnology, 8(3).','https://archive.org/search?query=%22The+Turner+Group+of+Earthworks%22'],
 ['Carr, C., & McCord, R. (2013). Ohio Hopewell depictions of composite creatures: Part I: Biological identification and ethnohistorical insights. Midcontinental Journal of Archaeology, 38(1), 5–81.','https://www.christophercarrarchaeology.com/uploads/8/9/3/0/89309262/carr___mccord_part_1_2013_mcja.pdf'],
 ['Carr, C., & McCord, R. (2014). Ohio Hopewell depictions of composite creatures: Part II. Archaeological context and a journey to an afterlife. Midcontinental Journal of Archaeology, 40(1), 18–47.','https://doi.org/10.1179/2327427114Y.0000000015'],
 ['National Park Service. (2023). Hopewell culture mica.',nps],
 ['National Park Service. (2025). Hopewell exotic materials.',network],
 ['Eastern Band of Cherokee Indians. (n.d.). Uktena: The great horned serpent. Visit Cherokee.','https://visitcherokeenc.com/uktena/'],
 ['North Carolina Department of Natural and Cultural Resources. (2024). Sink Hole Mine (N-7).','https://www.dncr.nc.gov/blog/2024/01/18/sink-hole-mine-n-7'],
 ['Lesure, F. G. (1968). Mica deposits of the Blue Ridge in North Carolina. U.S. Geological Survey Professional Paper 577.','https://pubs.usgs.gov/pp/0577/report.pdf'],
 ['U.S. Geological Survey. (2023). Mica. 2018 Minerals Yearbook.','https://pubs.usgs.gov/myb/vol1/2018/myb1-2018-mica.pdf'],
 ['Sharma, M., Singh, A., Aggarwal, P., & Singh, R. (2022). Large-area transfer of 2D TMDCs assisted by a water-soluble layer for potential device applications. ACS Omega, 7(14), 11731–11741.','https://pmc.ncbi.nlm.nih.gov/articles/PMC9017105/']
];
export function journalMicaRoad(main,key,journalMedia){
 if(images[key]){
 const item=images[key], g=journalMedia(main,[item]);const img=g.querySelector('img');const a=link('',item.source||item.url);
 img.replaceWith(a);a.append(img);a.setAttribute('aria-label','Open image source');
 if(item.max){img.style.maxWidth=item.max+'px';img.style.width='100%';img.style.height='auto';a.style.display='block';a.style.textAlign='center';img.style.marginInline='auto'}
 img.addEventListener('error',()=>{if(item.fallback&&img.src!==item.fallback){img.src=item.fallback;return}a.replaceChildren(el('span','','Open the original image in the archive'));});
 return;
 }
 if(key==='garden'){
 const figure=el('figure','tr-cherokee-sources');const head=el('h4','','Garden Creek, 2011–2012 excavations');figure.append(head);
 const label=el('p','','Sheet mica recovered by archaeological context (grams)');figure.append(label);
 for(const [name,value] of [['Enclosure ditch (12% excavated)',66.8],['Pit feature 25',11],['Ploughzone',9.4],['Pit feature 1',0.6]]){
 const row=el('div');row.style.margin='12px 0';const t=el('div','',name+' · '+value.toFixed(1)+' g');t.style.fontSize='12px';t.style.marginBottom='5px';row.append(t);const b=el('div');b.style.background='currentColor';b.style.opacity='.6';b.style.height='7px';b.style.width=(100*value/66.8)+'%';row.append(b);figure.append(row);
 }
 const q=el('p','','Chipped-stone debris in the enclosure ditch, 118 fragments');q.style.marginTop='25px';figure.append(q);
 const bar=el('div');bar.style.display='flex';bar.style.height='12px';bar.style.margin='8px 0';
 for(const [value,color] of [[45,'#adbaa7'],[40,'#8e8172'],[33,'#777777']]){const b=el('div');b.style.flex=String(value);b.style.background=color;bar.append(b)}figure.append(bar,el('p','','Crystal quartz 45 (38%) · Chert 40 (34%) · Other stone 33 (28%)'));
 const caption=el('figcaption','','Original summary diagram drawn from Wright and Loveland (2015), table 1 and figure 9. ');caption.append(link('Read the archaeological study',garden),document.createTextNode(' · '),link('Explore the Garden Creek virtual exhibit',exhibit));figure.append(caption);main.append(figure);return;
 }
 if(key==='sources'){
 const section=el('section','tr-cherokee-sources');section.append(el('h4','','Essential readings'));
 const list=el('ul');for(const [title,url] of references){const li=el('li');li.append(link(title,url));list.append(li)}section.append(list);main.append(section);
 }
}
