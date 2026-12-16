(function(){
  'use strict';
  var $=function(id){return document.getElementById(id)};
  var store={
    get:function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
    set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  };
  var S=store.get('kittyPlanner',{tasks:{},notes:{},rems:[]});
  function save(){store.set('kittyPlanner',S)}
  function key(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

  var today=new Date(),sel=key(today),view=new Date(today.getFullYear(),today.getMonth(),1);
  var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];

  /* floating hearts, bows and stars */
  var fl=document.querySelector('.floaties'),icons=['\u2665','\u2606','\u2740','\uD83C\uDF80','\u2661'];
  for(var i=0;i<16;i++){
    var s=document.createElement('span');
    s.textContent=icons[i%icons.length];
    s.style.left=Math.random()*100+'%';
    s.style.animationDuration=(12+Math.random()*14)+'s';
    s.style.animationDelay=(-Math.random()*20)+'s';
    s.style.fontSize=(1+Math.random()*1.4)+'rem';
    fl.appendChild(s);
  }

  /* greeting */
  var h=today.getHours();
  $('greet').textContent=(h<12?'Good morning':h<18?'Good afternoon':'Good evening')+'! '+
    today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});

  /* calendar */
  function drawCal(){
    $('monthLabel').textContent=MONTHS[view.getMonth()]+' '+view.getFullYear();
    var box=$('days');box.textContent='';
    var first=view.getDay(),n=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
    for(var p=0;p<first;p++){var e=document.createElement('span');e.className='day pad';box.appendChild(e)}
    for(var d=1;d<=n;d++){
      var dt=new Date(view.getFullYear(),view.getMonth(),d),k=key(dt),b=document.createElement('button');
      b.type='button';b.className='day';b.textContent=d;
      if(k===key(today))b.classList.add('today');
      if(k===sel)b.classList.add('sel');
      if((S.tasks[k]&&S.tasks[k].length)||S.rems.some(function(r){return r.date===k}))b.classList.add('has');
      b.setAttribute('aria-label',dt.toDateString());
      b.onclick=(function(kk){return function(){sel=kk;renderAll()}})(k);
      box.appendChild(b);
    }
  }
  $('prev').onclick=function(){view=new Date(view.getFullYear(),view.getMonth()-1,1);drawCal()};
  $('next').onclick=function(){view=new Date(view.getFullYear(),view.getMonth()+1,1);drawCal()};
  $('todayBtn').onclick=function(){sel=key(today);view=new Date(today.getFullYear(),today.getMonth(),1);renderAll()};

  /* tasks */
  function li(text,checked,onCheck,onDel,time){
    var l=document.createElement('li'),c=document.createElement('input'),sp=document.createElement('span'),x=document.createElement('button');
    c.type='checkbox';c.checked=!!checked;c.setAttribute('aria-label','Mark done');c.onchange=onCheck;
    sp.textContent=text;x.type='button';x.className='del';x.textContent='\u2715';x.setAttribute('aria-label','Delete');x.onclick=onDel;
    if(checked)l.classList.add('done');
    l.appendChild(c);l.appendChild(sp);
    if(time){var t=document.createElement('em');t.className='t';t.style.fontStyle='normal';t.textContent=time;l.appendChild(t)}
    l.appendChild(x);return l;
  }
  function emptyLi(msg){var l=document.createElement('li');l.className='empty';l.textContent=msg;return l}
  function drawTasks(){
    var arr=S.tasks[sel]||[],ul=$('tasks');ul.textContent='';
    var d=new Date(sel+'T00:00');
    $('dateLabel').textContent=d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
    if(!arr.length)ul.appendChild(emptyLi('Nothing yet. Add your first task! \u2665'));
    arr.forEach(function(t){
      ul.appendChild(li(t.t,t.d,function(){
        t.d=!t.d;save();renderAll();
        if(t.d){toast('Yay! One task done \u2665')}
      },function(){
        S.tasks[sel]=arr.filter(function(z){return z.id!==t.id});save();renderAll();
      }));
    });
    var done=arr.filter(function(t){return t.d}).length,pct=arr.length?Math.round(done/arr.length*100):0;
    $('bar').style.width=pct+'%';
    $('pText').textContent=arr.length?(done+' of '+arr.length+' done ('+pct+'%)'+(pct===100?' - all finished, great job!':'')):'';
    $('sDone').textContent=done;$('sOpen').textContent=arr.length-done;
  }
  function addTask(){
    var v=$('taskIn').value.trim();if(!v){$('taskIn').focus();return}
    (S.tasks[sel]=S.tasks[sel]||[]).push({id:uid(),t:v,d:false});
    $('taskIn').value='';save();renderAll();
  }
  $('taskAdd').onclick=addTask;
  $('taskIn').addEventListener('keydown',function(e){if(e.key==='Enter')addTask()});

  /* notes (autosave) */
  var timer;
  function drawNote(){$('noteIn').value=S.notes[sel]||''}
  $('noteIn').addEventListener('input',function(){
    clearTimeout(timer);
    timer=setTimeout(function(){
      S.notes[sel]=$('noteIn').value;save();
      var s=$('saved');s.textContent='saved \u2665';s.classList.add('on');
      setTimeout(function(){s.classList.remove('on')},1200);
    },400);
  });

  /* reminders */
  var quick=['Drink water','Stretch','Take a break','Call mom','Study time','Sleep early'];
  quick.forEach(function(q){
    var b=document.createElement('button');b.type='button';b.textContent=q;
    b.onclick=function(){$('remIn').value=q;$('remTime').focus()};
    $('quick').appendChild(b);
  });
  function drawRems(){
    var ul=$('rems');ul.textContent='';
    var list=S.rems.filter(function(r){return r.date===sel}).sort(function(a,b){return a.time<b.time?-1:1});
    if(!list.length)ul.appendChild(emptyLi('No reminders for this day.'));
    list.forEach(function(r){
      ul.appendChild(li(r.t,r.fired,function(){r.fired=!r.fired;save();renderAll()},function(){
        S.rems=S.rems.filter(function(z){return z.id!==r.id});save();renderAll();
      },r.time));
    });
    $('sRem').textContent=list.length;
  }
  function addRem(){
    var v=$('remIn').value.trim(),t=$('remTime').value;
    if(!v){$('remIn').focus();return}
    if(!t){$('remTime').focus();return}
    S.rems.push({id:uid(),t:v,time:t,date:sel,fired:false});
    $('remIn').value='';save();renderAll();toast('Reminder set for '+t+' \u2665');
  }
  $('remAdd').onclick=addRem;
  $('remIn').addEventListener('keydown',function(e){if(e.key==='Enter')addRem()});

  function check(){
    var now=new Date(),k=key(now),hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),hit=false;
    S.rems.forEach(function(r){
      if(!r.fired&&(r.date<k||(r.date===k&&r.time<=hm))){
        r.fired=true;hit=true;toast('\uD83C\uDF80 Reminder: '+r.t);
      }
    });
    if(hit){save();drawRems()}
  }
  setInterval(check,15000);

  /* toast */
  var tt;
  function toast(m){
    var el=$('toast');el.textContent=m;el.classList.add('show');
    clearTimeout(tt);tt=setTimeout(function(){el.classList.remove('show')},3200);
  }

  function renderAll(){drawCal();drawTasks();drawNote();drawRems()}
  renderAll();check();
})();