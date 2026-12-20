const menu=document.querySelector('.menu-btn');
const list=document.querySelector('#menu');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  list.classList.toggle('open',open);
}
menu.onclick=()=>toggleMenu(!list.classList.contains('open'));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && list.classList.contains('open')){
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('click',e=>{if(!e.target.closest('nav')) toggleMenu(false)});
// Açılır alt menüler: masaüstünde üzerine gelince ya da tıklayınca açılır, Esc ve dışarı tıklama kapatır.
const dds=[...document.querySelectorAll('nav .dd')];
const closeDd=except=>dds.forEach(d=>{if(d!==except){d.classList.remove('open');d.querySelector('.ddb').setAttribute('aria-expanded','false')}});
dds.forEach(d=>{
  const b=d.querySelector('.ddb');
  b.onclick=()=>{if(matchMedia('(max-width:760px)').matches)return;const o=!d.classList.contains('open');closeDd(d);d.classList.toggle('open',o);b.setAttribute('aria-expanded',String(o))};
  d.addEventListener('focusout',e=>{if(!d.contains(e.relatedTarget)){d.classList.remove('open');b.setAttribute('aria-expanded','false')}});
});
document.addEventListener('click',e=>{if(!e.target.closest('.dd'))closeDd()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const o=dds.find(d=>d.classList.contains('open'));if(o){closeDd();o.querySelector('.ddb').focus()}}});

const modal=document.querySelector('dialog');
if(modal && modal.showModal){
  const frame=modal.querySelector('iframe');
  document.querySelectorAll('.vcard').forEach(card=>card.onclick=e=>{
    if(e.ctrlKey || e.metaKey || e.shiftKey || location.protocol==='file:') return;
    e.preventDefault();
    frame.src='https://www.youtube-nocookie.com/embed/'+card.dataset.id+'?autoplay=1&rel=0';
    frame.title=card.innerText;
    modal.querySelector('a').href=card.href;
    modal.showModal();
  });
  modal.onclick=e=>{if(e.target===modal || e.target.closest('.x'))modal.close()};
  modal.onclose=()=>frame.removeAttribute('src');
}
const filters=document.querySelectorAll('.filters button');
filters.forEach(button=>{
  button.setAttribute('aria-pressed',String(button.classList.contains('on')));
  button.onclick=()=>{
    filters.forEach(b=>{
      b.classList.toggle('on',b===button);
      b.setAttribute('aria-pressed',String(b===button));
    });
    if(button.dataset.g){document.querySelectorAll('.rsec').forEach(c=>c.hidden=button.dataset.g!=='all' && c.dataset.g!==button.dataset.g);return;}
    document.querySelectorAll('.vcard,.ylist li').forEach(c=>c.hidden=button.dataset.f!=='all' && c.dataset.cat!==button.dataset.f);
  };
});
const search=document.querySelector('.search');
if(search){
  search.hidden=false;
  const input=search.querySelector('input');
  const normalize=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
  function update(){
    const terms=normalize(input.value.trim()).split(/\s+/);
    let total=0;
    document.querySelectorAll('section[id]').forEach(section=>{
      let count=0;
      section.querySelectorAll('.book, li').forEach(item=>{
        const text=normalize(item.textContent);
        item.hidden=!terms.every(t=>text.includes(t));
        if(!item.hidden) count++;
      });
      section.hidden=!count;
      section.querySelector('.count').textContent=count;
      document.querySelector('a[href="#'+section.id+'"]').hidden=!count;
      total+=count;
    });
    search.querySelector('span').textContent=total?total+' kayıt':'Sonuç bulunamadı';
  }
  input.oninput=update;
  window.addEventListener('pageshow',update);
  update();
}

// Ana sayfa slider: 7 sn'de bir geçer; fareyle üzerine gelince, odaklanınca ya da hareket azaltma tercihinde durur.
const slider=document.querySelector('.hslider');
if(slider){
  const slides=[...slider.querySelectorAll('.hslide')], dots=[...slider.querySelectorAll('.dots button')];
  let cur=0, timer=null;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show=i=>{
    cur=(i+slides.length)%slides.length;
    slides.forEach((s,k)=>{s.classList.toggle('on',k===cur);s.tabIndex=k===cur?0:-1;s.setAttribute('aria-hidden',String(k!==cur));});
    dots.forEach((d,k)=>{d.classList.toggle('on',k===cur);d.setAttribute('aria-current',String(k===cur));});
  };
  const stop=()=>{clearInterval(timer);timer=null};
  const start=()=>{if(!reduce&&!timer)timer=setInterval(()=>show(cur+1),7000)};
  slider.querySelector('.sprev').onclick=()=>{show(cur-1);stop();start()};
  slider.querySelector('.snext').onclick=()=>{show(cur+1);stop();start()};
  dots.forEach((d,k)=>d.onclick=()=>{show(k);stop();start()});
  slider.addEventListener('mouseenter',stop);slider.addEventListener('mouseleave',start);
  slider.addEventListener('focusin',stop);slider.addEventListener('focusout',start);
  let x0=null;
  slider.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;stop()},{passive:true});
  slider.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)show(cur+(dx<0?1:-1));x0=null;start()});
  show(0);start();
}
