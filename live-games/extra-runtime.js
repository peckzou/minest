/* Shared Live assignment runtime. English and Chinese cards use the same six levels on every entry page. */
(function(){
 'use strict';
 if(window.MinestLiveExtraGames)return;
 const definitions=[
  {k:'tt-dragmatching',name:'Drag Matching',icon:'🧲',tag:'Match terms and definitions',teach:'dragmatching'},
  {k:'tt-ttt3',name:'Tic-Tac-Toe · 井字棋',icon:'⭕',tag:'Answer to claim a square',teach:'ttt3'},
  {k:'tt-snake3',name:'Snakes & Ladders · 蛇形棋',icon:'🐍',tag:'Answer to roll the dice',teach:'snake3'},
  {k:'tt-cloze3',name:'Build a Bridge · 过桥',icon:'🌉',tag:'Find the missing term',teach:'cloze3'},
  {k:'tt-cloud3',name:'Listen & Order · 云朵',icon:'☁️',tag:'Read and arrange the sentence',teach:'cloud3'},
  {k:'tt-lock3',name:'Unlock · 开锁',icon:'🔑',tag:'Match definition keys to term locks',teach:'lock3'}
 ];
 const names=new Set(definitions.map(d=>d.teach));
 const old=window.MinestLiveTeach;
 let current=null,watch=0;
 const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function plain(s){return String(s||'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/<[^>]*>/g,' ').replace(/[#*_`>|]+/g,'').replace(/\s+/g,' ').trim();}
 function cardsOf(board){
  const cards=[],seen=new Set();
  function add(c){if(!c||!String(c.title||'').trim())return;const title=String(c.title).trim();if(seen.has(title))return;seen.add(title);cards.push({id:'c'+cards.length,zh:title,en:plain(c.en||c.desc||c.description)||title,py:c.pinyin||'',sent:c.sent||c.sentence||'',sentEn:c.sentEn||'',img:''});(c.stack||[]).forEach(add);}
  (board?.columns||[]).forEach(col=>(col.cards||[]).forEach(add));return cards;
 }
 function stop(){
  clearInterval(watch);watch=0;
  if(window.MinestLiveDragExtras)MinestLiveDragExtras.stop();
  const root=document.getElementById('mn-live-extra');if(root)root.remove();
  window.MinestLiveExtraContext=null;current=null;
 }
 function cancel(){if(!current)return;const report=!current.reported;stop();if(report)window.dispatchEvent(new CustomEvent('minest:arcade-closed'));}
 function complete(result){
  if(!current||current.reported||!result.total||result.completed<result.total)return;
  current.reported=true;clearInterval(watch);watch=0;
  const root=document.getElementById('mn-live-extra');if(root)root.style.display='none';
  window.dispatchEvent(new CustomEvent('minest:arcade-done',{detail:{mode:current.key,cleared:true,score:(result.xp||result.correct*10)*10,combo:result.correct,c:result.correct||0,w:Math.max(0,result.completed-(result.correct||0))}}));
 }
 function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 /* Drag Matching (13.2): a finger can drag (pointer events; HTML drag-and-drop never fires on touch screens), a wrong
    pair shakes and says so, a right pair turns green, long lists play in two rounds, and only the first miss on a
    term counts against the score. Cards without a back are left out when at least three cards have one. */
 function sfx(k){try{const T=window.MinestTeachingTen;if(T&&T.playSfx)T.playSfx(k);}catch(e){}}
 function matching(root,cards){
  const withBack=cards.filter(c=>c.en&&c.en!==c.zh),pool=shuffle(withBack.length>=3?withBack:cards),rounds=[pool.slice(0,6)];
  if(pool.length>=9)rounds.push(pool.slice(6,12));
  const total=rounds.reduce((n,r)=>n+r.length,0),wrap=root.querySelector('.tt-wrap'),missed=new Set();let round=0,matched=0,selected=null,drag=null;
  const status=t=>{const el=wrap.querySelector('[role="status"]');if(el)el.textContent=t;};
  function paint(){
   const chosen=rounds[round];selected=null;
   wrap.innerHTML='<section class="d3-stage"><div class="d3-hud"><button type="button" class="d3-back" data-exit>← Map</button><b>🧲 Drag Matching</b><span class="d3-prog"><i style="width:'+Math.round(matched/total*100)+'%"></i></span><span class="d3-xp" data-progress>'+matched+' / '+total+'</span></div><div class="d3-card"><p class="d3-dir">MATCH TERMS TO DEFINITIONS'+(rounds.length>1?' · ROUND '+(round+1)+' / '+rounds.length:'')+'</p><p>Drag a term onto its definition — or tap the term, then the definition.</p><div class="lve-match"><div class="lve-column">'+chosen.map(c=>'<button type="button" class="lve-term" data-term="'+c.id+'">'+esc(c.zh)+(c.py?'<small>'+esc(c.py)+'</small>':'')+'</button>').join('')+'</div><div class="lve-column">'+shuffle(chosen).map(c=>'<button type="button" class="lve-definition" data-definition="'+c.id+'">'+esc(c.en)+'</button>').join('')+'</div></div></div><p class="lve-notice" role="status" aria-live="polite">Choose a term.</p></section>';
   wrap.querySelector('[data-exit]').onclick=cancel;
   wrap.querySelectorAll('[data-term]').forEach(b=>{b.onclick=()=>{if(b.dataset.dragged)return;select(b.dataset.term);};b.onpointerdown=e=>{if(!b.disabled)drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,ghost:null};};});
   wrap.querySelectorAll('[data-definition]').forEach(b=>{b.onclick=()=>match(b.dataset.definition);});
  }
  function select(id){selected=selected===id?null:id;wrap.querySelectorAll('[data-term]').forEach(b=>b.classList.toggle('selected',b.dataset.term===selected));status(selected?'Now choose the matching definition.':'Choose a term.');}
  function shake(el){if(!el)return;el.classList.remove('wrong');void el.offsetWidth;el.classList.add('wrong');}
  function match(id){
   if(!selected)return status('Choose a term first.');
   const term=selected,t=wrap.querySelector('[data-term="'+term+'"]'),d=wrap.querySelector('[data-definition="'+id+'"]');
   if(!d||d.disabled)return;
   if(id!==term){missed.add(term);shake(t);shake(d);sfx('wrong');status('Not that one — try another definition.');return;}
   selected=null;matched++;[t,d].forEach(b=>{b.disabled=true;b.classList.add('matched');b.classList.remove('selected','wrong');});sfx('correct');
   wrap.querySelector('[data-progress]').textContent=matched+' / '+total;wrap.querySelector('.d3-prog i').style.width=Math.round(matched/total*100)+'%';
   const left=wrap.querySelectorAll('[data-term]:not(:disabled)').length;
   if(left){status('Matched! Choose the next term.');return;}
   if(round<rounds.length-1){status('Round '+(round+1)+' done!');round++;window.setTimeout(()=>{if(current&&root.isConnected)paint();},900);return;}
   status('Level complete!');complete({total:total,completed:total,correct:Math.max(0,total-missed.size),xp:total*10});
  }
  function move(e){
   if(!drag||e.pointerId!==drag.id)return;
   if(!drag.ghost){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;const r=drag.b.getBoundingClientRect(),g=drag.b.cloneNode(true);g.className='lve-term lve-ghost';g.style.width=r.width+'px';g.style.height=r.height+'px';drag.dx=drag.x-r.left;drag.dy=drag.y-r.top;root.appendChild(g);drag.ghost=g;drag.b.classList.add('lifted');if(selected!==drag.b.dataset.term)select(drag.b.dataset.term);}
   e.preventDefault();drag.ghost.style.transform='translate('+(e.clientX-drag.dx)+'px,'+(e.clientY-drag.dy)+'px) rotate(-2deg)';
   const over=document.elementFromPoint(e.clientX,e.clientY),d=over&&over.closest?over.closest('[data-definition]'):null;wrap.querySelectorAll('.lve-definition.over').forEach(x=>{if(x!==d)x.classList.remove('over');});if(d&&!d.disabled)d.classList.add('over');
  }
  function up(e){
   if(!drag||e.pointerId!==drag.id)return;const g=drag;drag=null;wrap.querySelectorAll('.lve-definition.over').forEach(x=>x.classList.remove('over'));
   if(!g.ghost)return;g.ghost.remove();g.b.classList.remove('lifted');g.b.dataset.dragged='1';window.setTimeout(()=>{delete g.b.dataset.dragged;},0);
   const over=e.type==='pointerup'?document.elementFromPoint(e.clientX,e.clientY):null,d=over&&over.closest?over.closest('[data-definition]'):null;
   if(d)match(d.dataset.definition);
  }
  root.addEventListener('pointermove',move,{passive:false});root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
  paint();
 }
 function start(board,mode,key){
  if(!names.has(mode))return old?.start?old.start(board,mode,key):false;
  const cards=cardsOf(board);if(cards.length<3)return false;
  stop();const context={boardId:String(board.id||'live'),col:'live-all',title:board.title||'Live class',cards};
  window.MinestLiveExtraContext=context;
  const root=document.createElement('div');root.id='mn-live-extra';root.setAttribute('role','dialog');root.setAttribute('aria-label',definitions.find(d=>d.teach===mode).name);root.innerHTML='<div class="tt-wrap"></div>';document.body.appendChild(root);
  current={key:key||'tt-'+mode,mode,reported:false};
  if(mode==='dragmatching')matching(root,cards);
  else {
   if(!window.MinestLiveDragExtras||!MinestLiveDragExtras.start(mode)){stop();return false;}
   watch=setInterval(()=>{if(!current)return;if(!root.isConnected){cancel();return;}const info=MinestLiveDragExtras.info();if(info?.done)complete(info);},200);
  }
  return true;
 }
 window.addEventListener('minest:live-extra-close',cancel);
 window.addEventListener('keydown',e=>{if(current&&e.key==='Escape'&&!document.querySelector('#mn-live-extra .d3-tile.sel')){e.preventDefault();cancel();}},true);
 function register(){const live=window.MinestLive;if(!live)return;definitions.forEach(d=>{if(!live.levels.some(l=>l.k===d.k))live.levels.push(d);});}
 register();document.addEventListener('DOMContentLoaded',register,{once:true});
 window.MinestLiveTeach={start,stop:()=>{stop();old?.stop?.();},active:()=>!!current||!!old?.active?.()};
 window.MinestLiveExtraGames={start,stop,definitions,cardsOf,version:'13.2'};
})();
