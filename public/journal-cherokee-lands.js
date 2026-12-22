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

export function journalCherokeeLands(main, key, journalMedia) {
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

  const images = plates[key].map(([file, width, height, caption]) =>
    ({url: assetRoot + file, width, height, caption}));
  const gallery = journalMedia(main, images);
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
