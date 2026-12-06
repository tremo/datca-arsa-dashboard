import {$,esc,num,money,link,connect,loadOlive} from './client.js';
// Read only: the olive channel's last round as Verda's publisher wrote it (meta/olive). Nothing here writes; decisions stay in Telegram for now.
let data=null,town='all',sort='score';
const DONUM=1000;
const SORTS=[['score','Puan'],['price','Fiyat'],['area','Alan'],['per','₺/m²']];
const key={score:r=>-r.score,price:r=>r.price_tl??Infinity,area:r=>-(r.area_m2??0),per:r=>r.per_m2??Infinity};
const sitText=r=>r.sit==null?'sit ?':r.sit.length?'sit: '+r.sit.join(', '):'sit yok';
const pts=p=>p.points==null?'<small>bilinmiyor</small>':`<b>${num(p.points)}</b><small>/${num(p.max)}</small>`;
function parts(r){const rows=(r.parts||[]).map(p=>`<tr><td>${esc(p.label)}</td><td>${p.value==null?'—':esc(typeof p.value==='number'?num(p.value):p.value)}${p.why?`<small class="ol-why">${esc(p.why)}</small>`:''}</td><td class="ol-pts">${pts(p)}</td></tr>`).join('');
 const pen=(r.penalties||[]).map(p=>`<tr class="ol-pen"><td colspan="2">${esc(p.text)}</td><td class="ol-pts"><b>${num(p.points)}</b></td></tr>`).join('');
 return `<table class="ol-parts"><tbody>${rows}${pen}</tbody></table>`}
function card(r){const flags=(r.flags||[]).map(f=>`<small class="ol-flag ${esc(f.tone)}">${f.tone==='good'?'⭐':f.tone==='bad'?'🔴':'⚠'} ${esc(f.text)}</small>`).join('');
 const ground=r.elevation_m!=null?`${num(Math.round(r.elevation_m))} m · %${num(Math.round(r.slope_pct??0))} eğim${r.faces?' · '+esc(r.faces):''}`:'rakım ?';
 return `<details class="st-card ask-card"><summary><span class="ask-score">${num(Math.round(r.score))}</span><span class="ask-main"><b>${esc(r.place||'—')}, ${esc(r.town)}${r.parcel?' · '+esc(r.parcel):''}</b>
 <span class="ask-line">#${esc(r.id)} · ${r.tkgm?link(r.tkgm,'TKGM','ask-link'):'<small>TKGM: parsel yok</small>'} ${link(r.sahibinden,'Sahibinden','ask-link')}</span>
 <small>${esc([r.area_m2?num(r.area_m2/DONUM)+' dönüm':'alan ?',money(r.price_tl),r.per_m2?num(r.per_m2)+' ₺/m²':null,r.trees?num(r.trees)+' ağaç':'ağaç ?',ground,sitText(r)].filter(Boolean).join(' · '))}</small>
 ${r.gi?`<small>🏅 ${esc(r.gi)}</small>`:''}${r.area_warning&&!(r.flags||[]).some(f=>f.text===r.area_warning)?`<small class="ask-warn">⚠ ${esc(r.area_warning)}</small>`:''}${flags}</span></summary>
 <div class="ask-detail">${parts(r)}${(r.unknown||[]).length?`<p class="dt-note">Bilinmeyen: ${esc(r.unknown.join(' · '))}</p>`:''}
 ${r.trees_how?`<p class="dt-note">Ağaç: ${esc(r.trees_how)}</p>`:''}${r.heat40_days!=null?`<p class="dt-note">Bilgi: 2040'larda yılda ${num(Math.round(r.heat40_days))} gün ≥40 °C</p>`:''}
 ${r.kind?`<p class="dt-note">Tapudaki nitelik: ${esc(r.kind)}</p>`:''}</div></details>`}
function draw(){const rows=data.rows||[],towns=[...new Set(rows.map(r=>r.town))].sort((a,b)=>a.localeCompare(b,'tr'));
 const f=[['all','Hepsi',rows.length],...towns.map(t=>[t,t,rows.filter(r=>r.town===t).length])];
 $('oliveFilters').innerHTML=f.map(([k,l,n])=>`<button type="button" data-t="${esc(k)}" aria-pressed="${k===town}">${esc(l)} <b>${num(n)}</b></button>`).join('')
  +'<span class="ol-sort">Sırala:'+SORTS.map(([k,l])=>`<button type="button" data-s="${k}" aria-pressed="${k===sort}">${l}</button>`).join('')+'</span>';
 const view=rows.filter(r=>town==='all'||r.town===town).slice().sort((a,b)=>key[sort](a)-key[sort](b));
 $('oliveBody').innerHTML=view.length?view.map(card).join(''):'<p class="notice">Bu süzgece uyan ilan yok.</p>'}
$('oliveFilters').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t)town=b.dataset.t;if(b.dataset.s)sort=b.dataset.s;draw()};
connect(async()=>{$('source').hidden=true;data=await loadOlive();if(!data){$('oliveBody').innerHTML='<p class="notice">Zeytinlik listesi henüz yayınlanmadı. Verda’nın yayıncısı birkaç dakikada bir yazar; sonra yenile.</p>';return}
 const at=data.lastScanAt?new Date(data.lastScanAt*1000).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}):null;
 $('oliveMeta').textContent=`${data.label||''} · ${num(data.count)} ilan${at?' · son tur '+at:''}`;draw()},()=>{data=null;$('oliveBody').innerHTML=''});
