const assetRoot = '/assets/diaries/entry013/';
const georgiaArchive = 'https://dlg.usg.edu/record/dlg_zlna_pam005';
const sturtevant = 'https://www.loc.gov/item/95682185/';
const bethune = 'https://www.loc.gov/item/2004633028/';

const plates = {
  opening: [
    ['gpb-cherokee-nation.webp', 2048, 1448,
      'The Cherokee Nation around New Echota before forced removal. The map shows towns, missions, roads and waterways across the borders of present-day Georgia, Tennessee, Alabama and North Carolina. [Georgia Public Broadcasting, Georgia Studies](https://georgiastudies.gpb.org/units/unit-4/chapter-10/section-4).'],
  ],
  continental: [
    ['gallatin-north-america-1836.webp', 2048, 1880,
      'Albert Gallatin, Map of the Indian Tribes of North America, published by the American Antiquarian Society in 1836. Gallatin combines estimates for about 1600 along the Atlantic and about 1800 farther west. [David Rumsey Map Collection](https://www.davidrumsey.com/maps3066.html).'],
    ['powell-linguistic-stocks.jpg', 1521, 1818,
      'John Wesley Powell, Map of Linguistic Stocks of American Indians, Eleventh U.S. Census plate based on the Bureau of Ethnology’s Seventh Annual Report. Powell uses the same colour for Iroquoian languages in the southern Appalachians and farther north. [Library of Congress](https://www.loc.gov/item/2001620496/).'],
    ['national-geographic-languages-2004.webp', 2048, 2048,
      'National Geographic, “Potent Echoes,” September 2004. The map approximates the extent of Indigenous language families at the time of first European contact, a date that varied from region to region. Cherokee appears in the Iroquoian group.'],
    ['sturtevant-national-atlas.webp', 2048, 1390,
      'William C. Sturtevant, Early Indian Tribes, Culture Areas, and Linguistic Stocks, Smithsonian Institution, 1967, National Atlas edition issued by the U.S. Geological Survey. Symbols, lines and colours identify peoples, culture areas and language families. [Library of Congress](' + sturtevant + ').'],
    ['sturtevant-southeast-detail.webp', 1691, 2048,
      'Detail of Sturtevant’s map centred on the Southeast. It locates Cherokee communities in the southern Appalachians alongside Muscogee, Catawba and other neighbouring peoples. Purple denotes the Iroquoian language family. [Full sheet at the Library of Congress](' + sturtevant + ').'],
  ],
  homelands: [
    ['timberlake-overhill-towns-1762.webp', 668, 1072,
      'Henry Timberlake, A Draught of the Cherokee Country, drawn in 1762. It shows Overhill Cherokee towns along the Little Tennessee River and lists town leaders and the number of fighting men. [University of Tennessee Libraries](https://digitalcollections.lib.utk.edu/concern/books/525a9cb9-d055-448c-8a0f-e2687660fcd9).'],
    ['south-carolina-cession-1777.webp', 2010, 1574,
      'Map of the Cherokee lands ceded to South Carolina at the May 1777 congress at DeWitt’s Corner. The map estimates the cession at about 1,697,700 acres and marks the new boundary in red. [Library of Congress](https://www.loc.gov/resource/g3910.ar152200/).'],
    ['cary-southeast-1806.webp', 2048, 1821,
      'John Cary, A New Map of Part of the United States of North America, 1806, as dated in the cartouche. The map covers the Carolinas, Georgia and the Floridas and names Cherokee, Muscogee (Creek) and Chickasaw territories. [Geographicus](https://www.geographicus.com/P/AntiqueMap/NCSCGAFL-cary-1806).'],
  ],
  survey: [
    ['georgia-latest-authorities-1831.webp', 1080, 720,
      'Georgia, from the Latest Authorities, with the cartouche dated 1831. The map labels Cherokee country in the north and the Muscogee (Creek) Nation across much of the interior.'],
    ['finley-georgia-detail-1830.jpg', 576, 426,
      'Detail of a map of Georgia attributed to Anthony Finley of Philadelphia, dated 1830 in the source notes. Cherokee country is shaded yellow, with Spring Place and Taloney marked.'],
    ['bethune-georgia-survey-1831.webp', 2048, 1589,
      'John Bethune, surveyor general of Georgia, map of Cherokee lands surveyed under an act of the Georgia legislature, Milledgeville, 1831. Numbered districts divide the territory. [Library of Congress](' + bethune + ').'],
    ['bethune-cartouche-detail.webp', 1140, 1174,
      'Detail of the title cartouche on Bethune’s 1831 survey. The inscription records an area of 4,366,554 acres and advertises the land’s gold mines and fertility. [Full map at the Library of Congress](' + bethune + ').'],
  ],
  removal: [
    ['smithsonian-cherokee-removal.webp', 1895, 1259,
      'Cherokee removal from the Southeast to Indian Territory following the Treaty of New Echota. Cartography by Gene Thorp / Cartographic Concepts, Inc. © Smithsonian Institution, National Museum of the American Indian. [Native Knowledge 360°](https://americanindian.si.edu/nk360/removal-six-nations/cherokee/map.cshtml).'],
    ['mcalpine-indian-territory-1900.webp', 1024, 1381,
      'R. L. McAlpine, Map of the Cherokee Nation, Indian Territory, 1900. Compiled from U.S. Geological Survey records for the Department of the Interior commission and lithographed by Julius Bien & Co. The legend distinguishes four classes of land. [Catalogue and scan](https://raremaps.com/gallery/detail/20495/map-of-the-cherokee-nation-indian-territory-1900).'],
  ],
  retrospective: [
    ['royce-cherokee-cessions-1884.webp', 2048, 1853,
      'Charles C. Royce, map of the former territorial limits of the Cherokee Nation, 1884. Numbered areas correspond to a chronological schedule of land cessions. Plate VIII, Bureau of Ethnology. [Library of Congress](https://www.loc.gov/item/99446145/).'],
    ['mooney-cherokee-country-1900.webp', 1588, 1095,
      'James Mooney, The Cherokee Country, dated 1900. Three outlines mark the extent of Cherokee claims, the boundary at the end of the American Revolution and the boundary at the final cession, as defined in the map’s legend. Plate III, Nineteenth Annual Report of the Bureau of American Ethnology. Reproduction supplied by Ferris Trading Company. [Smithsonian Institution](https://www.si.edu/es/object/archives/components/sova-naa-photolot-176-ref13934).'],
  ],
};

