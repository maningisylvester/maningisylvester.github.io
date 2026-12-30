(function(){
  'use strict';
  var $=function(i){return document.getElementById(i);}, INK='#2A1B12';
  function draw(cv,text){
    var q=qrcode(0,'M'); q.addData(unescape(encodeURIComponent(text)),'Byte'); q.make();
    var n=q.getModuleCount(), k=Math.floor(1200/(n+8)), s=k*(n+8), c=cv.getContext('2d'); cv.width=cv.height=s;
    c.fillStyle='#fff'; c.fillRect(0,0,s,s); c.fillStyle=INK;
    for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(q.isDark(y,x))c.fillRect((x+4)*k,(y+4)*k,k,k);
  }
  function copy(btn,get){
    var was=btn.textContent;
    btn.addEventListener('click',function(){
      var t=get(), done=function(){btn.textContent='Copied';setTimeout(function(){btn.textContent=was;},1600);};
      var old=function(){var a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();done();};
      if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(done,old);else old();
    });
  }
  function output(){
    var o=document.querySelector('[data-out]'), cv=o.querySelector('canvas'), link='';
    draw(cv,'https://maningisylvester.com/tools/');
    copy(o.querySelector('[data-copy]'),function(){return link;});
    var png=o.querySelector('[data-png]');
    png.addEventListener('click',function(){var a=document.createElement('a');a.download=png.dataset.png;a.href=cv.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();});
    return function(l,shown){
      link=l||''; cv.classList.toggle('off',!l); o.querySelector('.em').hidden=!!l; o.querySelector('.ok').hidden=!l;
      draw(cv,l||'https://maningisylvester.com/tools/');
      if(l){o.querySelector('.lk').textContent=shown||l; o.querySelector('[data-try]').href=l;}
    };
  }
  function stop(f){f.addEventListener('submit',function(e){e.preventDefault();});}

  if($('waForm')){
    var show=output(); stop($('waForm'));
    var wa=function(final){
      var raw=$('waNum').value.trim(), d=raw.replace(/\D/g,''), err='';
      if(/^00/.test(d)&&raw[0]!=='+')d=d.slice(2);
      if(d&&d[0]==='0')err='Start with your country code, for example 254 in place of the first 0.';
      else if(/^2540/.test(d))err='Leave out the 0 after 254.';
      else if(d.length>15)err='That number is too long.';
      else if(final&&d&&d.length<9)err='That number looks too short.';
      $('waErr').textContent=err;
      var m=$('waMsg').value.trim();
      show(!err&&d.length>=9?'https://wa.me/'+d+(m?'?text='+encodeURIComponent(m):''):'','wa.me/'+d);
    };
    $('waForm').addEventListener('input',function(){wa(false);}); $('waNum').addEventListener('blur',function(){wa(true);}); wa(false);
  }

  if($('rvForm')){
    var showR=output(); stop($('rvForm'));
    var parse=function(v){
      if(!v)return {};
      if(/^[A-Za-z][\w-]{19,}$/.test(v)&&!/\./.test(v))return {l:'https://search.google.com/local/writereview?placeid='+v};
      var u; try{u=new URL(/^https?:/i.test(v)?v:'https://'+v);}catch(e){return {e:'That does not look like a link.'};}
      var h=u.hostname.replace(/^www\./,'');
      if(h==='g.page'&&/^\/r\/[\w-]+/.test(u.pathname))return {l:'https://g.page/r/'+u.pathname.split('/')[2]+'/review'};
      if(h==='search.google.com'&&u.searchParams.get('placeid'))return {l:'https://search.google.com/local/writereview?placeid='+encodeURIComponent(u.searchParams.get('placeid'))};
      if(/(^|\.)google\.|goo\.gl$|^g\.page$/.test(h))return {e:'This link opens your page on Google, not the review box. Use the one from “Ask for reviews”.'};
      return {e:'This is not a Google review link.'};
    };
    var rv=function(){
      var r=parse($('rvIn').value.trim()); $('rvErr').textContent=r.e||''; showR(r.l||'');
      if(r.l)$('rvMsg').value='Thank you for staying with us. Would you leave us a short review on Google? It helps other guests find us.\n'+r.l;
    };
    $('rvIn').addEventListener('input',rv); copy($('rvCopy'),function(){return $('rvMsg').value;}); rv();
  }

  if($('adForm')){
    stop($('adForm')); var mix=0;
    /* Google counts wide characters, such as Chinese, as two. */
    var len=function(t){var n=0;for(var c of t)n+=/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFF00-\uFF60]/.test(c)?2:1;return n;};
    var lines=function(id){return $(id).value.split('\n').map(function(x){return x.trim();}).filter(Boolean);};
    var pl=function(n,w){return n+' '+w+(n===1?'':'s');};
    var ad=function(){
      var H=lines('adH'), D=lines('adD'), F=[], all=H.concat(D), ul=$('adLen'), seen={}, dup=false;
      var lh=H.filter(function(t){return len(t)>30;}).length, ld=D.filter(function(t){return len(t)>90;}).length;
      if(lh)F.push('Shorten '+pl(lh,'headline')+' to 30 characters or fewer.');
      if(ld)F.push('Shorten '+pl(ld,'description')+' to 90 characters or fewer.');
      if(H.length<3)F.push('Google needs at least 3 headlines. Add '+(3-H.length)+' more.');
      if(D.length<2)F.push('Google needs at least 2 descriptions. Add '+(2-D.length)+' more.');
      if(H.length>15)F.push('Google takes 15 headlines at most.');
      if(D.length>4)F.push('Google takes 4 descriptions at most.');
      if(H.some(function(t){return /!/.test(t);}))F.push('Remove the exclamation mark from your headline. Google rejects it.');
      if(all.some(function(t){return /([!?.,])\1/.test(t);}))F.push('Remove repeated punctuation, such as !! or ??.');
      if(all.some(function(t){return /\b[A-Z]{5,}\b/.test(t);}))F.push('Avoid words in ALL CAPITALS. Google may reject them.');
      if(all.some(function(t){return /\+?\d[\d\s()-]{7,}\d/.test(t);}))F.push('Take out the phone number. Google wants it added as a call button.');
      all.forEach(function(t){var k=t.toLowerCase();if(seen[k])dup=true;seen[k]=1;}); if(dup)F.push('Two lines are the same. Make each one different.');
      var none=!all.length;
      $('adSum').textContent=none?'Paste your ad to check it':F.length?pl(F.length,'thing')+' to fix':'Nothing to fix';
      $('adFix').innerHTML=''; F.forEach(function(t){var li=document.createElement('li');li.textContent=t;$('adFix').appendChild(li);});
      ul.innerHTML='';
      [[H,30],[D,90]].forEach(function(g){g[0].forEach(function(t){
        var n=len(t), li=document.createElement('li'), a=document.createElement('span'), b=document.createElement('b');
        if(n>g[1]){var c=Array.from(t),k=0,i=0;while(i<c.length&&k+len(c[i])<=g[1]){k+=len(c[i]);i++;} a.textContent=c.slice(0,i).join('');var m=document.createElement('mark');m.textContent=c.slice(i).join('');a.appendChild(m);li.className='bad';}
        else a.textContent=t;
        b.textContent=n+'/'+g[1]; li.appendChild(a); li.appendChild(b); ul.appendChild(li);
      });});
      var gh=H.filter(function(t){return len(t)<=30;}), gd=D.filter(function(t){return len(t)<=90;}), pick=function(a,n){var r=[];for(var i=0;i<Math.min(n,a.length);i++)r.push(a[(mix+i)%a.length]);return r;}, p=$('adPv').children;
      p[0].textContent='Sponsored  '+($('adU').value.trim().replace(/^https?:\/\//,'').replace(/\/$/,'')||'yourhotel.com');
      p[1].textContent=pick(gh,3).join(' | ')||'Your headlines'; p[2].textContent=pick(gd,2).join(' ')||'Your descriptions';
      $('adMix').hidden=gh.length<2;
    };
    $('adForm').addEventListener('input',ad); $('adMix').addEventListener('click',function(){mix++;ad();});
    $('adClear').addEventListener('click',function(){$('adH').value=$('adD').value=$('adU').value='';ad();$('adH').focus();$('adClear').hidden=true;}); ad();
  }

  if($('rpForm')){
    stop($('rpForm')); document.body.classList.add('rep');
    var S=[['Bookings',[['bk','Website bookings'],['rev','Booking revenue','m']]],
      ['Google Ads',[['gs','Spend','m'],['gi','Impressions'],['gc','Clicks'],['gv','Conversions']],[['Click rate',function(v){return pct(v.gc,v.gi);}],['Cost per conversion',function(v){return per(v.gs,v.gv);}]]],
      ['Meta Ads',[['ms','Spend','m'],['mr','People reached'],['mi','Impressions'],['mc','Link clicks'],['mv','Results']],[['Click rate',function(v){return pct(v.mc,v.mi);}],['Cost per result',function(v){return per(v.ms,v.mv);}]]],
      ['Google search',[['sc','Clicks'],['si','Impressions'],['sp','Average position']],[['Click rate',function(v){return pct(v.sc,v.si);}]]],
      ['Social media',[['fo','Followers'],['fn','New followers'],['fp','Posts'],['fr','People reached']]],
      ['Email',[['es','Emails sent'],['eo','Opened','p'],['ec','Clicked','p']]]];
    var num=function(n,d){return n.toLocaleString('en-US',{maximumFractionDigits:d||0});}, cur=function(n){return $('rpCur').value+' '+num(n,n<100?2:0);},
        pct=function(a,b){return a!=null&&b?num(a/b*100,2)+'%':'';}, per=function(a,b){return a!=null&&b?cur(a/b):'';};
    S.forEach(function(s,i){
      var d=document.createElement('details'), h=document.createElement('summary'), g=document.createElement('div'); d.open=i===0; h.textContent=s[0]; g.className='f2'; d.appendChild(h); d.appendChild(g);
      s[1].forEach(function(f){var w=document.createElement('div'),l=document.createElement('label'),n=document.createElement('input');l.htmlFor=n.id='r_'+f[0];l.textContent=f[1]+(f[2]==='p'?', %':'');n.type='text';n.inputMode='decimal';n.autocomplete='off';w.appendChild(l);w.appendChild(n);g.appendChild(w);});
      $('rpFields').appendChild(d);
    });
    var el=function(t,x,c){var e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e;};
    var day=function(id){var v=$(id).value;return v?new Date(v+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'';};
    var rep=function(){
      var o=$('rpOut'), v={}, any=false; o.innerHTML='';
      document.querySelectorAll('#rpFields input').forEach(function(n){var t=n.value.replace(/[, ]/g,'').replace(/%$/,'');v[n.id.slice(2)]=t!==''&&isFinite(t)?+t:null;});
      o.appendChild(el('h2',$('rpName').value.trim()||'Your business'));
      o.appendChild(el('p',[day('rpA'),day('rpB')].filter(Boolean).join(' to '),'wh'));
      S.forEach(function(s){
        var r=[]; s[1].forEach(function(f){var x=v[f[0]];if(x!=null)r.push([f[1],f[2]==='m'?cur(x):f[2]==='p'?num(x,1)+'%':num(x,f[0]==='sp'?1:0)]);});
        if(!r.length)return; (s[2]||[]).forEach(function(f){var x=f[1](v);if(x)r.push([f[0],x]);}); any=true;
        var b=el('section'), d=el('dl'); b.appendChild(el('h3',s[0])); r.forEach(function(p){var w=el('div');w.appendChild(el('dt',p[0]));w.appendChild(el('dd',p[1]));d.appendChild(w);}); b.appendChild(d); o.appendChild(b);
      });
      [['rpWin','What went well'],['rpNext','What happens next']].forEach(function(t){var L=$(t[0]).value.split('\n').map(function(x){return x.trim();}).filter(Boolean);if(!L.length)return;any=true;var b=el('section'),u=el('ul');b.appendChild(el('h3',t[1]));L.forEach(function(x){u.appendChild(el('li',x));});b.appendChild(u);o.appendChild(b);});
      if(!any)o.appendChild(el('p','Type a number and your report builds here.','ti'));
      if($('rpBy').value.trim())o.appendChild(el('p','Prepared by '+$('rpBy').value.trim(),'by'));
      $('rpDo').hidden=!any;
    };
    var t=new Date(), iso=function(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);};
    $('rpA').value=iso(new Date(t.getFullYear(),t.getMonth(),1)); $('rpB').value=iso(t);
    $('rpForm').addEventListener('input',rep); $('rpPrint').addEventListener('click',function(){window.print();}); rep();
  }
})();
