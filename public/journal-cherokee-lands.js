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
  if (frontierGallery(main,key,journalMedia)) return;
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
    ["South Carolina Department of Archives and History. (2026). Treaty of DeWitt’s Corner, May 20, 1777 [Transcription].","https://scdah.sc.gov/index.php/news/2026-03/transcription-treaty-dewitts-corner-may-20-1777"],
    ["Royce, C. C. (1884). Map of the former territorial limits of the Cherokee Nation of Indians [Map]. Library of Congress.","https://www.loc.gov/resource/g3861e.np000155/"],
    ["Mooney, J. (1900). The Cherokee Country [Map]. Nineteenth Annual Report of the Bureau of American Ethnology, plate III.","https://www.gutenberg.org/files/45634/45634-h/images/pl-03h.jpg"],
    ["Green, O. (c. 1832). A map of the first section of the Cherokee Territory [Map]. Hargrett Library, University of Georgia.","https://dlg.usg.edu/record/guan_hmap_hmap1833g6a"],
    ["Green, O. (c. 1832). A map of the second section of the Cherokee Territory [Map]. Library of Congress.","https://www.loc.gov/item/82690523/"],
    ["Georgia Archives. (n.d.). 1832 Land Lottery.","https://www.georgiaarchives.org/research/1832_land_lottery/"],
    ["National Park Service. (n.d.). History and culture: Trail of Tears National Historic Trail.","https://www.nps.gov/trte/learn/historyculture/index.htm"],
    ["Georgia Department of Natural Resources. (n.d.). New Echota State Historic Site.","https://gastateparks.org/newechota"],
    ["Cherokee Phoenix. (1832, January 21). Georgia laws: An act to lay out the Gold region [Historical newspaper]. Western Carolina University.","https://www.wcu.edu/library/DigitalCollections/CherokeePhoenix/Vol4/no27/georgia-laws-page-2-column-3b-page-3-column-1a.html"],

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
      "/assets/diaries/entry013/blueridgeparkway.webp",
      1023,
      770,
      "Cloud-filled valleys and autumn ridges along the Blue Ridge Parkway, Southern Appalachians. Photograph: David Allen."
    ],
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
      "/assets/diaries/entry013/judaculla-rock.webp",
      2048,
      1304,
      "Historic postcard of Judaculla Rock near Sylva, Jackson County, North Carolina, showing the dense accumulation of petroglyphs across the soapstone surface. Photograph: Larry W. Mull (postcard credit)."
    ]
  ],
  "shining": [
    [
      "/assets/diaries/entry013/shining-rock01.webp",
      1300,
      859,
      "White quartz outcrops at Shining Rock, looking across the surrounding Balsam Mountains. Photograph: Jerry Whaley."
    ],
    [
      "/assets/diaries/entry013/shining-02.webp",
      866,
      1298,
      "White quartz exposed in the forest of Shining Rock Wilderness. Photograph: Jerry Whaley."
    ],
    [
      "/assets/diaries/entry013/shining-03.webp",
      866,
      1296,
      "Massive white quartz outcrops at Shining Rock. Photograph: Jerry Whaley."
    ]
  ],
  "kuwohi": [
    [
      "/assets/diaries/entry013/fromkuwohi.webp",
      1280,
      853,
      "View from Kuwohi: mountain ridges emerging from a sea of cloud in the Great Smoky Mountains. Photograph: Getty Images."
    ],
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
function parcels(main,journalMedia){const f=figure(main,'Area comparison based on Georgia’s 1832 lotteries. Each square represents 40 acres; agricultural lots had four times the area of gold lots. Not a historical survey drawing.');
 const g=make('div','tr-cherokee-parcels');for(const [name,value,count] of [['Agricultural lot','160 acres',4],['Gold lot','40 acres',1]]){const card=make('div');const visual=make('div','tr-cherokee-parcel-grid');for(let i=0;i<4;i++){const square=make('span',i<count?'filled':'');visual.append(square)}card.append(make('strong','',value),make('p','',name),visual);g.append(card)}f.prepend(g);}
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
 if(key==='next'||key==='previous'){const p=make('p','tr-cherokee-related');p.append(link(key==='next'?'Continue to The Cherokee Gold Districts →':'← The Land That Made a People','/appalachian-diaries?entry='+(key==='next'?'014':'013')));main.append(p);return true;}
 return false;
}