// Group comparable maps while keeping the main survey and removal route readable at full width.
const editorialPlates={
  'town-network':[plates.opening[0],plates.homelands[0]],
  'cessions':plates.homelands.slice(1),
  'phoenix':[['cherokee-phoenix-1828.jpg',818,1024,
    'The Cherokee Phoenix, April 10, 1828, New Echota. English and Cherokee typography on the front page. [Library of Congress](https://www.loc.gov/item/97512373/), no known restrictions on publication.']],
  'survey-context':plates.survey.slice(0,2),
  'bethune':[plates.survey[2]],
  'removal-route':[plates.removal[0]],
  'indian-territory':[plates.removal[1]]
};

export function journalCherokeeLands(main, key, journalMedia) {
  if (extraGallery(main,key,journalMedia)) return;
  if (key === 'appeal') {
    const scan = 'https://dlg.usg.edu/images/iiif/2/dlg%2Fdlg%2Fzlna%2Fdlg_zlna_pam005%2Fdlg_zlna_pam005-00001.jp2/full/full/0/default.jpg';
    const caption = 'Chostosa and other signatories, An Appeal of the Cherokees, to the People of the United States, first page, 1830. Hargrett Rare Book and Manuscript Library, University of Georgia Libraries, E78 .G3 A6. [Facsimile and transcription](' + georgiaArchive + ').';
    const gallery = journalMedia(main, [{url: scan, width: 800, height: 800, caption}]);
    gallery.querySelector('img').addEventListener('error', event => {
      const excerpt = document.createElement('blockquote');
      excerpt.className = 'tr-journal-exchange';
      excerpt.textContent = '“The occasion of our present Address, is one which affects, not only the well-being, but the very existence of our country.”';
      event.currentTarget.replaceWith(excerpt);
    }, {once:true});
    return;
  }

  const images = (editorialPlates[key]||plates[key]).map(([file, width, height, caption]) =>
    ({url: assetRoot + file, width, height, caption}));
  const gallery = journalMedia(main, images);
  if(['town-network','cessions','survey-context','retrospective'].includes(key))gallery.classList.add('tr-cherokee-map-pair');
  if(['phoenix','indian-territory'].includes(key))gallery.classList.add('tr-cherokee-portrait-plate');
  for (const [index, image] of [...gallery.querySelectorAll('img')].entries()) {
    const link = document.createElement('a');
    link.href = images[index].url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', 'Open full-size image: ' + image.alt);
    image.replaceWith(link);
    link.append(image);
  }
}

