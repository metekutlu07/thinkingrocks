// Speech-only spellings for Turkish proper names. Never modify displayed or stored text.
// The synthesizer interprets these approximations according to the selected language.
export function correctSpeechPronunciation(text,locale='en-US'){
  const french=locale.startsWith('fr')
  const names=french?{Mete:'Mété',Kutlu:'Koutlou'}:{Mete:'Meh-teh',Kutlu:'Koot-loo'}
  return text.replace(/(?<![\p{L}\p{N}_])(Mete|Kutlu)(['’]s)?(?![\p{L}\p{N}_])/gu,(_,name,possessive)=>{
    if(!possessive)return names[name]
    return names[name]+'z'
  })
}
