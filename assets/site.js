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
    document.querySelectorAll('.vcard').forEach(c=>c.hidden=button.dataset.f!=='all' && c.dataset.cat!==button.dataset.f);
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