const siteSources = {
  origins: [
  [
    "Museum of the Cherokee People. (n.d.). Cherokee history.",
    "https://motcp.org/learn/cherokee-history/"
  ],
  [
    "Duncan, B. R., & Riggs, B. H. (2003). Cherokee Heritage Trails Guidebook. University of North Carolina Press.",
    "https://uncpress.org/9780807854570/cherokee-heritage-trails-guidebook/"
  ],
  [
    "Loftin, J. D., & Frey, B. E. (2024). People of Kituwah: The Old Ways of the Eastern Cherokees. University of California Press.",
    "https://www.ucpress.edu/books/people-of-kituwah/hardcover"
  ],
  [
    "Loftin, J. D., & Frey, B. E. (2019). Eastern Cherokee creation and subsistence narratives: A Cherokee and religious interpretation. American Indian Culture and Research Journal, 43(1), 83–98.",
    "https://doi.org/10.17953/aicrj.43.1.loftin-frey"
  ],
  [
    "Handwerk, B. (2023, January 12). Ancient DNA charts Native Americans’ journeys to Asia thousands of years ago. Smithsonian Magazine.",
    "https://www.smithsonianmag.com/science-nature/ancient-dna-evidence-charts-native-american-migrations-back-across-the-bering-sea-180981435/"
  ],
  [
    "U.S. Geological Survey. (2023, October 5). Study confirms age of oldest fossil human footprints in North America.",
    "https://www.usgs.gov/news/national-news-release/study-confirms-age-oldest-fossil-human-footprints-north-america"
  ],
  [
    "Mooney, J. (1900). Myths of the Cherokee. Nineteenth Annual Report of the Bureau of American Ethnology, 1897–98, Part I. Smithsonian Institution. (Full text: creation, origin of corn and game, Nunnehi, Uktena, and Pilot Knob narratives.)",
    "https://www.gutenberg.org/files/45634/45634-h/45634-h.htm"
  ],
  [
    "Wright, A. P. (2014). Inscribing interaction: Middle Woodland monumentality in the Appalachian Summit, 100 B.C.–A.D. 400 [Doctoral dissertation, University of Michigan].",
    "https://deepblue.lib.umich.edu/bitstream/handle/2027.42/107046/apwright_1.pdf?sequence=1"
  ],
  [
    "Wright, A. P. (2014). History, monumentality, and interaction in the Appalachian Summit Middle Woodland. American Antiquity, 79(2), 277–294.",
    "https://doi.org/10.7183/0002-7316.79.2.277"
  ],
  [
    "National Anthropological Archives. (2022). Cherokee archival subject guide. Smithsonian Institution.",
    "https://www.si.edu/media/NMNH/NMNH-NAASubjectGuide_Cherokee_2022.pdf"
  ],
  [
    "Eastern Band of Cherokee Indians. (n.d.). Uktena: The great horned serpent. Visit Cherokee NC.",
    "https://visitcherokeenc.com/uktena/"
  ],
  [
    "Eastern Band of Cherokee Indians. (n.d.). Tsul’kalu: The slant-eyed giant. Visit Cherokee NC.",
    "https://visitcherokeenc.com/tsul-kalu/"
  ],
  [
    "Lesure, F. G., & Dunn, M. L. (1982). Mineral resource potential map of the Shining Rock Wilderness, Haywood County, North Carolina. US Geological Survey, MF-1290-C.",
    "https://pubs.usgs.gov/publication/mf1290C"
  ],
  [
    "North Carolina Department of Natural and Cultural Resources. (2024). Judaculla Rock (Q-4).",
    "https://www.dncr.nc.gov/blog/2024/01/23/judaculla-rock-q-4"
  ],
  [
    "National Park Service. (2024). Ancient name returns to Smokies’ highest peak.",
    "https://www.nps.gov/articles/000/ancient-name-returns-to-smokies-highest-peak.htm"
  ],
  [
    "Dembling, S. (2019). Rivers held a spiritual place in the lives of the Cherokee. Humanities, 40(3). National Endowment for the Humanities.",
    "https://www.neh.gov/article/rivers-held-spiritual-place-lives-cherokee"
  ],
  [
    "Eastern Band of Cherokee Indians. (n.d.). Discover Kituwah Mound: Cherokee Mother Town. Visit Cherokee NC.",
    "https://visitcherokeenc.com/blog/discover-kituwah-mound-cherokee-mother-town/"
  ],
  [
    "North Carolina Department of Natural and Cultural Resources. (2024). Nikwasi (Q-9).",
    "https://www.dncr.nc.gov/blog/2024/01/23/nikwasi-q-9"
  ]
],
  resource: [
    ['Georgia Archives — 1832 Gold Lottery','https://www.georgiaarchives.org/research/1832_gold_lottery/'],
    ['Georgia Department of Transportation — Mining and Mineral Industries of North Georgia','https://www.dot.ga.gov/InvestSmart/Environment/CulturalResources/Pubs/MiningContextFinalReduced.pdf'],
    ['Library of Congress — John Bethune’s 1831 survey','https://www.loc.gov/item/2004633028/'],
    ['Hargrett Rare Book and Manuscript Library — An Appeal of the Cherokees (1830)','https://dlg.usg.edu/record/dlg_zlna_pam005'],
    ['Smithsonian NMAI — Cherokee Removal','https://americanindian.si.edu/nk360/removal-six-nations/cherokee/map.cshtml'],
    ['Cherokee Nation — Remember the Removal: Our Journey','https://umbraco.cherokee.org/about-the-nation/remember-the-removal/our-journey/'],
    ['Cherokee Nation GeoData Center. (2026, January 9). Cherokee Nation Citizens by State, 2026 [Map].','https://cherokee.org/media/ltbmrjmy/cherokee-citizens-by-state-2026.pdf'],
    ['U.S. Census Bureau. (2023). 2020 Census detailed race and ethnicity data.','https://www.census.gov/newsroom/press-releases/2023/2020-census-detailed-dhc-file-a.html'],
    ['Cherokee Nation. (2026). History.','https://www.cherokee.gov/about-the-nation/history'],
    ['Library of Congress. (n.d.). Cherokee Phoenix (New Echota, Ga.), 1828–1829.','https://www.loc.gov/item/sn83020866/'],
    ['National Park Service. (2024). Cherokee relations with US government before removal.','https://home.nps.gov/fosm/learn/historyculture/cherokee-relations-with-us-government-before-removal.htm'],
    ['National Park Service. (n.d.). Transportation during the Cherokee removal, 1837–1839.','https://www.nps.gov/articles/000/introduction-transportation-during-the-cherokee-removal-1837-1839.htm'],
    ['United Keetoowah Band — history and citizenship','https://www.ukb-nsn.gov/about-us'],
    ['North Carolina Department of Administration — Eastern Band enrollment','https://www.doa.nc.gov/divisions/american-indian-affairs/tribes'],
    ['Cherokee Nation Language Department — October 2026','https://language.cherokee.gov/'],
    ['Eastern Band — Kituwah Mother Town','https://visitcherokeenc.com/blog/discover-kituwah-mound-cherokee-mother-town/'],
    ['Bureau of Indian Affairs. (2022). 307-acre fee-to-trust land acquisition for the Eastern Band of Cherokee Indians. Trust Quarterly Newsletter, p. 42.','https://www.bia.gov/sites/default/files/media_document/trust_quarterly_newsletter_issue_6_section508_7_27_2022.pdf#page=42'],
    ['McKie, S. (2022, May 21). Cherokee Tribes come together to celebrate Kituwah. Cherokee One Feather.','https://theonefeather.com/2022/05/21/cherokee-tribes-come-together-to-celebrate-kituwah/']
  ]
};
const commons='https://commons.wikimedia.org/wiki/File:';
const newPlates={
  "mountains": [
    [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Great_Smoky_Mountains_National_Park_03.jpg/1280px-Great_Smoky_Mountains_National_Park_03.jpg",
      4917,
      1951,
      "The southern Appalachian ridges emerging from a sea of cloud, seen from Kuwohi. Photograph: [Niagara66](https://commons.wikimedia.org/wiki/File:Great_Smoky_Mountains_National_Park_03.jpg), 2012, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)."
    ]
  ],
  "hopewell": [
    [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Serpent_effigy%2C_Hopewell_culture%2C_Turner_Group%2C_Mound_4%2C_altar%2C_Little_Miami_Valley%2C_Ohio%2C_200_BC_to_500_AD%2C_mica_-_Native_American_collection_-_Peabody_Museum%2C_Harvard_University_-_DSC06095.jpg/1280px-Serpent_effigy%2C_Hopewell_culture%2C_Turner_Group%2C_Mound_4%2C_altar%2C_Little_Miami_Valley%2C_Ohio%2C_200_BC_to_500_AD%2C_mica_-_Native_American_collection_-_Peabody_Museum%2C_Harvard_University_-_DSC06095.jpg",
      4473,
      3283,
      "Cut mica serpent effigy with a pearl eye, Hopewell culture, Turner Group, Ohio. [Peabody Museum, Harvard University](https://collections.peabody.harvard.edu/objects/details/229474). Photograph: [Daderot](https://commons.wikimedia.org/wiki/File:Serpent_effigy,_Hopewell_culture,_Turner_Group,_Mound_4,_altar,_Little_Miami_Valley,_Ohio,_200_BC_to_500_AD,_mica_-_Native_American_collection_-_Peabody_Museum,_Harvard_University_-_DSC06095.jpg), public domain. This is an example of Hopewell mica craftsmanship, not an object found at Garden Creek."
    ]
  ],
  "judaculla": [
    [
      "https://upload.wikimedia.org/wikipedia/commons/f/f9/JudaCulla_Rock.JPG",
      1600,
      1200,
      "Judaculla Rock, Jackson County, North Carolina. [Spjctim](https://commons.wikimedia.org/wiki/File:JudaCulla_Rock.JPG), public domain."
    ],
    [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Judaculla_Rock_Detail.jpg/960px-Judaculla_Rock_Detail.jpg",
      2592,
      3872,
      "Detail of the carved soapstone surface, showing the dense accumulation of petroglyphs. [QueenOfFrogs](https://commons.wikimedia.org/wiki/File:Judaculla_Rock_Detail.jpg), 2014, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)."
    ]
  ],
  "shining": [
    [
      "https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/ShiningRockWilderness.jpg/1280px-ShiningRockWilderness.jpg",
      2200,
      1800,
      "Rock outcrop in the Shining Rock Wilderness. [National Scenic Byways Program, US Department of Transportation](https://commons.wikimedia.org/wiki/File:ShiningRockWilderness.jpg), public domain. The photograph shows the wider landscape of the Balsam Mountains; the USGS report documents the monumental white quartz exposure at Shining Rock summit."
    ]
  ],
  "kuwohi": [
    [
      "https://upload.wikimedia.org/wikipedia/commons/7/71/Andrews-bald-from-clingmans-dome.jpg",
      1198,
      894,
      "Andrews Bald and the cloud-filled valleys below Kuwohi. [Brian Stansberry](https://commons.wikimedia.org/wiki/File:Andrews-bald-from-clingmans-dome.jpg), 2006, [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/)."
    ]
  ],
  "deep-creek": [
    [
      "https://live.staticflickr.com/4509/38171147162_76130e351f_b.jpg",
      1024,
      576,
      "A waterfall in the Deep Creek area, Great Smoky Mountains, November 2017. [Patrick Mueller, Deep Creek](https://www.flickr.com/photos/pmuellr/38171147162), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)."
    ],
    [
      "/assets/diaries/entry009/quartz.jpeg",
      null,
      null,
      "Quartz crystal cluster, a mineral specimen from the Thinking Rocks image archive. An optical analogy, not a depiction or identification of the Ulunsuti."
    ]
  ],
  "rivers": [
    [
      "https://upload.wikimedia.org/wikipedia/commons/d/d6/OcanalufteeRiver.jpg",
      1167,
      793,
      "The Oconaluftee River at Cherokee, North Carolina. [Jan Kronsell](https://commons.wikimedia.org/wiki/File:OcanalufteeRiver.jpg), 2000, public domain."
    ]
  ],
  "kituwah": [
    [
      "https://upload.wikimedia.org/wikipedia/commons/e/eb/Kittuwa-mound-cherokee-nc1.jpg",
      null,
      null,
      "Kituwah Mound in the Tuckasegee River valley, 2008. [Brian Stansberry](https://commons.wikimedia.org/wiki/File:Kittuwa-mound-cherokee-nc1.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)."
    ]
  ]
};
const make=(tag,cls='',value='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value)el.textContent=value;return el};
function link(label,url){const a=make('a','',label);a.href=url;if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}return a;}
function figure(main,caption){const f=make('figure','tr-cherokee-figure');main.append(f);if(caption)f.append(make('figcaption','',caption));return f;}
function sourceList(main,key){const f=make('section','tr-cherokee-sources');f.classList.toggle('tr-cherokee-essential',key==='origins');f.append(make('h4','',key==='origins'?'Essential readings and sources':'Sources and further reading'));const list=make('ul');for(const [label,url] of siteSources[key]){const li=make('li');li.append(link(label,url));list.append(li)}f.append(list);main.append(f)}
const phases=[
 ['Before 8000 BCE','Paleoindian','Early human occupation of the Southern Appalachians.'],
 ['8000–1000 BCE','Archaic','Regional hunter-gatherer communities; stone technologies.'],
 ['1000–300 BCE','Early Woodland','Pottery and early regional Woodland traditions.'],
 ['300 BCE–800 CE','Middle Woodland','Pigeon and Connestee traditions; Hopewell interaction sphere c. 100 BCE–400 CE.'],
 ['800–1100 CE','Late Woodland','Local communities and regional transitions.'],
 ['1100–1450 CE','Mississippian / Pisgah','Agricultural communities, ceremonial platforms and ancestral Cherokee cultural forms.'],
 ['c. 1400–1838','Qualla phase','Distinctive Cherokee material culture; chronological overlap with late Pisgah.'],
 ['1540 onward','Historical Cherokee','Recorded European encounters; political consolidation of networks of Cherokee towns.']
];
function chronology(main){const f=figure(main,'Approximate regional sequence. The phases overlap; they describe material cultures, not abrupt ethnic replacements. After Alice P. Wright and the NC Historic Preservation Office.');
 const rows=make('ol','tr-cherokee-timeline');
 for(const [date,title,desc] of phases){const li=make('li');const content=make('div');content.append(make('strong','',title),make('p','',desc));li.append(make('time','',date),content);rows.append(li)}
 f.prepend(rows);}
