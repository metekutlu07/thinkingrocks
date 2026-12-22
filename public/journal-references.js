import {element} from './transcript.js?v=messageimages1'
import {journalMedia} from './journal-render.js?v=26eyes1'
const commons='https://commons.wikimedia.org/wiki/File:';
const refs={
 2:{images:[
 {url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/A_new_map_of_the_Cherokee_Nation_%28NBY_15538%29.jpg/960px-A_new_map_of_the_Cherokee_Nation_%28NBY_15538%29.jpg',caption:'Thomas Kitchin, A New Map of the Cherokee Nation, 1760. Colonial-era map of Cherokee towns. [Newberry Library, public domain]('+commons+'A_new_map_of_the_Cherokee_Nation_%28NBY_15538%29.jpg)'},
 {url:'https://upload.wikimedia.org/wikipedia/commons/a/a9/Tear_dress.jpg',caption:'Cherokee Nation Youth Choir in tear dresses, 2008. [U.S. Department of Transportation / NARA, public domain]('+commons+'Tear_dress.jpg)'}
 ],links:[['James Mooney, Myths of the Cherokee (1902 edition), digitized book','https://archive.org/details/mythsofcherokee00moon']]},
 3:{images:[
 {url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Double_Weave_River_Cane_Basket._-_NARA_-_281611.jpg/500px-Double_Weave_River_Cane_Basket._-_NARA_-_281611.jpg',caption:'Double-weave river cane basket. Cherokee Field Office, Indian Arts and Crafts Board. [National Archives, NAID 281611, public domain](https://catalog.archives.gov/id/281611)'},
 {url:'https://upload.wikimedia.org/wikipedia/commons/6/6b/Cherokeetwilledbasketofcane.png',caption:'Eastern Band Cherokee twilled cane basket, collected in 1880. Otis T. Mason, Basket-Work of the North American Aborigines, 1890, plate LIII, fig. 89. [Public domain]('+commons+'Cherokeetwilledbasketofcane.png)'},
 {url:'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/A_Cherokee_Indian_Basket_Maker_on_Cherokee_Indian_Reservation_adjoining_Great_Smoky_Mountains_National_Park_%286886640191%29.jpg/960px-A_Cherokee_Indian_Basket_Maker_on_Cherokee_Indian_Reservation_adjoining_Great_Smoky_Mountains_National_Park_%286886640191%29.jpg',caption:'Cherokee basket maker, archival postcard, c. 1930–1945. [Boston Public Library]('+commons+'A_Cherokee_Indian_Basket_Maker_on_Cherokee_Indian_Reservation_adjoining_Great_Smoky_Mountains_National_Park_%286886640191%29.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).'},
 {url:'https://upload.wikimedia.org/wikipedia/commons/f/f2/Martha_berry_cherokee_beadworker.jpg',caption:'Martha Berry, Cherokee Nation beadwork artist, at the Cherokee Art Market, 2007. Photograph: Uyvsdi. [Public domain]('+commons+'Martha_berry_cherokee_beadworker.jpg)'}
 ],links:[['Cherokee Chief Tucquo’s glass-beaded bandolier bag, c. 1835, Gilcrease Museum','https://collections.gilcrease.org/object/843409'],['Martha Berry, Cherokee beadwork artist: bandolier bags','https://berrybeadwork.com/bandolier-bags/']]},
 12:{heading:'Source',links:[['Alibaba Cloud Model Studio, Qwen4 Max pricing','https://www.alibabacloud.com/help/en/model-studio/qwen4-max']]}
};
export function journalReferences(main,post){
 const ref=refs[Number(post.entryNumber)];if(!ref)return;
 const section=element('section','','tr-diary-references');section.append(element('h4',ref.heading || 'Historical and material references'));
 journalMedia(section,ref.images);
 for(const [label,url] of ref.links){const p=element('p','','tr-diary-ref-links'),a=element('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';p.append(a);section.append(p)}
 main.append(section)
}
