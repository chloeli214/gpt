(()=>{
 const M=ML,{S,T,L,h,icon,iconBtn,btn,art}=M;
 const small=matchMedia('(max-width:700px)');
 small.addEventListener('change',()=>{if(M.current==='park')M.render()});
 // Each location is anchored at its door on both hand-drawn routes.
 const park={
   castle:[305,292,240],wheel:[696,291,248],theatre:[1016,314,218],
   academy:[116,452,210],cafe:[457,493,212],arcade:[861,461,214],garden:[1248,467,248],
   post:[277,661,188],ticket:[657,567,157],shop:[998,698,224],cottage:[1244,708,222],stamps:[88,749,159],train:[581,755,235]
 };
 const town={
   castle:[114,257,179],wheel:[315,339,186],cafe:[99,486,180],theatre:[316,578,174],
   garden:[111,720,180],academy:[319,803,178],arcade:[99,965,176],ticket:[312,1017,157],
   post:[102,1194,164],stamps:[323,1236,153],shop:[104,1434,182],cottage:[313,1490,187],train:[189,1688,207]
 };
 const paths=[
 'M-20 540C101 557 204 466 239 365S374 303 511 316Q678 341 823 281T1152 365Q1178 417 1139 497C1074 633 861 490 822 595S764 783 623 799 M-15 666Q136 546 348 555T656 607Q796 604 719 376L687 288 M437 772Q353 598 539 514T745 402Q824 305 944 373Q1116 443 1218 525T1434 497 M942 821Q968 757 1118 760T1428 733',
 'M180 69C279 191 146 327 216 421S258 604 200 695S232 863 226 949S156 1089 214 1187S163 1392 198 1463S367 1604 314 1740'
 ];
 function landscape(mobile,w,height){
   const season=M.season(),phase=M.phase(),evening=phase==='night',dusk=phase==='sunset';
   const sky=evening?'#626593':dusk?'#ffcab0':'#bfeafa',glow=evening?'#bcb6dc':dusk?'#fff0c1':'#fff5d6';
   const treetop=({spring:'#ffb8c5',autumn:'#fac07f',winter:'#8cd2b4'})[season]||'#a2dd98';
   const grass=({spring:'#e2efbc',autumn:'#fae2af',winter:'#d8efd9'})[season]||'#dcf0b1';
   const trees=mobile?[[9,201],[216,214],[421,276],[30,369],[388,430],[32,610],[413,670],[19,850],[390,920],[27,1099],[408,1129],[18,1320],[389,1325],[37,1585],[407,1638]]:[[14,240],[94,271],[181,200],[458,237],[517,253],[872,197],[947,217],[1199,273],[1305,284],[1380,330],[21,619],[402,695],[786,702],[1356,621],[1136,604],[398,788],[1367,765],[78,764],[615,402]];
   let seed=57383;
   const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
   const use=(id,x,y,scale=1)=>`<use href="#garden-${id}" transform="translate(${Math.round(x)} ${Math.round(y)}) scale(${scale.toFixed(2)})"/>`;
   const track=mobile?'M-20 1706Q193 1669 440 1713':'M-30 802Q389 706 624 764T1440 769';
   const path=paths[+mobile]+(mobile?Object.values(town).slice(0,12).map(([x,y])=>` M208 ${y+21} Q${x} ${y+55} ${x} ${y}`).join(''):'');
   const meadow=mobile?'M-10 157Q67 91 179 135T452 112V1750H-10Z':'M-10 183Q156 88 324 154T644 147Q784 107 921 167T1420 155V840H-10Z';
   return `<svg class="paper-park" viewBox="0 0 ${w} ${height}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
     <linearGradient id="park-sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${glow}"/></linearGradient>
     <pattern id="sprigs" width="87" height="57" patternUnits="userSpaceOnUse"><path d="m9 15 4 4 2-6m41 30 2 3 4-5" fill="none" stroke="#9fc582" stroke-width="2" stroke-linecap="round" opacity=".65"/><circle cx="36" cy="33" r="2" fill="#fff7d9"/><circle cx="76" cy="9" r="2" fill="#fff8db"/></pattern>
     <g id="garden-tree" stroke-linejoin="round" stroke="#94694b" stroke-width="2">
      <ellipse cy="1" rx="40" ry="9" fill="#729750" stroke="none" opacity=".19"/>
      <path d="M-7 0Q-1-20-7-43L6-45Q2-19 10 0Z" fill="#de985b"/>
      <path d="M-5-20l-14-19M6-21l17-17" stroke-width="5"/>
      <path d="M-29-30C-59-39-46-72-33-78Q-29-111 2-111Q32-112 34-80C58-65 52-31 29-28Q15-17 1-27Q-15-16-29-30Z" fill="${treetop}" stroke="#729364"/>
      <path d="M-43-55Q-25-32-12-46Q1-29 17-43Q34-34 45-58Q47-26 22-28Q10-17 1-27Q-15-16-29-30Q-45-34-43-55" fill="#598e64" opacity=".24" stroke="none"/>
      <path d="M-32-71Q-20-71-20-87Q-17-100-5-102M12-96l3 3" stroke="#fffbd2" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${season==='winter'?'<path d="M-33-78Q-29-114 2-114Q32-114 34-80Q23-71 15-82Q1-67-12-82Q-25-67-33-78" stroke="#8fbfb2" fill="#fffefa"/>':''}
      ${use('flower',22,-55,.75)}${use('flower',-18,-58,.6)}
     </g>
     <g id="garden-flower"><path d="M0 5Q12 0 10 6Q7 12 0 10Q-11 10-10 4Q-6 1 0 5" fill="#84ba7a"/>
     <path d="M0-6C-10-12-12-2-7 1C-12 8-4 12 0 6C5 13 12 6 7 1C12-3 6-12 0-6" fill="currentColor" stroke="#eeb78c" stroke-width=".8"/><circle r="3.3" fill="#ffbf52"/></g>
     <g id="garden-cloud"><path d="M0 0C-22-4-15-31 6-25C7-57 53-57 57-32C75-38 83-28 85-19C106-25 115-1 96 0Z" fill="#fffef3" opacity=".92"/></g>
     <g id="garden-fence" stroke="#c88b61" stroke-width="1.8" fill="#ffebbd"><path d="M-4-17H92V-9H-4Z"/><path d="M-4 0V-24L1-29 7-24V0ZM24 0V-24L30-29 36-24V0ZM52 0V-24L58-29 64-24V0ZM80 0V-24L86-29 92-24V0Z"/></g>
     <g id="garden-lamp" stroke="#936349" stroke-width="2.5" fill="#dda469"><path d="M-5 0L-2-53H3L6 0Z"/><path d="M-8-49-13-72 13-72 8-49Z" fill="#ffe582"/><path d="M-16-72Q0-93 16-72Z" fill="#fa9e96"/><circle cy="-83" r="3"/><ellipse cy="-62" rx="6" ry="9" fill="#fffbd0" stroke="none"/>${evening||dusk?'<circle cy="-62" r="30" stroke="none" fill="#ffed9f" opacity=".32"/>':''}</g>
    </defs>
    <path fill="url(#park-sky)" d="M0 0H${w}V235H0Z"/>
    <circle cx="${w*.58}" cy="58" r="31" fill="${evening?'#fff9eb':'#fff5aa'}" stroke="#f5c587" stroke-width="2"/>
    <g class="paper-clouds">${[0,.23,.63,.84].map((v,i)=>use('cloud',w*v,90+i%2*24,.64+rand()*.6)).join('')}</g>
    ${evening?Array.from({length:36},()=>`<circle cx="${rand()*w}" cy="${rand()*156}" r="2" fill="#fffcd3"/>`).join(''):''}
    <path d="${meadow}" transform="translate(0 -38)" fill="#acd8ae" stroke="#90c29e" stroke-width="2"/>
    <path d="${meadow}" stroke="#95bf86" stroke-width="2" fill="${grass}"/><path d="${meadow}" fill="url(#sprigs)"/>
    <g fill="none" stroke-linecap="round"><path d="${path}" stroke="#e6be89" stroke-width="${mobile?47:76}"/><path d="${path}" stroke="#ffe9b9" stroke-width="${mobile?44:72}"/><path d="${path}" stroke="#fff6d9" stroke-dasharray="8 17" stroke-width="5"/>
    <path d="${track}" stroke="#ac7757" stroke-width="24" stroke-dasharray="3 14"/><path d="${track}" stroke="#89594c" stroke-width="14"/><path d="${track}" stroke="#ffdfad" stroke-width="9"/></g>
    <g color="#fffdf5">${trees.map(([x,y],i)=>use('tree',x,y,(.67+rand()*.56)*(mobile?.8:1))+(i%3===1?use('fence',x-14,y+8,.82):'')).join('')}</g>
    ${(mobile?[[40,299],[369,632],[36,1016],[401,1292],[53,1617]]:[[182,350],[574,322],[915,291],[1141,535],[354,556],[803,603],[1392,535],[191,729]]).map(a=>use('lamp',...a,.9)).join('')}
    ${Array.from({length:mobile?39:76},(_,i)=>{let x=rand()*w,y=165+rand()*(height-170);return `<g color="${['#fffef2','#ffb7ba','#fff29c','#fffdf6'][i%4]}">${use('flower',x,y,.85)}${use('flower',x+13,y+5,.57)}</g>`}).join('')}
    </svg>`
 }
 M.town=(wide,zoom,show)=>{
   const v=small.matches,phase=M.phase(),[w,ht]=v?[420,1740]:[1400,822],spots=v?town:park;
   const walkers=v?[[210,398],[214,619],[230,277],[189,844],[217,1105],[215,1353]]:[[316,399],[1060,442],[478,282],[858,239],[214,507],[752,561]];
   const pos=(x,y,size)=>`left:${x/w*100}%;top:${y/ht*100}%;width:${size/w*100}%`;
   return `<section class="map-card town-card ${wide?'wide-map':''}" aria-label="${T('Interactive park map','互動樂園地圖')}">
    <div class="town-actions">
     <div class="map-strip"><div class="map-title"><h1 lang="ko">라이징 랜드</h1><span>${T('Park map','樂園地圖')}</span></div>
      <div class="map-strip-actions">${btn('guide','',T('Directory','設施指南'),'text-btn','list')}${iconBtn('map-wide','',wide?T('Close expanded map','縮小地圖'):T('Expand map','放大地圖'),'expand')}</div></div>
      <div class="town-shortcuts">${S.plus.claims.some(c=>c.day===M.day())?M.questLink():M.dailyLink()}${btn('go','cards',T('A little Korean','韓語單字卡'),'btn light','cards')}${btn('go','shop',M.cost(S.coins),'btn light')}</div>
      ${M.deck()}
    </div>
    <div class="map-scroll ${zoom>1?'zoomed':''}"  tabindex="0" aria-label="${T('Explore the town','探索小鎮')}"><div class="map-plane paper-plane phase-${phase} ${show?'':'pins-only'}" style="--zoom:${zoom};aspect-ratio:${w}/${ht}">
      ${landscape(v,w,ht)}${M.festival()}
      ${M.places.map(p=>`<button type="button" class="town-building pin-${p.id}" style="${pos(...spots[p.id])}" data-act="go" data-v="place/${p.id}" aria-label="${h(L(p))}"><img draggable="false" src="./assets/town/${p.id}.svg${M.moving()?'':'#still'}" alt=""><span>${L(p)}</span></button>`).join('')}
      ${M.friends.map((f,i)=>`<button class="walker w-${f.id}" data-act="talk-to" data-v="${f.id}" style="${pos(...walkers[i],v?55:76)};--delay:-${i*4}s" aria-label="${M.name(f.id)}">${art(f.id,M.getPose(f.id,'walk'))}</button>`).join('')}
      <div class="bubble-slot"></div>
    </div></div>
    <div class="map-controls"><button class="map-phase" data-act="phase">${icon(phase==='night'?'moon':'sun')} <b>${L(M.phases[phase])}</b></button>${M.eventButton()}<div class="map-tools"><button class="icon-btn label-toggle" data-act="labels" aria-label="${T('Map labels','地圖標籤')}" aria-pressed="${show}">${icon('label')}</button>${iconBtn('zoom','out',T('Zoom out','縮小'),'minus')}${iconBtn('zoom','in',T('Zoom in','放大'),'plus')}</div></div></section>`
 }
})();
