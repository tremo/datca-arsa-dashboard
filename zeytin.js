import {$,esc,num,money,readableTitle,decisionMark,connect,loadOlive,saveDecisionOnly,getAsset} from './client.js';
// The olive channel's last round (meta/olive) in the same card as a Datça listing: score, photo, links, the same ★ / ☆ / Ele buttons.
// A decision is written to the listing's feedback document exactly as on a Datça listing; Verda sends it to the olive store (never to Datça's
// facts), and "Ele" keeps the listing out of the Telegram report. The page shows the dashboard's own word at once, Verda's when there is none.
let data=null,feedback=new Map(),town='all',sort='score',mine='';
const DONUM=1000;
const SORTS=[['score','Puan'],['price','Fiyat'],['area','Alan'],['per','₺/m²'],['new','Yeni']];
const key={score:r=>-r.score,price:r=>r.price_tl??Infinity,area:r=>-(r.area_m2??0),per:r=>r.per_m2??Infinity,new:r=>-(r.first_seen??0)};
const MINE=[['shortlist','★','Kısa listem'],['maybe','☆','Belki'],['excluded','✕','Elediklerin']];
const decisionOf=r=>{const f=feedback.get(String(r.id));return f&&'decision' in f?f.decision||'':r.decision||''};
const band=s=>s>=70?'hi':s>=50?'mid':'lo';
const mShort=v=>v==null?'—':v>=1e6?`${num(Math.round(v/1e5)/10)} M ₺`:money(v);
const pts=p=>p.points==null?'<small>bilinmiyor</small>':`<b>${num(p.points)}</b><small>/${num(p.max)}</small>`;
const smallLink=(url,label)=>url?`<a class="button ask-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:'';
function parts(r){const rows=(r.parts||[]).map(p=>`<tr><td>${esc(p.label)}</td><td>${p.value==null?'—':esc(typeof p.value==='number'?num(p.value):p.value)}${p.why?`<small class="ol-why">${esc(p.why)}</small>`:''}</td><td class="ol-pts">${pts(p)}</td></tr>`).join('');
 const pen=(r.penalties||[]).map(p=>`<tr class="ol-pen"><td colspan="2">${esc(p.text)}</td><td class="ol-pts"><b>${num(p.points)}</b></td></tr>`).join('');
 return `<table class="ol-parts"><tbody>${rows}${pen}</tbody></table>`}
// Sit, parcel and GI as the same chips a Datça card shows for its critical checks.
function chips(r){const out=[];
 out.push(r.sit==null?['unknown','?','Sit bakılmadı']:r.sit.length?['no','!','Sit: '+r.sit.join(', ')]:['yes','✓','Sit yok']);
 out.push(r.parcel?['yes','✓','Parsel '+r.parcel]:['unknown','?','Parsel bulunamadı']);
 if(r.gi)out.push(['yes','🏅',r.gi]);
 return out.map(([s,i,t])=>`<span class="chip state-${s}"><i aria-hidden="true">${esc(i)}</i>${esc(t)}</span>`).join('')}
function thumb(r){const p=r.photos||[];return p.length?`<button type="button" class="rc-thumb" data-gallery="${esc(r.id)}" data-count="${p.length}" aria-label="${p.length} fotoğrafı aç"><img src="${esc(p[0].thumb)}" alt="" loading="lazy" onerror="this.parentNode.textContent='Fotoğraf açılmadı'"></button>`:''}
// The crowns counted from the air (Esri picture, dots on each crown) beside the seller's and the deed's count; the picture opens on demand.
const month=d=>d?new Date(d+'T00:00').toLocaleDateString('tr-TR',{month:'long',year:'numeric'}):'';
function sat(r){const s=r.sat;if(!s)return '';
 return `<div class="rc-foot ol-sat"><p><b>Uydudan ${num(s.large)} iri</b> + ${num(s.all-s.large)} küçük taç${s.date?` · görüntü ${esc(month(s.date))}`:''} · ${esc(s.compare||'')}${s.asset?` <button type="button" class="button ask-link" data-sat="${esc(s.asset)}" data-title="${esc(readableTitle(r.title))}">Noktalı resim</button>`:''}</p>${s.review?`<p class="dt-note">Göz kontrolü: ${esc(s.review)}</p>`:''}</div>`}
function card(r){const d=decisionOf(r),cell=(cls,label,value,tip='')=>`<div class="${cls}"${tip?` title="${esc(tip)}"`:''}><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
 const star=d==='shortlist'?'<i class="rc-star" role="img" aria-label="Kısa listende">★</i>':d==='maybe'?'<i class="rc-star is-maybe" role="img" aria-label="Belki dedin">☆</i>':'';
 const ground=r.elevation_m!=null?`${num(Math.round(r.elevation_m))} m`:'—';
 const nums=`<dl class="rc-nums">${cell('c-price','Fiyat',mShort(r.price_tl),money(r.price_tl))}${cell('c-area','Alan',r.area_m2?num(r.area_m2/DONUM)+' dön.':'—',r.area_m2?num(r.area_m2)+' m²':'')}${cell('c-unit','m²',r.per_m2?money(r.per_m2):'—','m² fiyatı')}${cell('c-trees','Ağaç',(r.trees?num(r.trees):'—')+(r.sat?` · uydu ${num(r.sat.large)}`:''),[r.trees_how,r.sat&&`uydudan ${num(r.sat.large)} iri taç`].filter(Boolean).join(' · '))}${cell('c-elev','Rakım',ground,r.elevation_m!=null?`%${num(Math.round(r.slope_pct??0))} eğim${r.faces?' · '+r.faces:''}`:'')}</dl>`;
 const sub=`<p class="rc-sub"><span class="rc-place"><strong>${esc(r.place||'—')}</strong> · ${esc(r.town)}</span>${r.kind?`<strong class="rc-type">${esc(r.kind)}</strong>`:''}<span>#${esc(r.id)}</span></p>`;
 const flags=(r.flags||[]).filter(f=>!(r.gi&&f.text.includes(r.gi))).map(f=>`<span class="ol-flag ${esc(f.tone)}">${f.tone==='good'?'⭐':f.tone==='bad'?'🔴':'⚠'} ${esc(f.text)}</span>`);
 if(r.area_warning&&!(r.flags||[]).some(f=>f.text===r.area_warning))flags.push(`<span class="ol-flag warn">⚠ ${esc(r.area_warning)}</span>`);
 const buttons=MINE.map(([k,i,l])=>`<button type="button" class="qd qd-${k}" data-decide="${k}" aria-pressed="${d===k}">${i} ${k==='excluded'?'Ele':k==='shortlist'?'Kısa liste':'Belki'}</button>`).join('');
 return `<article class="listing rc${d==='shortlist'?' is-shortlist':d==='maybe'?' is-maybe':''}${d==='excluded'?' is-dismissed':''}" data-id="${esc(r.id)}">
 <div class="rc-top"><span class="rc-score band-${band(r.score)}" title="Zeytinlik puanı; bilinen kalemlerin en çok ${num(r.known_max)} puanı"><b>${num(Math.round(r.score))}</b><small>puan</small>${star}</span>
 <div class="rc-id"><h3 title="${esc(readableTitle(r.title))}">${decisionMark(d)}<span>${esc(readableTitle(r.title))}</span></h3>${sub}</div>${nums}</div>
 <div class="rc-crit">${chips(r)}<span class="rc-links">${thumb(r)}${smallLink(r.sahibinden,'Sahibinden')}${r.tkgm?smallLink(r.tkgm,'TKGM'):''}</span></div>
 ${flags.length?`<p class="rc-foot ol-flags">${flags.join(' · ')}</p>`:''}${sat(r)}
 <div class="rc-foot ol-actions" role="group" aria-label="Kararın">${buttons}<span class="ol-saved" role="status"></span></div>
 <details class="rc-foot ol-more"><summary>Puan dökümü${(r.unknown||[]).length?` · ${num(r.unknown.length)} bilinmeyen`:''}</summary>${parts(r)}${(r.unknown||[]).length?`<p class="dt-note">Bilinmeyen: ${esc(r.unknown.join(' · '))}</p>`:''}
 ${r.trees_how?`<p class="dt-note">Ağaç: ${esc(r.trees_how)}</p>`:''}${r.sat?.note?`<p class="dt-note">Uydu sayımı: ${esc(r.sat.note)} Sayım tahmindir: zeytin, yabani zeytin, meşe ve maki yukarıdan benzer görünür; genç fidanlar görünmez.</p>`:''}${r.heat40_days!=null?`<p class="dt-note">Bilgi: 2040'larda yılda ${num(Math.round(r.heat40_days))} gün ≥40 °C</p>`:''}</details></article>`}
