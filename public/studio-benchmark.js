// Temporary local benchmark. All timestamps are browser elapsed time, not provider metrics.
export function createBenchmark(composer,{enabled=false}={}) {
  const panel=document.createElement('aside')
  panel.className='tr-studio-benchmark'
  panel.id='studio-latency-benchmark'
  panel.hidden=!enabled
  panel.setAttribute('aria-label','Reply latency benchmark')
  composer.before(panel)
  const header=document.createElement('div')
  header.className='tr-benchmark-heading'
  header.textContent='Latency · Waiting for a measurement'
  panel.append(header)
  const dictation=document.createElement('div')
  dictation.className='tr-benchmark-heading'
  dictation.hidden=true
  panel.append(dictation)
  const grid=document.createElement('div')
  grid.className='tr-benchmark-grid'
  panel.append(grid)
  const fields=[['first text','First text'],['complete text','Text complete'],['tts start','Voice request'],['first audio','Any audio'],['ordered audio','First playable'],['audio ready','All audio ready'],['voice started','Speaking'],['voice ended','Finished']]
  const values=new Map()
  for(const [key,label] of fields){
    const cell=document.createElement('span'),name=document.createElement('span'),value=document.createElement('b')
    name.textContent=label;value.textContent='–';cell.append(name,value);grid.append(cell);values.set(key,value)
  }
  let current=null
  function render(job){
    if(current!==job)return
    panel.hidden=!enabled
    header.textContent='Latency · '+job.mode+' · '+job.requests+' TTS '+(job.requests===1?'request':'requests')+(job.chars?' · '+job.chars+' chars':'')+(job.status?' · '+job.status:'')
    for(const [key,value] of values)value.textContent=job.times[key]===undefined?'–':(job.times[key]/1000).toFixed(2)+'s'
  }
  return {
    setEnabled(value){enabled=Boolean(value);panel.hidden=!enabled},
    recordDictation({mode,first,final}){
      const seconds=value=>value==null?'–':(value/1000).toFixed(2)+'s'
      dictation.textContent='STT · '+mode+' · First text '+seconds(first)+' · After stop '+seconds(final)
      dictation.hidden=false
      panel.hidden=!enabled
    },
    begin(mode){
      const start=performance.now()
      const job={mode,requests:0,chars:0,status:'',times:{},
        mark(stage){if(this.times[stage]!==undefined)return;this.times[stage]=Math.round(performance.now()-start);render(this)},
        request(){this.requests++;if(this.times['tts start']===undefined)this.mark('tts start');else render(this)},
        setChars(n){this.chars=n;render(this)},
        setStatus(s){this.status=s;render(this)}
      }
      current=job;render(job);return job
    },
    clear(){current=null;dictation.hidden=true;panel.hidden=!enabled;header.textContent='Latency · Waiting for a measurement';for(const value of values.values())value.textContent='–'}
  }
}
