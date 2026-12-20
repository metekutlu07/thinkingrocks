// Lightweight conversation-language detection; ambiguous short messages inherit the current language.
const supported = new Set(['en-US','fr-FR','tr-TR','zh-CN'])
const words = {
  'en-US': ['hello','hi','hey','thanks','thank','yes','no','what','where','when','why','how','who','the','is','are','was','were','you','your','can','could','would','should','please','about','with','from','this','that','these','those','have','has','do','does','did','and','but','not','made','hear','speak','tell','rock','rocks','english'],
  'fr-FR': ['bonjour','salut','merci','oui','non','je','tu','vous','nous','ils','elles','suis','es','est','sommes','êtes','sont','peux','peut','pouvez','pourquoi','comment','quoi','quel','quelle','quels','quelles','où','avec','dans','des','les','une','du','aux','le','la','et','mais','pas','pour','bien','parle','parler','entends','entendre','français','française','roche','roches','minéraux','minéral','très','aussi','ça','cette','ces'],
  'tr-TR': ['merhaba','selam','teşekkür','evet','hayır','ben','sen','siz','biz','nasıl','neden','nedir','nerede','hangi','bir','bu','şu','ve','ile','için','değil','mı','mi','mu','mü','çok','türkçe','taş','kaya']
}
const strong = new Set(['hello','hi','thanks','english','bonjour','salut','merci','français','française','merhaba','selam','türkçe','teşekkür'])
export function detectLocale(input, fallback='en-US') {
  fallback=supported.has(fallback)?fallback:'en-US'
  const value=String(input||'').normalize('NFC').replace(/https?:\/\/\S+/g,'').toLowerCase()
  if(!value.trim())return fallback
  if(/[\p{Script=Han}]/u.test(value))return 'zh-CN'
  const tokens=value.match(/[\p{L}]+/gu)||[]
  const scores=Object.entries(words).map(([locale,list])=>{
    let score=tokens.reduce((sum,word)=>sum+(list.includes(word)?(strong.has(word)?4:2):0),0)
    if(locale==='fr-FR')score+= (value.match(/[éèêëàâîïôùûœç]/g)||[]).length*2 + (value.match(/\b(?:j|c|n|l|d|qu|m|t|s)['’]/g)||[]).length*2
    if(locale==='tr-TR')score+=(value.match(/[ışğ]/g)||[]).length*4+(value.match(/[öü]/g)||[]).length
    return {locale,score}
  }).sort((a,b)=>b.score-a.score)
  return scores[0].score>=2&&scores[0].score>scores[1].score?scores[0].locale:fallback
}
export function browserLocale(language='') {
  return ({en:'en-US',fr:'fr-FR',tr:'tr-TR',zh:'zh-CN'})[language.toLowerCase().split('-')[0]]||'en-US'
}