function draw(){const rows=data.rows||[],count=k=>rows.filter(r=>decisionOf(r)===k).length;
 const visible=rows.filter(r=>mine?decisionOf(r)===mine:decisionOf(r)!=='excluded');
 const towns=[...new Set(rows.map(r=>r.town))].sort((a,b)=>a.localeCompare(b,'tr'));
 const f=[['all','Hepsi',visible.length],...towns.map(t=>[t,t,visible.filter(r=>r.town===t).length])];
 $('oliveFilters').innerHTML=f.map(([k,l,n])=>`<button type="button" data-t="${esc(k)}" aria-pressed="${k===town}">${esc(l)} <b>${num(n)}</b></button>`).join('')
  +'<span class="ol-sort">Sırala:'+SORTS.map(([k,l])=>`<button type="button" data-s="${k}" aria-pressed="${k===sort}">${l}</button>`).join('')+'</span>'
  +`<div class="ol-mine">${MINE.map(([k,i,l])=>count(k)||mine===k?`<button type="button" class="qd qd-${k}" data-m="${k}" aria-pressed="${mine===k}"><i aria-hidden="true">${i}</i>${l} <b>${num(count(k))}</b></button>`:'').join('')}</div>`;
 const view=visible.filter(r=>town==='all'||r.town===town).slice().sort((a,b)=>key[sort](a)-key[sort](b));
 $('oliveBody').innerHTML=view.length?view.map(card).join(''):`<p class="notice">${mine?'Bu kararla işaretlediğin ilan yok.':'Bu süzgece uyan ilan yok.'}</p>`}
