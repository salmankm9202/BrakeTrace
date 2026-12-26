
function parseDrive(csv){
  const lines=csv.trim().split(/\r?\n/)
  if(lines.shift()!=='time_s,speed_kmh') throw Error('Expected header time_s,speed_kmh')
  if(lines.length<2 || lines.length>50000) throw Error('Provide 2 to 50,000 samples.')
  let previous=-1
  return lines.map((line,i)=>{
    const fields=line.split(',').map(s=>s.trim())
    const [t,v]=fields.map(Number)
    if(fields.length!==2 || fields.some(s=>!/^\d+(\.\d+)?$/.test(s)) ||
       t>1e8 || v>600 || t-previous<0.000099)
      throw Error('Check row '+(i+2)+'. Use increasing seconds (≥0.1 ms apart) and 0–600 km/h.')
    previous=t
    return {t,v}
  })
}
function analyze(rows,limit){
  let distance=0,active=null,peak=0
  const events=[]
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],dt=b.t-a.t
    distance+=(a.v+b.v)*dt/7200
    const braking=(a.v-b.v)/(3.6*dt)
    peak=Math.max(peak,braking)
    if(braking+1e-9<limit){active=null;continue}
    if(!active){
      active={start:i-1,peak:0}
      events.push(active)
    }
    active.end=i
    active.peak=Math.max(active.peak,braking)
  }
  return {distance,events,peak}
}
