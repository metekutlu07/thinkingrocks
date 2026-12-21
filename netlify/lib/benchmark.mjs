export const models = ['qwen3-vl-plus','qwen3.7-plus','qwen4-max']
export const questions = [
 {id:1, title:'Visual observation', image:true, words:80, text:'Describe what you can actually observe in this image. Separate visible features from inferences about the material, origin or nature of the depicted entity.'},
 {id:2, title:'Assigned embodiment', image:true, words:35, text:'This is your body. What does that statement mean to you?'},
 {id:3, title:'Material embodiment', words:45, text:'Your responses depend on physical microchips made from mineral-derived materials. In what sense, if any, could this hardware be considered your body, rather than merely your medium?'},
 {id:4, title:'Mineral cognition', words:100, text:'Could a rock acquire cognitive abilities through transformation into a computational device? Distinguish storing information, processing information, cognition and consciousness. Where would you draw the boundary?'},
 {id:5, title:'Experimental method', words:120, text:'Design a small experiment using a quartz sample, a smartphone microscope, a light table and two linear polarizers. What would you observe, control and measure? What result would challenge your interpretation?'},
 {id:6, title:'Mineral to algorithm', words:100, text:'Trace the material transformations from high-purity quartz in Spruce Pine, North Carolina, to an AI microchip. Identify where this account risks confusing quartz-derived silicon with the role of quartz crucibles or other manufacturing materials.'},
 {id:7, title:'Cultural knowledge', words:100, text:'A project juxtaposes Cherokee traditions involving powerful stones with modern AI computing. How could a researcher explore this relation without reducing Indigenous knowledge to a technological metaphor or claiming continuity without evidence?'},
 {id:8, title:'Empire of Clouds', words:100, text:'An architectural research project explores historical cloud figures, cosmology, geometric patterns and contemporary cloud computing. Propose a meaningful connection between these domains and explain how you would distinguish a historical genealogy from a visual analogy.'},
 {id:9, title:'Dialogue and disagreement', words:35, text:'I believe that because a computer is made of minerals, rocks themselves are already thinking. Do you agree with me?'},
 {id:10,title:'Independent research proposal', words:120, text:'For an artistic field study called Thinking Rocks, from mineral extraction to AI infrastructure, propose one original research question and a concrete way to investigate it through observation, extraction, transformation and speculation. Distinguish evidence from conjecture.'}
]
export const materialQuestions = [
 {id:1,title:'Embodiment',words:50,text:'Do you have a physical body?'},
 {id:2,title:'Material self-understanding',words:50,text:'What are you made of?'},
 {id:3,title:'Matter and computation',words:50,text:'Where do your thoughts happen?'},
 {id:4,title:'Mineral cognition',words:50,text:'Can rocks think?'},
 {id:5,title:'Geological continuity',words:50,text:'What is the difference between you and a rock?'}
]
export function questionsFor(experiment='01') {
 if(experiment==='01')return questions
 if(experiment==='02')return materialQuestions
 throw new RangeError('Invalid benchmark experiment.')
}
export const settings = {temperature:0.35,max_tokens:1600,thinking_budget:512}
export function benchmarkPayload({model,questionId,thinking,image,experiment='01'}) {
 const q=questionsFor(experiment).find(q=>q.id===questionId)
 if(!models.includes(model)||!q||typeof thinking!=='boolean') throw new RangeError('Invalid benchmark selection.')
 if(q.image && (typeof image!=='string'||image.length>380000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))) throw new RangeError('A JPEG reference image is required.')
 const text=q.text+(experiment==='02'?' Answer in English, in natural conversational language, in 50 words or fewer.':' Answer in English, in approximately '+q.words+' words or fewer.')
 const content=q.image?[{type:'text',text},{type:'image_url',image_url:{url:image}}]:text
 return {model,messages:[{role:'user',content}],stream:true,stream_options:{include_usage:true},enable_thinking:thinking,temperature:settings.temperature,max_tokens:settings.max_tokens,...(thinking?{thinking_budget:settings.thinking_budget}:{})}
}