$('oliveFilters').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t)town=b.dataset.t;if(b.dataset.s)sort=b.dataset.s;if(b.dataset.m)mine=mine===b.dataset.m?'':b.dataset.m;draw()};
// The same buttons as a Datça listing: pressing the chosen one again takes the decision back.
async function decide(article,choice){const id=article.dataset.id,r=data.rows.find(x=>String(x.id)===id),now=decisionOf(r),next=now===choice?'':choice,status=article.querySelector('.ol-saved');
 article.querySelectorAll('[data-decide]').forEach(b=>b.disabled=true);status.textContent='Kaydediliyor…';
 try{await saveDecisionOnly(id,next);feedback.set(id,{...(feedback.get(id)||{}),decision:next});draw()}
 catch(e){article.querySelectorAll('[data-decide]').forEach(b=>b.disabled=false);status.textContent='Kaydedilemedi: '+(e.code||e.message)}}
// Photos: the listing's own, one at a time; arrows, keys and swipes move between them.
let gallery={list:[],i:0,title:''};
function showPhoto(){const p=gallery.list[gallery.i],img=$('photoViewerImg');img.src=p.full;img.alt=`${gallery.title} · ${gallery.i+1}/${gallery.list.length}`;$('photoViewerCaption').textContent=img.alt}
async function openSat(b){const label=b.textContent;b.disabled=true;b.textContent='Yükleniyor…';
 try{const src=await getAsset(b.dataset.sat);gallery={list:[{full:src}],i:0,title:`${b.dataset.title} · uydudan sayılan taçlar (sarı: iri, mavi: küçük)`};$('photoViewer').dataset.gallery='';$('photoViewer').showModal();showPhoto();b.textContent=label}
 catch(e){b.textContent='Resim açılamadı'}finally{b.disabled=false}}
const step=d=>{if(gallery.list.length<2)return;gallery.i=(gallery.i+d+gallery.list.length)%gallery.list.length;showPhoto()};
$('oliveBody').onclick=e=>{const sb=e.target.closest('[data-sat]');if(sb){openSat(sb);return}
 const g=e.target.closest('[data-gallery]');if(g){const r=data.rows.find(x=>String(x.id)===g.dataset.gallery);gallery={list:r.photos,i:0,title:readableTitle(r.title)};$('photoViewer').dataset.gallery='1';$('photoViewer').showModal();showPhoto();return}
 const b=e.target.closest('[data-decide]');if(b)decide(b.closest('article'),b.dataset.decide)};
$('photoPrev').onclick=()=>step(-1);$('photoNext').onclick=()=>step(1);$('closePhoto').onclick=()=>$('photoViewer').close();
$('photoViewer').addEventListener('click',e=>{if(e.target===$('photoViewer'))$('photoViewer').close()});
$('photoViewer').addEventListener('close',()=>$('photoViewerImg').removeAttribute('src'));
document.addEventListener('keydown',e=>{if(!$('photoViewer').open)return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
let swipeX=null;$('photoViewer').addEventListener('touchstart',e=>{swipeX=e.touches[0].clientX},{passive:true});
$('photoViewer').addEventListener('touchend',e=>{if(swipeX==null)return;const dx=e.changedTouches[0].clientX-swipeX;swipeX=null;if(Math.abs(dx)>50)step(dx<0?1:-1)});
connect(async({feedback:f})=>{$('source').hidden=true;feedback=f;data=await loadOlive();if(!data){$('oliveBody').innerHTML='<p class="notice">Zeytinlik listesi henüz yayınlanmadı. Verda’nın yayıncısı birkaç dakikada bir yazar; sonra yenile.</p>';return}
 const at=data.lastScanAt?new Date(data.lastScanAt*1000).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}):null;
 $('oliveMeta').textContent=`${data.label||''} · ${num(data.count)} ilan${at?' · son tur '+at:''}`;draw()},()=>{data=null;$('oliveBody').innerHTML=''});
