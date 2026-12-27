(function(root){
  function localDate(d=new Date()){
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function shift(s,n){
    const d=new Date(s+'T12:00:00');
    d.setDate(d.getDate()+n);
    return localDate(d);
  }
  function valid(t){
    return !!(t && typeof t.title==='string' && t.title.trim() &&
      /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
      Number.isFinite(t.plan) && t.plan>0 &&
      Number.isFinite(t.weight) && t.weight>0 &&
      (t.done===null || typeof t.done==='boolean') &&
      (t.minutes===null || Number.isFinite(t.minutes) && t.minutes>=0) &&
      (t.ontime===null || typeof t.ontime==='boolean') &&
      (t.quality===null || Number.isInteger(t.quality) && t.quality>=1 && t.quality<=5) &&
      typeof t.evidence==='string' && typeof t.verified==='boolean');
  }
  function report(tasks){
    const timed=tasks.filter(t=>t.minutes!==null);
    const known=tasks.filter(t=>t.done!==null);
    const quality=tasks.filter(t=>t.quality!==null);
    const evidence=tasks.filter(t=>t.verified && t.evidence.trim());
    const sum=(arr,fn)=>arr.reduce((n,t)=>n+fn(t),0);
    const knownWeight=sum(known,t=>t.weight);
    return {
      consistency:timed.length ? `${timed.filter(t=>t.minutes>=t.plan*.5).length}/${timed.length} kayıt %50 eşiğinde` : 'Veri yok',
      completion:known.length && knownWeight ? `${Math.round(100*sum(known,t=>t.done?t.weight:0)/knownWeight)}%` : 'Veri yok',
      progress:evidence.length ? `${evidence.length} doğrulanmış kanıt kaydı` : 'Doğrulanmış kanıt yok',
      quality:quality.length ? `${(sum(quality,t=>t.quality)/quality.length).toFixed(1)}/5` : 'Veri yok',
      ontime:tasks.filter(t=>t.ontime!==null).length ? `${tasks.filter(t=>t.ontime===true).length}/${tasks.filter(t=>t.ontime!==null).length} zamanında` : 'Veri yok',
      unknown:tasks.length-known.length,
      total:tasks.length,
      timedCount:timed.length,
      qualityCount:quality.length,
      verifiedCount:evidence.length,
      recordedCount:tasks.filter(t=>t.evidence.trim() && !t.verified).length,
      estimatedCount:tasks.filter(t=>t.minutes===null || t.done===null || t.quality===null).length
    };
  }
  const api={localDate,shift,valid,report};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.Core=api;
})(globalThis);
