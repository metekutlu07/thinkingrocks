export const entry013Id = '20c6f4a8-1493-4f4e-9af0-202612220013';
export const entry013Title = 'Cherokee Lands';
export const entry013OriginalBody = `In Henry Timberlake’s drawing of the Cherokee Country, a river bends through a sequence of towns. In John Bethune’s survey of northern Georgia, a grid runs over rivers and ridges, numbering districts and locating gold. The two maps make different features of the southern Appalachians visible. Read beside a Cherokee appeal against Georgia’s assertion of jurisdiction, they raise a question that runs through this collection. Who had the authority to describe the land, divide it, and decide who could remain on it?

**The Cherokee appeal**

In September 1830, Chostosa and other signatories from the Aquohee District appealed to the people of the United States. They argued that Georgia’s extension of its laws into Cherokee territory violated treaties under which the United States had promised protection. They addressed an American public after petitions to Congress had failed. In the appeal, their claim to the land rests on treaty commitments as well as an inheritance linking homes, families and the graves of their ancestors to future generations.

[gallery:cherokee-appeal]

**Towns, rivers and boundaries**

Timberlake’s 1762 drawing records the Overhill towns along the Little Tennessee River, including Chota. It also names leaders and counts fighting men, details that reflect the interests of a British officer. The South Carolina cession map records a different use of cartography. Its red line marks the new boundary following the 1777 agreement at DeWitt’s Corner. John Cary’s regional map, dated 1806 in its cartouche, places Cherokee, Muscogee and Chickasaw names alongside the outlines of states. A later map centred on New Echota brings the scale back to towns, roads, missions and the Cherokee capital.

[gallery:cherokee-homelands]

**Surveying for gold**

The Georgia maps bring two kinds of boundary into view. Regional maps identify Cherokee country and show its relation to neighbouring states and Indigenous nations. In Bethune’s 1831 survey, ordered by the Georgia legislature during the gold rush, numbered districts divide the territory into units that the state could administer. The title itself makes a claim. It gives the surveyed area as 4,366,554 acres, advertises its gold mines and fertile land, and describes the land as belonging to Georgia. The appeal published a year earlier makes explicit how fiercely that claim was contested.

[gallery:cherokee-survey]

**Removal and the maps that followed**

A small group of Cherokee signatories without the Cherokee Nation’s authorization signed the Treaty of New Echota in 1835. The U.S. Senate ratified it by a one-vote margin despite opposition from about 15,000 Cherokee people. The federal government used the treaty to force Cherokee people west, principally in 1838 and 1839. The Smithsonian map traces that displacement. McAlpine’s 1900 map shows the Cherokee Nation in Indian Territory through a federal survey grid and classes of land.

[gallery:cherokee-removal]

Royce’s map catalogues individual cessions as a numbered sequence. Mooney’s draws three territorial limits on one sheet. Sturtevant’s twentieth-century map groups Indigenous peoples in relation to cultural areas and language families. Each makes a different history readable at a glance. The appeal brings the reader back to what the lines leave unspoken. The people who lived on this land were making their own claims about sovereignty, inheritance and the right to stay.

[gallery:cherokee-retrospective]`;

const mapOpening = `[gallery:cherokee-opening]

The routes to New Echota follow rivers and link towns on both sides of what are now state borders. Henry Timberlake’s drawing follows one river through a sequence of Overhill towns. John Bethune’s survey of northern Georgia runs a numbered grid over rivers and ridges and locates gold. Read beside the Cherokee appeal against Georgia’s assertion of jurisdiction, the maps raise a question. Who had the authority to describe the land, divide it, and decide who could remain on it?

**From New Echota to North America**

At the scale of North America, the same country occupies a small patch of colour. Gallatin assembled a historical geography from estimates referring to different centuries. Powell and Sturtevant mapped language families, and the National Geographic map compares approximate language regions at different moments of first European contact. From the full Sturtevant sheet to its southeastern detail, Cherokee comes into view alongside other peoples of the region. The colours describe linguistic relationships. The local maps that follow make towns, waterways and disputed boundaries visible again.

[gallery:cherokee-continental]`;

export const entry013Body = entry013OriginalBody
  .replace(/^.+?(?=\n\n)/s, mapOpening)
  .replace(' A later map centred on New Echota brings the scale back to towns, roads, missions and the Cherokee capital.', '')
  .replace(' Sturtevant’s twentieth-century map groups Indigenous peoples in relation to cultural areas and language families.', '');