const greenFirstBase='https://dlg.usg.edu/images/iiif/2/dlg%2Fguan%2Fhmap%2Fguan_hmap_hmap1833g6a%2Fguan_hmap_hmap1833g6a-00001.jp2';
const greenSecondImage='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/A_map_of_the_second_section_of_that_part_of_Georgia_now_known_as_the_Cherokee_Territory_in_which_are_delineated_all_the_districts_%26_lots_which_by_an_act_of_the_General_Assembly_were_designated_the_LOC_82690523.jpg/1920px-thumbnail.jpg';
const greenSecondFull='https://www.loc.gov/item/82690523/';
const greenFirstRecord='https://dlg.usg.edu/record/guan_hmap_hmap1833g6a';
const appealTranscript="AN APPEAL OF THE CHEROKEES, TO THE PEOPLE OF THE UNITED STATES.\n\nThe Cherokee Phoenix of September 11th, contains the proceedings of a meeting in Agnohee District, Cherokee Nation, viz: resolutions of thanks to \"William Penn,\" and to those Senators, Representatives, Editors, memorialists and other citizens, who have taken an interest in their behalf, -- appended to which is the following ADDRESS:\n\nFriends and Brethren: --\n\nThe occasion of our present Address, is one which affects, not only the well-being, but the very existence of our country.\n\nA course of policy, has of late been pursued with relation to us, which we consider to be at variance with the most solemn treaties, and which has filled our minds with painful anxiety.\n\nOppression is at this moment vigorous operation, under the appellation of 'Laws of Georgia.' These overbearing and cruel edicts, are evidently designed, to exterminate us from the earth. Under the sable banners of these pretended laws, are already marshalled, for the purposes of rapine and plunder, a host of the most abandoned characters, who drive off our property, brake the repose of our families, imprison our persons, and threaten our lives. But these laws grant us no hearing, they afford us no redress.\n\nWe consider these doings to be flagrant violations of those indentical [identical] treaties, by virtue of which millions of acres of land, once ours, are now vested in the United States, as the price of protection against these very evils.\n\nWe have asked your Executive, for the stipulated protection, but it is not granted. We have petitioned Congress; but without success. We have assumed the attitude of abject suppliants, in soliciting that, for which we have paid, in full tale; but we have met nothing but mortifying repulses. -- We are grieved. We are oppressed. What are we to do? Where shall we look for succour [succor] ? The arm of your President, heretofore potent, to enforce justice, has lost its wonted energy; he cannot help us.\n\nThe State of Georgia, in the vehemence of her thirst for sovereignty, has overleaped her bounds. She tramples on our dearest rights, and frowns to silence the interrogatories of Justice.\n\nPeople of America, where shall we look? Republicans, we appeal to you. Christians, we appeal to you. We need the exertion of your strong arm; we need the utterance of your commanding voice: we need the aid of your prevailing prayers.\n\nIn times past, your compassions yearned over our moral desolations, and the misery which was spreading amongst us, through the failure of game, our ancient resource. The cry of our wretchedness reached your hearts, you supplied us with implements of husbandry, and domestic industry, which enabled us to provide food and clothing for ourselves. You sent us instruction in letters and the true religion, which has chased away much of our mental and moral darkness.\n\nYour wise President Jefferson, tool much pains to instruct us in the science of civilized government, and recommended the government of the United States and of the several States, as models for our imitation. He urged us also to industry and the acquisition of property. His letter was read in out towns; and we received it as the counsel of a friend. -- We commenced farming. We commenced improving our government. And by gradual advances we have attained our present station.\n\nBut our venerable father, Jefferson, never intimated, that whenever we should arrive at a certain point, in the science of government and the knowledge of the civilized arts, that then our rights would be forfeited; our treaties become obsolete; the protection guarantied by them withdrawn; our property confiscated to lawless banditti, and our necks placed under the foot of Georgia.\n\nThe improvements we have made, we attribute in a great degree to the measures originated and carried on, under the fostering care of your enlightened Presidents, and associations of pious individuals among your citizens.\n\nIf your benevolence responded to our silent petitions, when we possessed no other claims than our wretchedness, and no other advocate than the generous emotions of your own breasts, we feel assured that our appeal will not be disavowed, when we ask for justice at your hands.\n\nMuch industry has been employed to misrepresent our condition. Our faults and our misfortunes and our defects, have been magnified; and unfounded odium has been cast upon our name, as if the worthlessness of our character, and the degradation of our condition, could exonerate the United States government from her engagements, and annul the binding force of the treaties.\n\nSometimes our untamable barbarism and deplorable degradation, are urged against us; and at others, our civilization and our cultivation of the domestic and social advantages, resulting therefrom, are charged upon us, as unpardonable crimes.\n\nIt has been frequently asserted, that we are willing and even desirous, to go on to the west! We assure our friends it is not so. We love our homes: we love our families: we love to dwell by our father's graves. We love to think that this land is our Great Creator's gift to them, that he has permitted us to enjoy it after them, and that our offspring are preparing to succeed us in the inheritance.\n\nThis land is our last refuge; and it is our own. Our title to it has no defect but the inferiority of our physical force, and this defect is amply supplied by our compacts with the powerful and magnanimous government of the United States.\n\nRespected and honored friends, permit us to speak plainly. Much has been done against us. Promises, threats, and stratagems have been employed. But we are still unshaken in our attachment to the land of our birth, and we do solemnly protest against the exercise of oppressive measures to effect our removal.\n\nWe protest against the extension of the laws of Georgia, over any part of our territory; against the occupancy of our lands, by United States citizens, in virtue of compacts between the United States government and another nation, with which we have no political connexion [connection], and which possesses no rights, within our territory against the removal of our boundary lines; and against the employment of money or other bribes, to corrupt our citizens and induce them to become traitors to their country; and against the distribution of our annuities amongst individuals, as, being all contrary to the letter and spirit of our treaties.\n\nWe are greatly encouraged, in bearing up under accumulated wrongs, to know, that our rights are acknowledged and our claims advocated, by a great majority, of the wise, the honorable, and the virtuous among the citizens of the United States.\n\nBrethren, while we beg your acceptance of the imperfect expression of our unfeigned gratitude, for your past exertions, we ask, with the most earnest solicitude and respect, the continuance of your aid, in every way, which your wisdom and philanthropy may dictate.\n\nAnd trusting to the guidance of an all wise Providence, we are encouraged to look forward, through generations yet to come, in the hope that the Cherokees will be still known on their native soil, that the light of truth which already illuminates our horizon, will advance to meridian splendor, and that the magnanimous deeds of the vindicators of our rights will live in the memory and the veneration of our posterity, long after our bodies shall have mingled with the dust.\n\nSigned by order and on behalf of the meeting.\n\nCHOSTOSA, Chairman.\nJOHN WICKLIFF, Clerk.\nJOHN TIMSON,\nSWEETWATER.\nSITUAGI,\nKANEEDA.";
const frontierTimeline=[
 ['1825','New Echota','The Cherokee national capital is established.'],
 ['1827–1828','Constitution and press','The Cherokee Nation adopts its constitution; the Cherokee Phoenix begins publication.'],
 ['1828–1829','Georgia Gold Rush','Gold discoveries accelerate pressure on Cherokee land.'],
 ['1830','Removal Act and Cherokee appeal','Congress passes the Removal Act; Cherokee signatories protest Georgia’s laws.'],
 ['1831','Bethune’s survey','Georgia measures and divides 4,366,554 acres; lawmakers designate gold districts.'],
 ['1832','Land and gold lotteries','Georgia allocates 160-acre land lots and 40-acre gold lots; Worcester v. Georgia affirms Cherokee sovereignty.'],
 ['1835–1836','Treaty of New Echota','A minority faction signs; the Senate ratifies despite Cherokee opposition.'],
 ['1838–1839','Forced removal','Cherokee families are forcibly displaced to Indian Territory.'],
 ['1839','Reconstitution in Indian Territory','The Cherokee Nation adopts a new constitution.']
];
function frontierGallery(main,key,journalMedia){
 const local=(plate,full)=>({url:assetRoot+plate[0],width:plate[1],height:plate[2],caption:plate[3],full});
 const entries={
  'gold-engraving':{url:assetRoot+'gold-districts-engraving.webp',width:710,height:592,caption:'Diagram of original Cherokee County in 1832, with stippled gold districts, reproduced from a supplied reference image. [Compare the historical district diagram and county boundaries](https://cherokee.thegaproject.org/map-original-counties/).',full:'https://cherokee.thegaproject.org/map-original-counties/'},
  'gold-districts':{url:assetRoot+'gold-districts.webp',width:1284,height:935,caption:'Brenda Hawkins, Original Cherokee County, 1832 (2001). Gold districts in yellow; land districts in white. Supplied reference image. [Georgia Archives: list of 33 gold districts](https://www.georgiaarchives.org/research/1832_gold_lottery/).',full:'https://www.georgiaarchives.org/research/1832_gold_lottery/'},
  'smith-district':{url:assetRoot+'smith-district.webp',width:710,height:981,caption:'James F. Smith, The Cherokee Land Lottery (1838), p. 51, District 9, Section 4, Walker County. Supplied reproduction from [Case Auctions, lot 490](https://caseantiques.com/item/lot-490-cherokee-land-lottery-book-1838/). [Digitized original book](https://archive.org/details/cherokeelandlott00smit).',full:'https://archive.org/details/cherokeelandlott00smit'},
  'gold-grant':{url:assetRoot+'gold-grant.webp',width:710,height:1076,caption:'State of Georgia, 1836, forty-acre gold-lottery land grant under Governor William Schley. Supplied reproduction from an Invaluable auction listing. [Georgia Archives: land lottery grant books](https://georgiaarchives.as.atlas-sys.com/repositories/2/resources/789). [Comparable 1832 grant at the Digital Library of Georgia](https://dlg.usg.edu/record/satp_hrl_hrl003).',full:'https://dlg.usg.edu/record/satp_hrl_hrl003'},
  'timberlake':local(plates.homelands[0]),
  'cession-1777':local(plates.homelands[1],'https://www.loc.gov/item/73691572/'),
  'cary':local(plates.homelands[2]),
  'royce':local(plates.retrospective[0],'https://www.loc.gov/resource/g3861e.np000155/'),
  'mooney':{url:assetRoot+'mooney-cherokee-country-clean.webp',width:1800,height:1226,caption:'James Mooney, The Cherokee Country (1900). Plate III, Nineteenth Annual Report of the Bureau of American Ethnology. Original claims (blue), boundary at the close of the Revolution (red), final cession (green). [Project Gutenberg, full-resolution plate](https://www.gutenberg.org/files/45634/45634-h/images/pl-03h.jpg).',full:'https://www.gutenberg.org/files/45634/45634-h/images/pl-03h.jpg'},
  'finley':local(plates.survey[1]),
  'cartouche':local(plates.survey[3],bethune),
  'green-first':{url:assetRoot+'green-cherokee-first-section.webp',width:1140,height:1758,caption:'Orange Green, A Map of the First Section of that part of Georgia now known as the Cherokee Territory, c. 1832. Hargrett Rare Book and Manuscript Library, University of Georgia. [Archival viewer and original scan]('+greenFirstRecord+'). [Exhibition scan](https://digilab.libs.uga.edu/scl/items/show/1710). Public domain.',full:greenFirstRecord},
  'green-second':{url:greenSecondImage,width:1920,height:3038,caption:'Orange Green, A Map of the Second Section of that part of Georgia now known as the Cherokee Territory, c. 1832. Library of Congress, Geography and Map Division, G3921.B5 183- .G71. [High-resolution original]('+greenSecondFull+'). Public domain.',full:greenSecondFull}
 };
 if(entries[key]){
  const item=entries[key],g=journalMedia(main,[item]);const pic=g.querySelector('img');const a=link('',item.full||item.url);
  a.setAttribute('aria-label','Open original map');pic.replaceWith(a);a.append(pic);
  pic.addEventListener('error',()=>{a.replaceChildren(make('span','','Open the archival map'));},{once:true});
  return true;
 }
 if(key==='removal-timeline'){
  const f=figure(main,'Chronology of Cherokee sovereignty, the gold rush, surveying and removal. Sources: Georgia Archives and National Park Service.');
  const rows=make('ol','tr-cherokee-timeline');
  for(const [date,title,desc] of frontierTimeline){const li=make('li'),content=make('div');content.append(make('strong','',title),make('p','',desc));li.append(make('time','',date),content);rows.append(li)}
  f.prepend(rows);return true;
 }
 if(key==='appeal-annex'){
  const section=make('section','tr-cherokee-sources');section.append(make('h4','','Documentary annex'));
  const detail=make('details','tr-cherokee-appeal-annex'),summary=make('summary','','An Appeal of the Cherokees, to the People of the United States (1830) — full text');
  detail.append(summary);
  const note=make('p','','Transcription of the historical pamphlet, preserving the Digital Library of Georgia transcription’s spelling and editorial brackets. Hargrett Rare Book and Manuscript Library, E78 .G3 A6. ');
  note.append(link('Read the archival record and transcription',georgiaArchive));detail.append(note);
  for(const p of appealTranscript.split(/\n\n/)){const para=make('p','',p);if(p.includes('\n'))para.style.whiteSpace='pre-line';detail.append(para);}
  const fac=make('details','tr-cherokee-appeal-facsimile');fac.append(make('summary','','View the four original pages'));
  fac.append(make('p','','The surviving digitized facsimile is 800 × 800 pixels per page; the complete text above is provided for comfortable reading.'));
  for(let n=1;n<=4;n++){
    const url='https://dlg.usg.edu/images/iiif/2/dlg%2Fdlg%2Fzlna%2Fdlg_zlna_pam005%2Fdlg_zlna_pam005-0000'+n+'.jp2/full/full/0/default.jpg';
    const g=journalMedia(fac,[{url,width:800,height:800,caption:'An Appeal of the Cherokees, page '+n+' (1830). [Hargrett Library]('+georgiaArchive+').'}]);
    const img=g.querySelector('img'),a=link('',url);img.replaceWith(a);a.append(img);a.setAttribute('aria-label','Open page '+n);
    img.addEventListener('error',()=>{a.href=georgiaArchive;a.replaceChildren(make('span','','Open page '+n+' in the archive'));},{once:true});
  }
  detail.append(fac);section.append(detail);main.append(section);return true;
 }
 return false;
}
