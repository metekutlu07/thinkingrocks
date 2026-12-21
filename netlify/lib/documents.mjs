const MAX_BYTES=3_000_000, MAX_TEXT=75_000, MAX_PAGES=80
export const documentLimit=MAX_BYTES
export async function readDocument(bytes,name){
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>MAX_BYTES)throw new Error('Choose a PDF or DOCX up to 3 MB.')
  const type=name.toLowerCase().endsWith('.pdf')?'pdf':name.toLowerCase().endsWith('.docx')?'docx':''
  if(!type)throw new Error('Choose a PDF or .docx Word document.')
  let text='',truncated=false
  if(type==='pdf'){
    if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw new Error('This file is not a valid PDF.')
    const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs')
    const task=getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:true,disableFontFace:true,verbosity:0})
    try{
      const pdf=await task.promise
      for(let i=1;i<=Math.min(pdf.numPages,MAX_PAGES);i++){
        const page=await pdf.getPage(i)
        const content=await page.getTextContent()
        const pageText=content.items.map(item=>typeof item.str==='string'?item.str+(item.hasEOL?'\n':' '):'').join('').trim()
        page.cleanup()
        if(pageText)text+='\n\n[Page '+i+']\n'+pageText
        if(text.length>MAX_TEXT){truncated=true;break}
      }
      truncated ||= pdf.numPages>MAX_PAGES
    }finally{await task.destroy()}
  }else{
    if(bytes[0]!==80||bytes[1]!==75)throw new Error('This is not a valid DOCX file.')
    const JSZip=(await import('jszip')).default
    const zip=await JSZip.loadAsync(bytes)
    const xml=zip.file('word/document.xml')
    if(!xml||!Number.isFinite(xml._data?.uncompressedSize)||xml._data.uncompressedSize>5_000_000)throw new Error('This Word document is unsupported or too large to extract.')
    const source=await xml.async('string')
    if(source.length>5_000_000||/<!DOCTYPE/i.test(source))throw new Error('This Word document is unsupported.')
    const sax=(await import('sax')).default
    const parser=sax.parser(true,{xmlns:true})
    let reading=false
    const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
    parser.onopentag=node=>{if(node.uri===w&&node.local==='t')reading=true;if(node.uri===w&&['tab','br'].includes(node.local))text+=' '}
    parser.ontext=value=>{if(reading&&text.length<=MAX_TEXT)text+=value}
    parser.onclosetag=tag=>{const local=tag.split(':').at(-1);if(local==='t')reading=false;if(local==='p'&&text.length<=MAX_TEXT)text+='\n'}
    parser.write(source).close()
    truncated=text.length>MAX_TEXT
  }
  text=text.trim()
  if(!text)throw new Error('No readable text was found. Scanned PDFs need OCR before uploading.')
  return {name:name.slice(0,180),text:text.slice(0,MAX_TEXT),truncated}
}
export function cleanDocuments(value=[]){
  if(!Array.isArray(value)||value.length>1)throw new RangeError('Unsupported documents.')
  return value.map(d=>{
    if(typeof d?.name!=='string'||!d.name.trim()||d.name.length>180||typeof d.text!=='string'||!d.text.trim()||d.text.length>MAX_TEXT||typeof d.truncated!=='boolean')throw new RangeError('Unsupported document.')
    return {name:d.name,text:d.text,truncated:d.truncated}
  })
}
