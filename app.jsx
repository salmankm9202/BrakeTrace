import React,{useMemo,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import sample from './sample.csv'
import {csv,downloadExample} from './data.js'

const thresholds=[2,3,4,5]
function analyzeDrive(text,name){
  const rows=parseDrive(text)
  return {rows,name,results:thresholds.map(t=>analyze(rows,t))}
}
const example=analyzeDrive(sample,'Urban loop · synthetic drive')

function SpeedGraph({rows,events,index,onJump}){
  const graph=useRef(null)
  const start=rows[0].t,span=rows.at(-1).t-start
  const max=useMemo(()=>Math.max(20,Math.ceil(Math.max(...rows.map(r=>r.v))/20)*20),[rows])
  const x=i=>40+900*(rows[i].t-start)/span
  const y=v=>220-200*v/max
  const points=useMemo(()=>rows.map((r,i)=>x(i)+','+y(r.v)).join(' '),[rows])
  function inspect(e){
    const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(graph.current.getScreenCTM().inverse())
    let lo=0,hi=rows.length-1
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(x(mid)<point.x)lo=mid+1
      else hi=mid
    }
    onJump(lo>0&&point.x-x(lo-1)<x(lo)-point.x?lo-1:lo)
  }
  return <>
    <svg ref={graph} viewBox="0 0 980 254" aria-label="Speed in km/h against elapsed seconds" onClick={inspect}>
      {[0,1,2,3,4].map(i=><g key={i}><path d={'M40 '+y(i*max/4)+'H940'} stroke="#dae5e4"/>
        <text x="3" y={y(i*max/4)+4} fontSize="14">{i*max/4}</text>
        <text x={30+225*i} y="244" fontSize="14">{+(span*i/4).toFixed(2)}s</text></g>)}
      {events.map(e=><rect key={e.start} x={x(e.start)} width={Math.max(1,x(e.end)-x(e.start))} y="20" height="200" fill="#f9dcc0"/>)}
      <polyline points={points} fill="none" stroke="#0a7d69" strokeWidth="3"/>
      <path d={'M'+x(index)+' 20V220'} stroke="#0e2829"/>
      <circle cx={x(index)} cy={y(rows[index].v)} r="5" fill="#122b37"/>
    </svg>
    <input aria-label="Inspect sample" type="range" min="0" max={rows.length-1} value={index} onChange={e=>onJump(+e.target.value)}/>
    <output>{rows[index].t} s · {rows[index].v} km/h</output>
  </>
}
function App(){
  const [drive,setDrive]=useState(example),[reference,setReference]=useState(null)
  const [limit,setLimit]=useState(3),[index,setIndex]=useState(0),[error,setError]=useState('')
  const [duration,setDuration]=useState(0)
  const {rows,results}=drive
  const data=results[limit-2]
  const selectEvents=(trace,k)=>trace.results[k].events.filter(e=>
    trace.rows[e.end].t-trace.rows[e.start].t+1e-9>=duration)
  const events=selectEvents(drive,limit-2)
  async function upload(event,compare){
    const f=event.target.files[0]
    if(!f)return
    event.target.value=''
    try{
      if(f.size>2000000)throw Error('CSV exceeds 2 MB.')
      const trace=analyzeDrive(await f.text(),f.name)
      if(compare)setReference(trace)
      else{setDrive(trace);setIndex(0)}
      setError('')
    }catch(e){setError(e.message)}
  }
  function exportRows(){
    csv(['start_s','end_s','initial_kmh','final_kmh','peak_mps2','threshold_mps2','min_duration_s'],
      events.map(e=>[rows[e.start].t,rows[e.end].t,rows[e.start].v,rows[e.end].v,+e.peak.toFixed(4),limit,duration]))
  }
  return <>
    <header><strong><i>◩</i> BrakeTrace</strong><span className="pill">Offline · React</span><nav>
      <button onClick={downloadExample}>Sample CSV ↓</button>
      <button onClick={()=>{setDrive(example);setIndex(0);setLimit(3);setDuration(0);setReference(null);setError('')}}>Reset demo</button>
    </nav></header>
    <h1>{drive.name}</h1>
    <div className="panel row">
      <label>Drive CSV<input type="file" accept=".csv" onChange={e=>upload(e,false)}/></label>
      <label>Reference CSV<input type="file" accept=".csv" onChange={e=>upload(e,true)}/></label>
      <label>Deceleration (m/s²)<select value={limit} onChange={e=>setLimit(+e.target.value)}>{thresholds.map(t=><option key={t}>{t}</option>)}</select></label>
      <label>Minimum event length · {duration}s<input type="range" value={duration} min="0" max="10" step=".1" onChange={e=>setDuration(+e.target.value)}/></label>
    </div>
    {error&&<p role="alert">{error}</p>}
    <div className="kpis">{[['Distance',data.distance.toFixed(2)+' km'],['Max speed',Math.max(...rows.map(r=>r.v))+' km/h'],['Peak deceleration',data.peak.toFixed(2)+' m/s²'],['Events',events.length]].map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
    <article><h2>Speed trace · km/h</h2><p>Shading indicates braking events. Click to inspect a sample.</p>
      <SpeedGraph rows={rows} events={events} index={index} onJump={setIndex}/>
    </article>
    <div className="split">
      <article><div className="row"><h2>Braking events</h2><button disabled={!events.length} onClick={exportRows}>Export CSV</button></div>
      <div className="scroll"><table><thead><tr><th>Start</th><th>Duration</th><th>Speed · km/h</th><th>Peak · m/s²</th></tr></thead>
      <tbody>{events.map(e=><tr key={e.start}><td><button onClick={()=>setIndex(e.start)}>{rows[e.start].t} s</button></td>
        <td>{+(rows[e.end].t-rows[e.start].t).toFixed(4)} s</td><td>{rows[e.start].v} → {rows[e.end].v}</td><td>{e.peak.toFixed(2)}</td></tr>)}</tbody></table></div>
      {!events.length&&<p>No qualifying events.</p>}</article>
      <article><h2>Threshold comparison</h2><p>{reference?'Reference: '+reference.name:'Add a reference CSV to compare event counts.'}</p>
      <table><thead><tr><th>m/s²</th><th>Drive</th><th>Reference</th></tr></thead><tbody>{thresholds.map((t,i)=>
        <tr key={t}><td><button className={limit===t?'active':''} onClick={()=>setLimit(t)}>{t}</button></td>
        <td>{selectEvents(drive,i).length}</td><td>{reference?selectEvents(reference,i).length:'—'}</td></tr>)}</tbody></table></article>
    </div>
    <footer>Local processing · CSV header time_s,speed_kmh · Counts depend on sampling and drive length.</footer>
  </>
}
createRoot(document.querySelector('app-root')).render(<App/>)
