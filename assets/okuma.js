(() => {
 const page=document.querySelector('.reading');
 const input=page.querySelector('#r-search'), jump=page.querySelector('#r-jump');
 const status=page.querySelector('#r-status'), tabs=[...page.querySelectorAll('.r-tabs a')];
 const normal=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i').replace(/[’‘'ʿʾ]/g,'').replace(/[^\p{L}\d]+/gu,' ').trim();
 const groups=[...page.querySelectorAll('section')].map(s=>{
   const label=s.querySelector('h2').lastChild.textContent.trim();
   const rows=[...s.querySelectorAll('li')].map(li=>({li,title:normal(li.querySelector('.r-title').textContent),text:normal(label+' '+li.textContent)}));
   return {s,label,rows};
 });
 const sources=page.dataset.kind==='sources';
 const sourceKeys=['klasik','gayrimuslim','muracaat'];
 let active=[],mode='';
 function filter(){
   const query=normal(input.value), terms=query.split(' ');
   const phrase=/[()]/.test(input.value);
   let count=0;
   for(const g of active){
     let matches=0;
     for(const row of g.rows){
       row.li.hidden=phrase?!row.title.includes(query):!terms.every(w=>row.text.includes(w));
       if(!row.li.hidden) matches++;
     }
     g.s.hidden=!matches;
     count+=matches;
   }
   status.hidden=!query;
   status.textContent=count?count+' eser':'Eşleşen eser bulunamadı.';
 }
 function top(){window.scrollTo({top:0,behavior:'instant'});}
 function show(view,id=''){
   mode=view;
   for(const a of tabs) if(a.hash==='#'+(sources?id:view)) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
   page.dataset.view=view;
   page.querySelector('#r-main').hidden=view==='kisa';
   page.querySelector('#r-short').hidden=view!=='kisa';

   active=groups.filter(({s})=>{
     const included=s.parentNode.id===(view==='kisa'?'r-short':'r-main');
     s.hidden=!included;
     return included;
   });
   jump.replaceChildren(new Option(view==='kisa'?'Döneme git':'Konuya git',''));
   active.forEach(({s,label},i)=>{
     const n=String(i+1).padStart(2,'0');
     s.querySelector('h2 span').textContent=n;
     jump.add(new Option(n+' · '+label,s.id));
   });
   input.value='';filter();
   const target=active.find(g=>g.s.id===id);
   if(target){jump.value=id;target.s.scrollIntoView({behavior:'instant'});}else top();
 }
 function route(){
   const [key,id]=location.hash.slice(1).split('/');
   const anchor=sourceKeys.includes(key)?key:id;
   if(sources) return show('kaynak',anchor);
   if(key==='kaynak'||sourceKeys.includes(anchor)){
     location.replace('kaynaklar.html'+(sourceKeys.includes(anchor)?'#'+anchor:''));return;
   }
   show(key==='kisa'||key.startsWith('donem-')?'kisa':'tam',id||key);
 }
 function reset(id=''){
   history.replaceState(null,'','#'+mode+(id?'/'+id:''));
   show(mode,id);
 }
 tabs.forEach(a=>a.addEventListener('click',e=>{if(location.hash===a.hash){e.preventDefault();route();}}));
 jump.addEventListener('change',()=>reset(jump.value));
 input.addEventListener('input',()=>{jump.value='';filter();top();history.replaceState(null,'','#'+mode);});
 page.querySelector('#r-clear').addEventListener('click',()=>reset());
 input.addEventListener('keydown',e=>{if(e.key==='Escape')reset();});
 window.addEventListener('hashchange',route);route();
})();