function cosmology(main){const f=figure(main,'Diagram of the elements and sequence of creation in James Mooney’s historical transcription of How the World Was Made (1900). An editorial visualization, not a traditional Cherokee image.');const img=make('img','tr-cherokee-cosmology-image');img.src=assetRoot+'cherokee-cosmology.svg';img.alt='The upper world and rock vault, the island suspended from four cords, mountains shaped by the Great Buzzard, and the water beetle bringing up mud from the primordial waters.';img.width=1000;img.height=690;const a=link('',img.src);a.setAttribute('aria-label','Open the full-size cosmology diagram');a.append(img);f.prepend(a);}
function parcels(main,journalMedia){const row=make('div','tr-cherokee-lottery-comparison');main.append(row);const [file,width,height,caption]=plates.survey[3];const plate=journalMedia(row,[{url:assetRoot+file,width,height,caption}]);const pic=plate.querySelector('img');const full=link('',pic.src);full.setAttribute('aria-label','Open full-size survey cartouche');pic.replaceWith(full);full.append(pic);const f=figure(row,'Area comparison, not a historical survey drawing. Georgia Archives: 1832 land and gold lotteries. Grid units each represent 40 acres; farm lots had four times the area of gold lots.');
 const g=make('div','tr-cherokee-parcels');for(const [name,value,count] of [['Farm lot','160 acres',4],['Gold lot','40 acres',1]]){const card=make('div');const visual=make('div','tr-cherokee-parcel-grid');for(let i=0;i<4;i++){const square=make('span',i<count?'filled':'');visual.append(square)}card.append(make('strong','',value),make('p','',name),visual);g.append(card)}f.prepend(g);}
