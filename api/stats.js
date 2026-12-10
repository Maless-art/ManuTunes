module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const keys=['visits','track1','track2','track3','track4','track5','track6','track7','track8','track9','track10'];
 const zero=Object.fromEntries(keys.map(k=>[k,0]));
 if(!['GET','POST'].includes(req.method))return res.status(405).end();
 if(req.method==='GET' && req.query?.diagnostic==='1'){
  try{
    const redis=async cmd=>{
      const r=await fetch(process.env.KV_REST_API_URL,{
        method:'POST',
        headers:{
          Authorization:`Bearer ${process.env.KV_REST_API_TOKEN}`,
          'Content-Type':'application/json'
        },
        body:JSON.stringify(cmd)
      });
      const j=await r.json();
      if(!r.ok || j.error)throw Error();
      return j.result;
    };

    const key='manutunes:test:'+crypto.randomUUID();
    await redis(['SET',key,'0','EX',60]);
    const increment=await redis(['INCR',key]);
    const value=await redis(['GET',key]);
    const deleted=await redis(['DEL',key]);

    return res.json({
      escritura:increment===1,
      lectura:Number(value)===1,
      limpieza:deleted===1
    });
  }catch{
    return res.status(503).json({redis:'ERROR'});
  }
}
 if(process.env.MANUTUNES_LIVE!=='true')return res.json(zero);
 const url=process.env.KV_REST_API_URL,token=process.env.KV_REST_API_TOKEN;
 if(!url||!token)return res.status(503).json({error:'Configurar Redis'});
 const prefix='manutunes:release2026:';
 try{
 const redis=async cmd=>{const r=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(cmd)});const j=await r.json();if(!r.ok||j.error)throw Error();return j.result};
 if(req.method==='POST'){const key=req.body?.key;if(!keys.includes(key))return res.status(400).end();await redis(['INCR',prefix+key]);}
 const vals=await redis(['MGET',...keys.map(k=>prefix+k)]);return res.json(Object.fromEntries(keys.map((k,i)=>[k,Number(vals[i]||0)])));
 }catch{return res.status(503).json({error:'Contador no disponible'});}
};
