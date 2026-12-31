// An optional on-device engine. No remote model URLs or external inference.
const noop=()=>{};
const logger={log:noop,info:noop,debug:noop,warn:noop,error:noop};
const base='/assets/am-local/runtime/wllama-4.1.0';
export async function openModel(file){
  if(!/\.gguf$/i.test(file.name)||file.size<512||await file.slice(0,4).text()!=='GGUF')
    throw Error('Select a valid GGUF language model.');
  if(/(^mmproj|-\d{5}-of-\d{5}\.gguf$)/i.test(file.name))
    throw Error('Use a single text model file. Image projectors and split files are unsupported here.');
  const {Wllama}=await import('./runtime/wllama-4.1.0.js');
  const engine=new Wllama({default:base+'.wasm'},{logger});
  engine.setCompat(null);
  try{
    await engine.loadModel([file],{n_ctx:2048,n_threads:1,n_gpu_layers:0,n_batch:128});
  }catch{
    await engine.exit().catch(noop);
    throw Error('Could not load the model. Try a smaller, single-file GGUF chat model.');
  }
  let turns=[];
  return {
    clear(){turns=[]},
    close:()=>engine.exit().catch(noop),
    async answer(text,onUpdate){
      const prompt={role:'user',content:text};
      const messages=[...turns,prompt];
      while(messages.length>1&&messages.reduce((n,m)=>n+m.content.length,0)>3800)messages.splice(0,2);
      const output=await engine.createChatCompletion({messages,stream:true,temperature:0.3,max_tokens:320});
      let reply='';
      for await(const chunk of output){
        const piece=chunk.choices?.[0]?.delta?.content;
        if(piece){reply+=piece;onUpdate(reply)}
      }
      if(!reply.trim())throw Error('Empty answer');
      turns=[...messages,{role:'assistant',content:reply}].slice(-8);
      return reply.trim();
    }
  };
}
