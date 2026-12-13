export const references = [
  {
    id: 'ref-olivine', title: 'Olivine', method: 'Cross-polarized light',
    description: 'Olivine under crossed polars. A reference for comparing interference colours and grain boundaries.',
    image: 'olivine.jpg', imageHost: 'c/ca/Olivine_in_polarizing_light.jpg',
    author: 'Islam90', license: '4.0'
  },
  {
    id: 'ref-plagioclase', title: 'Plagioclase', method: 'Cross-polarized light',
    description: 'Polysynthetic twinning in plagioclase from a nepheline syenite gneiss, Rio de Janeiro, Brazil.',
    image: 'plagioclase.jpg', imageHost: '9/92/Plagioclase_twinning.jpg',
    author: 'Eurico Zimbres', license: '2.5'
  },
  {
    id: 'ref-quartz', title: 'Quartz', method: 'Specimen photograph', preserveFrame: true,
    description: 'A cluster of transparent quartz crystals from Crystal Hill, Inyo County, California.',
    image: 'quartz.jpg', imageHost: '0/0d/Quartz-173444.jpg',
    author: 'Rob Lavinsky, iRocks.com', license: '3.0'
  }
].map(reference => ({
  ...reference,
  source: 'https://commons.wikimedia.org/wiki/File:' + reference.imageHost.split('/').at(-1),
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/' + reference.license + '/'
}))