function population(main){const f=figure(main,'Cherokee Nation: January 2026 citizenship report. Eastern Band: North Carolina Department of Administration. United Keetoowah Band: tribal website. Reporting dates differ.');
 const g=make('div','tr-cherokee-population');for(const [number,nation,place] of [['477,673','Cherokee Nation','Tahlequah, Oklahoma'],['16,000+','Eastern Band of Cherokee Indians','Qualla Boundary, North Carolina'],['14,000+','United Keetoowah Band','Tahlequah, Oklahoma']]){const card=make('div');card.append(make('strong','',number),make('p','',nation),make('span','',place));g.append(card)}f.prepend(g);}
const sites=[
 ['Kituwah',35.43955,-83.4034,'Mother town and sacred fire, in the Tuckasegee valley. Marker location.','https://visitcherokeenc.com/blog/discover-kituwah-mound-cherokee-mother-town/'],
 ['Judaculla Rock',35.301246,-83.110127,'Soapstone petroglyph site associated with Tsul’kalu, master of game animals.','https://visitcherokeenc.com/tsul-kalu/'],
 ['Shining Rock',35.368,-82.8622,'The white quartz summit; the surrounding region includes Pilot Knob, home of the primordial human couple Kanati and Selu.','https://pubs.usgs.gov/publication/mf1290C'],
 ['Kuwohi',35.5629,-83.4985,'Sacred summit where medicine people sought guidance; a refuge in the era of forced removal. Cherokee name restored in 2024.','https://www.nps.gov/articles/000/ancient-name-returns-to-smokies-highest-peak.htm'],
 ['Nikwasi Mound',35.184827,-83.373264,'Ancient town and ceremonial mound; in Nunnehi narratives, a dwelling of spirit people beneath the earth.','https://www.dncr.nc.gov/blog/2024/01/23/nikwasi-q-9'],
 ['Deep Creek',35.4318,-83.4485,'Publicly shared narrative landscape of Uktena and the Ulunsuti.','https://visitcherokeenc.com/uktena/'],
 ['Oconaluftee River',35.48454,-83.31543,'A living river in Cherokee country; the marker locates the USGS monitoring station.','https://waterdata.usgs.gov/monitoring-location/USGS-03511000/']
];
function sacredMap(main){
 const f=figure(main,'Sacred sites and ancestral towns of the Southern Appalachians. Select a location to read its description and open it in Google Maps.');
 const map=make('div','tr-cherokee-map');map.setAttribute('role','group');map.setAttribute('aria-label','Interactive map of Cherokee sacred geography');
 const tiles=make('div','tr-cherokee-tiles');for(let y=403;y<=404;y++)for(let x=274;x<=276;x++){const img=make('img');img.src='https://tile.openstreetmap.org/10/'+x+'/'+y+'.png';img.alt='';img.loading='lazy';img.addEventListener('error',()=>map.classList.add('tr-cherokee-map-unavailable'),{once:true});img.referrerPolicy='strict-origin-when-cross-origin';tiles.append(img)}map.append(tiles);
 const attr=link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright');attr.className='tr-cherokee-map-credit';map.append(attr);
 const list=make('div','tr-cherokee-map-list');const detail=make('div','tr-cherokee-map-detail');detail.setAttribute('aria-live','polite');const pins=[],buttons=[];
 function choose(i){for(let j=0;j<sites.length;j++){pins[j].setAttribute('aria-pressed',String(i===j));buttons[j].setAttribute('aria-pressed',String(i===j))}const [name,lat,lon,desc,url]=sites[i];detail.replaceChildren(make('strong','',name),make('p','',desc),link('Read source',url),link('Open in Google Maps','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat+','+lon)))}
 for(const [i,[name,lat,lon]] of sites.entries()){
  const x=(lon+180)/360*1024,y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*1024;
  const pin=make('button','tr-cherokee-pin',String(i+1));pin.type='button';pin.title=name;pin.setAttribute('aria-label',name);pin.style.left=((x-274)/3*100)+'%';pin.style.top=((y-403)/2*100)+'%';pin.onclick=()=>choose(i);pins.push(pin);map.append(pin);
  const b=make('button','',String(i+1).padStart(2,'0')+'  '+name);b.type='button';b.onclick=()=>choose(i);buttons.push(b);list.append(b)
 }
 f.prepend(map,list,detail);choose(0);
}
function extraGallery(main,key,journalMedia){
 if(newPlates[key]){const g=journalMedia(main,newPlates[key].map(([url,width,height,caption])=>({url,width,height,caption})));g.classList.add('tr-cherokee-'+key);for(const pic of g.querySelectorAll('img')){const a=link('',pic.src);a.setAttribute('aria-label','Open photograph');pic.replaceWith(a);a.append(pic)}return true;}
 if(key==='timeline'){chronology(main);return true;}
 if(key==='cosmology'){cosmology(main);return true;}
 if(key==='sacred-map'){sacredMap(main);return true;}
 if(key==='parcels'){parcels(main,journalMedia);return true;}
 if(key==='population'){population(main);return true;}
 if(key==='origins-sources'||key==='resource-sources'){sourceList(main,key.split('-')[0]);return true;}
 if(key==='next'||key==='previous'){const p=make('p','tr-cherokee-related');p.append(link(key==='next'?'Continue to The Making of a Mineral Frontier →':'← The Land That Made a People','/appalachian-diaries?entry='+(key==='next'?'014':'013')));main.append(p);return true;}
 return false;
}
