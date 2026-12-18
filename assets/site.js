(function(){
  var mb=document.querySelector('.menu-btn'),ul=document.querySelector('nav ul');
  if(mb)mb.addEventListener('click',function(){ul.classList.toggle('open');});
  var m=document.getElementById('vmodal');
  if(m){
    var f=m.querySelector('iframe');
    var close=function(){m.classList.remove('open');f.src='';};
    document.querySelectorAll('.vcard').forEach(function(c){c.addEventListener('click',function(){f.src='https://www.youtube-nocookie.com/embed/'+c.dataset.id+'?autoplay=1&rel=0';m.classList.add('open');});});
    m.addEventListener('click',function(e){if(e.target===m||e.target.classList.contains('x'))close();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
  }
  document.querySelectorAll('.filters[data-target]').forEach(function(bar){
    var items=document.querySelectorAll(bar.dataset.target);
    bar.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){
      bar.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});
      items.forEach(function(c){c.style.display=(b.dataset.f==='all'||c.dataset.cat===b.dataset.f)?'':'none';});
    });});
  });
})();
