const assetRoot = '/assets/diaries/entry013/';
const georgiaArchive = 'https://dlg.usg.edu/record/dlg_zlna_pam005';
const bethune = 'https://www.loc.gov/item/2004633028/';

const plates = {
  homelands: [
    ['timberlake-overhill-towns-1762.webp', 668, 1072,
      'Henry Timberlake, A Draught of the Cherokee Country, drawn in 1762. It shows Overhill Cherokee towns along the Little Tennessee River and lists town leaders and the number of fighting men. [University of Tennessee Libraries](https://digitalcollections.lib.utk.edu/concern/books/525a9cb9-d055-448c-8a0f-e2687660fcd9).'],
    ['south-carolina-cession-1777.webp', 2010, 1574,
      'Map of the Cherokee lands ceded to South Carolina at the May 1777 congress at DeWitt’s Corner. The map estimates the cession at about 1,697,700 acres and marks the new boundary in red. [Library of Congress](https://www.loc.gov/resource/g3910.ar152200/).'],
    ['cary-southeast-1806.webp', 2048, 1821,
      'John Cary, A New Map of Part of the United States of North America, 1806, as dated in the cartouche. The map covers the Carolinas, Georgia and the Floridas and names Cherokee, Muscogee (Creek) and Chickasaw territories. [Geographicus](https://www.geographicus.com/P/AntiqueMap/NCSCGAFL-cary-1806).'],
    ['cherokee-nation-new-echota.webp', 1200, 630,
      'Cherokee Nation in the Southeast before removal, a later reconstruction of towns, missions and routes around the capital at New Echota. Cartographer and date unverified.'],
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
    ['sturtevant-eastern-map-detail.webp', 900, 657,
      'Eastern detail of Early American Indian Tribes, Culture Areas, and Linguistic Stocks, attributed on the reproduced panel to William C. Sturtevant, Smithsonian Institution, 1966. [Related National Atlas edition at the Library of Congress](https://www.loc.gov/item/95682185/).'],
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
