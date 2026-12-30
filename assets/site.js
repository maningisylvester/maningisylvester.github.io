(function(){
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(id){ return document.getElementById(id); };

  /* ── nav ── */
  var head = $('head'), navBtn = $('navBtn');
  function setNav(open){
    head.classList.toggle('open', open);
    navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    navBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  navBtn.addEventListener('click', function(){ setNav(!head.classList.contains('open')); });
  $('navPanel').addEventListener('click', function(e){ if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && head.classList.contains('open')){ setNav(false); navBtn.focus(); }
  });

  /* ── count-up on figures ── */
  function fmt(v,d){ return v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}); }
  function run(el){
    var to=parseFloat(el.dataset.to), d=+(el.dataset.dec||0), pre=el.dataset.pre||'', suf=el.dataset.suf||'', t0=null;
    (function frame(ts){
      if (t0 === null) t0 = ts;
      var p = Math.min((ts-t0)/1100,1), e = 1-Math.pow(1-p,3);
      el.textContent = pre + fmt(to*e,d) + suf;
      if (p < 1) requestAnimationFrame(frame);
    })(performance.now());
  }
  if (!reduce && 'IntersectionObserver' in window){
    var cio = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting){ run(en.target); cio.unobserve(en.target);} }); },{threshold:.45});
    document.querySelectorAll('[data-to]').forEach(function(f){ cio.observe(f); });
  }

  var GREETING = 'Hi Maningi';
  if ($('checkStart')) {
  /* ── 60-second visibility check ──
     Client-side only. Nothing leaves the page unless the owner taps the
     WhatsApp button, and nothing is stored. Questions are equal weight;
     "not sure" scores zero, because an owner who cannot see a channel is
     not using it. Gaps are ranked by booking impact (rank, lower = bigger). */
  
  var Q = [
    {q:'Are your opening hours, phone number and address identical on Google, Instagram and your website?', gap:'Contact details differ across Google, Instagram and your site', rank:4},
    {q:'Have you claimed your Google Business Profile, with photos from the last 12 months?', gap:'Google Business Profile unclaimed or photos out of date', rank:3},
    {q:'Have you claimed and do you manage your TripAdvisor and OTA listings yourself?', gap:'TripAdvisor and OTA listings not claimed or managed', rank:10},
    {q:'Do you have 50 or more Google reviews?', gap:'Fewer than 50 Google reviews', rank:7},
    {q:'Do you reply to your reviews, good and bad?', gap:'Reviews go unanswered', rank:8},
    {q:'Can a guest reach your direct booking link in one tap on their phone?', gap:'No one-tap direct booking link on mobile', rank:1},
    {q:'Does your website load quickly on mobile data?', gap:'Website is slow on mobile data', rank:5},
    {q:'Does your website have a WhatsApp click-to-chat button?', gap:'No WhatsApp click-to-chat on your website', rank:6},
    {q:'Do you collect guest emails or phone numbers for repeat marketing?', gap:'Guest contacts not collected for repeat stays', rank:9},
    {q:'Do you track which bookings come from which marketing channel?', gap:'Booking conversions are not tracked', rank:2}
  ];
  var CHOICES = [['yes','Yes'],['no','No'],['unsure','Not sure']];
  var BANDS = [{min:8,label:'Solid'},{min:5,label:'Getting there'},{min:0,label:'Likely leaking bookings'}];

  var answers = new Array(Q.length), idx = 0;
  var startBtn=$('checkStart'), stepper=$('stepper'), host=$('qHost'), back=$('stepBack'),
      result=$('result'), gauge=$('gauge'), gFill=$('gaugeFill'), gNum=$('gaugeNum'), announce=$('announce');

  function score(){ return answers.filter(function(a){ return a === 'yes'; }).length; }
  /* Three explicit gauge states, so a number is never shown as a score
     before the owner has finished:
       idle      empty arc, a dash, "NOT STARTED"
       progress  arc fills with Yes answers so far, labelled "YES SO FAR"
       done      final score, labelled "OUT OF 10" */
  function setGauge(state, n){
    n = state === 'idle' ? 0 : Math.max(0, Math.min(10, n|0));
    gFill.setAttribute('stroke-dashoffset', String(100 - n*10));
    /* A zero-length dash with a round cap still paints a dot, so hide the fill outright at zero. */
    gFill.style.visibility = n === 0 ? 'hidden' : 'visible';
    gNum.textContent = state === 'idle' ? '\u2013' : String(n);
    $('gaugeOf').textContent = state === 'idle' ? 'NOT STARTED' : state === 'progress' ? 'YES SO FAR' : 'OUT OF 10';
    $('gaugeLabel').textContent = state === 'idle' ? 'Score gauge: not started'
      : state === 'progress' ? 'Score gauge: ' + n + ' yes answers so far' : 'Score gauge: ' + n + ' out of 10';
  }
  setGauge('idle');

  function renderQ(){
    var item = Q[idx];
    host.innerHTML = '';
    var fs = document.createElement('fieldset'); fs.className = 'q-set';
    var lg = document.createElement('legend'); lg.id = 'qLegend'; lg.textContent = item.q; fs.appendChild(lg);
    var wrap = document.createElement('div'); wrap.className = 'choices';
    CHOICES.forEach(function(c){
      var lab = document.createElement('label'); lab.className = 'choice';
      var inp = document.createElement('input'); inp.type='radio'; inp.name='q'+idx; inp.value=c[0];
      if (answers[idx] === c[0]) inp.checked = true;
      var sp = document.createElement('span'); sp.textContent = c[1];
      lab.appendChild(inp); lab.appendChild(sp); wrap.appendChild(lab);
      inp.addEventListener('change', function(){ choose(c[0]); });
    });
    fs.appendChild(wrap); host.appendChild(fs);
    $('stepCount').textContent = 'Question ' + (idx+1) + ' of ' + Q.length;
    $('stepBar').style.width = (idx/Q.length*100) + '%';
    back.disabled = idx === 0;
    $('stepNext').disabled = !answers[idx];
    $('stepNext').textContent = idx === Q.length-1 ? 'See my result' : 'Next';
  }
  /* Auto-advance on tap. Arrow keys also change a radio selection, so an
     answer chosen by arrow key is recorded but does not advance; the
     keyboard user commits with Enter, Space or the Next button. */
  var advTimer = null, viaArrow = false;
  host.addEventListener('keydown', function(e){
    viaArrow = /^Arrow/.test(e.key);
    if ((e.key === 'Enter') && e.target.name && answers[idx]){ e.preventDefault(); advance(); }
  });
  host.addEventListener('pointerdown', function(){ viaArrow = false; });
  function advance(){
    clearTimeout(advTimer);
    if (idx < Q.length-1){ idx++; renderQ(); focusFirst(); } else { finish(); }
  }
  function choose(v){
    answers[idx] = v; setGauge('progress', score()); $('stepNext').disabled = false;
    if (viaArrow) return;
    clearTimeout(advTimer);
    advTimer = setTimeout(advance, reduce ? 0 : 280);
  }
  function focusFirst(){
    var sel = host.querySelector('input:checked') || host.querySelector('input');
    if (sel) sel.focus({preventScroll:true});
  }
  function bandFor(n){ for (var i=0;i<BANDS.length;i++) if (n >= BANDS[i].min) return BANDS[i].label; }
  function topGaps(){
    var g = [];
    Q.forEach(function(item,i){ if (answers[i] !== 'yes') g.push({t:item.gap, unsure:answers[i]==='unsure', rank:item.rank}); });
    g.sort(function(a,b){ return (a.unsure - b.unsure) || (a.rank - b.rank); });
    return g.slice(0,3);
  }
  function waHref(){
    var n = score(), band = bandFor(n), gaps = topGaps(), hotel = $('hotelName').value.trim();
    var msg = GREETING + ', I did your 60-second visibility check' + (hotel ? ' for ' + hotel : '') + '. ' +
              'My score: ' + n + '/10 (' + band + ').' +
              (gaps.length ? ' Top gaps: ' + gaps.map(function(x){ return x.t; }).join('; ') + '.' : '') +
              ' Can we talk about fixing them?';
    return 'https://wa.me/254702256764?text=' + encodeURIComponent(msg);
  }
  function finish(){
    var n = score(), band = bandFor(n), gaps = topGaps();
    stepper.hidden = true; result.hidden = false; setGauge('done', n);
    $('stepBar').style.width = '100%';
    var b = $('resultBand'); b.textContent = n + '/10 · ' + band; b.className = 'result-band' + (n < 5 ? ' low' : '');
    var ul = $('gaps'); ul.innerHTML = '';
    $('gapsTitle').hidden = !gaps.length;
    gaps.forEach(function(x){
      var li = document.createElement('li');
      li.appendChild(document.createTextNode(x.t));
      if (x.unsure){ var em=document.createElement('em'); em.textContent=' (you were not sure)'; li.appendChild(em); }
      ul.appendChild(li);
    });
    if (!gaps.length){ var li=document.createElement('li'); li.textContent='No gaps ticked. Worth confirming with a full audit.'; ul.appendChild(li); }
    $('resultWa').href = waHref();
    announce.textContent = 'Your score is ' + n + ' out of 10: ' + band + '.' + (gaps.length ? ' Biggest gaps: ' + gaps.map(function(x){return x.t;}).join('; ') + '.' : '');
    result.focus({preventScroll:true});
  }
  $('stepNext').addEventListener('click', function(){ if (answers[idx]) advance(); });
  $('hotelName').addEventListener('input', function(){ $('resultWa').href = waHref(); });
  back.addEventListener('click', function(){ if (idx > 0){ clearTimeout(advTimer); idx--; renderQ(); focusFirst(); } });
  $('retake').addEventListener('click', function(){
    answers = new Array(Q.length); idx = 0; setGauge('idle');
    result.hidden = true; stepper.hidden = false; renderQ(); focusFirst();
  });
  startBtn.addEventListener('click', function(){
    startBtn.hidden = true; startBtn.setAttribute('aria-expanded','true');
    stepper.hidden = false; setGauge('progress', score());
    renderQ(); focusFirst();
  });
  addEventListener('pageshow', function(e){
    if (e.persisted && stepper.hidden && result.hidden){ answers = new Array(Q.length); idx = 0; setGauge('idle'); }
  });
  /* JS is running: swap the plain WhatsApp fallback for the interactive check. */
  $('checkFallback').hidden = true; startBtn.hidden = false;


  }

  /* ── OTA commission calculator ──
     Client-side only; nothing is stored or sent until the owner taps
     WhatsApp. The maths is a pure function over percentages, accepting any
     shift even though the UI shows only 10, 20 and 30. Results are rounded to the
     cent internally to avoid floating-point dust, then to 1,000 for display. */
  function otaMaths(i){
    var r2 = function(x){ return Math.round(x * 100) / 100; };
    var annual = i.rooms * i.rate * i.occupancy * 365 / 100;
    var ota    = annual * i.otaShare / 100;
    return { annual: r2(annual), otaRevenue: r2(ota),
             paid: r2(ota * i.commission / 100), kept: r2(ota * i.shift * i.commission / 10000) };
  }
  window.otaMaths = otaMaths;   /* exposed for testing; reads nothing from the page */

  var calcForm = $('calcForm');
  if (calcForm){
    var CUR = 'USD', EXAMPLE_RATE = {KES:8000, USD:80}, rateTouched = false, edited = false, liveTimer = null;
    /* Until the visitor changes a figure, the numbers are ours, not theirs, so
       the result is worded as an example and the WhatsApp message carries no
       figures. Any edit flips this for good, even if the value is set back to
       the example, because by then the visitor has chosen it. */
    function markEdited(){ edited = true; $('calcExample').hidden = true; }
    var F = { rooms:$('cRooms'), rate:$('cRate'), occupancy:$('cOcc'), otaShare:$('cShare') };
    var money = function(v){ return (CUR === 'KES' ? 'KES ' : '$') + v.toLocaleString('en-US'); };
    var about = function(v){ var k = Math.round(v / 1000) * 1000; return (v > 0 && k === 0) ? 'less than ' + money(1000) : 'about ' + money(k); };

    /* Digits only, thousands separators as they type, caret kept in place. */
    function readField(el){
      var raw = el.value, min = +el.dataset.min, max = +el.dataset.max, hint = '', invalid = false;
      if (/[^\d,\s]/.test(raw)) hint = 'Numbers only.';
      var digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
      if (digits === ''){ hint = 'Enter a number.'; invalid = true; return {ok:false, hint:hint, invalid:invalid}; }
      var v = Math.min(+digits, 999999999);
      if (v > max){ v = max; hint = 'Maximum is ' + max.toLocaleString('en-US') + '.'; }
      else if (v < min){ hint = 'Minimum is ' + min.toLocaleString('en-US') + '.'; v = min; }
      /* The field is tidied as they type, so remember why: a stripped minus or
         letter, or a value cut back to the maximum, still gets explained. */
      if (!hint && el._why) hint = el._why;
      return {ok:true, value:v, digits:digits, hint:hint, invalid:invalid};
    }
    function reformat(el){
      var pos = el.selectionStart == null ? el.value.length : el.selectionStart,
          before = el.value.slice(0, pos).replace(/\D/g, '').length,
          digits = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
      if (digits && +digits > +el.dataset.max) digits = el.dataset.max;   /* clamp as they type */
      var out = digits ? (+digits).toLocaleString('en-US') : '';
      if (out === el.value) return;
      el.value = out;
      var i = 0, c = 0; while (i < out.length && c < Math.min(before, digits.length)){ if (/\d/.test(out[i])) c++; i++; }
      if (document.activeElement === el) el.setSelectionRange(i, i);
    }
    function setHint(el, r){
      var h = $(el.id + 'Hint'); h.textContent = r.hint || '';
      el.setAttribute('aria-invalid', r.invalid ? 'true' : 'false');
    }
    function shiftVal(){ var c = calcForm.querySelector('input[name="cShift"]:checked'); return c ? +c.value : 20; }

    function recalc(){
      var vals = {}, allOk = true;
      Object.keys(F).forEach(function(k){
        var r = readField(F[k]); setHint(F[k], r);
        if (r.ok) vals[k] = r.value; else allOk = false;
      });
      var comm = +$('cComm').value, shift = shiftVal();
      $('cCommOut').textContent = comm + '%';
      $('cComm').setAttribute('aria-valuetext', comm + ' percent');
      $('ringNum').textContent = shift + '%';
      var head = $('cHead'), second = $('cSecond'), base = $('ringBase'), kept = $('ringKept');
      if (!allOk){
        head.textContent = 'Add your figures above to see the result.';
        second.textContent = '';
        base.classList.add('zero'); kept.style.visibility = 'hidden';
        $('calcWa').href = 'https://wa.me/254702256764?text=' + encodeURIComponent(GREETING + ', I would like to work out what OTA commission costs my hotel each year.');
        announce2('Add your figures to see the result.');
        return;
      }
      var res = otaMaths({rooms:vals.rooms, rate:vals.rate, occupancy:vals.occupancy, otaShare:vals.otaShare, commission:comm, shift:shift});
      head.innerHTML = ''; second.innerHTML = '';
      var p1 = about(res.paid), p2 = about(res.kept);
      var cap = function(t){ return t.charAt(0).toUpperCase() + t.slice(1); };
      if (edited) head.append(cap(p1.split(/(?=KES|\$)/)[0]), mono(p1.replace(/^.*?(?=KES|\$)/, '')), ' a year in commission.');
      else head.append('Example: ' + p1.split(/(?=KES|\$)/)[0], mono(p1.replace(/^.*?(?=KES|\$)/, '')), ' a year in commission.');
      second.append('Move ' + shift + '% direct and keep ' + p2.split(/(?=KES|\$)/)[0], mono(p2.replace(/^.*?(?=KES|\$)/, '')), ' a year.');
      var zero = res.paid <= 0;
      base.classList.toggle('zero', zero);
      kept.style.visibility = zero ? 'hidden' : 'visible';
      kept.setAttribute('stroke-dashoffset', String(100 - shift));
      var hotel = $('calcHotel').value.trim();
      var msg = edited
        ? GREETING + ', I ran the commission calculator' + (hotel ? ' for ' + hotel : '') + '. ' +
          cap(p1) + ' a year goes to OTAs on ' + vals.rooms.toLocaleString('en-US') + (vals.rooms === 1 ? ' room' : ' rooms') +
          '. I would like to talk about moving some of that direct.'
        : GREETING + ", I tried the commission calculator and I'd like to talk about getting more direct bookings.";
      $('calcWa').href = 'https://wa.me/254702256764?text=' + encodeURIComponent(msg);
      announce2(head.textContent + ' ' + second.textContent);
    }
    function mono(t){ var s = document.createElement('span'); s.className = 'm'; s.textContent = t; return s; }
    /* The visible result updates instantly; the spoken version waits for a pause in typing. */
    function announce2(t){ clearTimeout(liveTimer); liveTimer = setTimeout(function(){ $('calcLive').textContent = t; }, 700); }

    Object.keys(F).forEach(function(k){
      F[k].addEventListener('input', function(){
        var el = F[k], raw = el.value, d = raw.replace(/\D/g, '');
        /* A reason persists for the rest of this edit, so typing "-5" (two
           keystrokes) still explains that the minus was dropped. */
        var why = /[^\d,\s]/.test(raw) ? 'Numbers only.'
                : (d && +d > +el.dataset.max) ? 'Maximum is ' + (+el.dataset.max).toLocaleString('en-US') + '.' : '';
        if (why) el._why = why;
        if (k === 'rate') rateTouched = true;
        markEdited(); reformat(el); recalc();
      });
      F[k].addEventListener('focus', function(){ F[k]._why = ''; });
      F[k].addEventListener('blur', function(){
        var r = readField(F[k]);
        if (r.ok){ F[k].value = r.value.toLocaleString('en-US'); recalc(); }
      });
    });
    $('cComm').addEventListener('input', function(){ markEdited(); recalc(); });
    calcForm.querySelectorAll('input[name="cShift"]').forEach(function(x){ x.addEventListener('change', function(){ markEdited(); recalc(); }); });
    $('calcHotel').addEventListener('input', recalc);
    calcForm.addEventListener('submit', function(e){ e.preventDefault(); });
    /* The calculator's own KES/USD selector. Switching never converts and never
       counts as an edit: only an untouched example rate is swapped. */
    calcForm.querySelectorAll('input[name="cCur"]').forEach(function(x){
      x.addEventListener('change', function(){ if (x.checked) setCalcCur(x.value); });
    });
    function setCalcCur(cur){
      CUR = cur;
      document.querySelectorAll('[data-calc-cur]').forEach(function(el){ el.textContent = CUR; });
      /* No conversion: the maths works in any currency. Only an untouched example rate is swapped. */
      if (!rateTouched) F.rate.value = EXAMPLE_RATE[CUR].toLocaleString('en-US');
      recalc();
    }
    $('calcFallback').hidden = true; calcForm.hidden = false;
    recalc();
  }

  /* ── sticky mobile bar ──
     Yields to (1) any other WhatsApp CTA on screen, so two never compete,
     and (2) a proof figure, or the open check, reaching into the bar's strip,
     so a screenshot, its caption or the check's controls are never covered. */
  var sticky = $('sticky');
  if (sticky && 'IntersectionObserver' in window){
    var BAR_ZONE = 170, onScreen = 0, ticking = false,
        proofs = [].slice.call(document.querySelectorAll('.proof, .readout, #stepper, #result, #calcForm'));
    function proofInZone(){
      var vh = innerHeight;
      for (var i=0;i<proofs.length;i++){ var r=proofs[i].getBoundingClientRect(); if (r.height && r.bottom > vh-BAR_ZONE && r.top < vh) return true; }
      return false;
    }
    function update(){ sticky.classList.toggle('show', onScreen === 0 && !proofInZone()); }
    function schedule(){ if (ticking) return; ticking = true; requestAnimationFrame(function(){ ticking=false; update(); }); }
    var ctaIO = new IntersectionObserver(function(es){
      es.forEach(function(en){ var was=en.target.__v?1:0, now=en.isIntersecting?1:0; if (was!==now){ en.target.__v=!!now; onScreen += now-was; } });
      update();
    }, {rootMargin:'-56px 0px 0px 0px'});
    /* The check's own CTAs live inside it; observe them too so the bar
       never doubles a visible check button. */
    [].slice.call(document.querySelectorAll('a[href*="wa.me"], a[href*="zohobookings"], #checkStart'))
      .filter(function(a){ return !sticky.contains(a); })
      .forEach(function(a){ ctaIO.observe(a); });
    addEventListener('scroll', schedule, {passive:true});
    addEventListener('resize', schedule);
    update();
  }
})();

/* Results count up once when they come into view. The real figure is in the
   HTML, so it shows without JavaScript and with reduced motion. */
(function(){
  var els=document.querySelectorAll('[data-count]');
  if(!els.length||!window.IntersectionObserver||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var io=new IntersectionObserver(function(list){list.forEach(function(e){
    if(!e.isIntersecting)return; io.unobserve(e.target);
    var el=e.target,end=+el.dataset.count,dec=(el.dataset.count.split('.')[1]||'').length,
        pre=el.dataset.pre||'',suf=el.dataset.suf||'',t0=null;
    requestAnimationFrame(function step(t){t0=t0||t;var k=Math.min((t-t0)/1100,1);
      el.textContent=pre+(end*(1-Math.pow(1-k,3))).toFixed(dec)+suf;
      if(k<1)requestAnimationFrame(step);});
  });},{threshold:.6});
  els.forEach(function(el){io.observe(el);});
})();

/* Google Analytics 4. Nothing loads until GA_ID holds a real Measurement ID.
   Only the live domain is counted, so previews do not add visits. */
(function(){
  var GA_ID='G-M06HX6D1C0';
  if(!/^G-[A-Z0-9]+$/.test(GA_ID)||!/(^|\.)maningisylvester\.com$/.test(location.hostname))return;
  /* Analytics only loads after the visitor chooses OK. */
  var KEY='cookies',on=false,bar;
  function read(){try{return localStorage.getItem(KEY);}catch(e){return null;}}
  function save(v){try{localStorage.setItem(KEY,v);}catch(e){}}
  function gtag(){dataLayer.push(arguments);}
  function start(){
    window['ga-disable-'+GA_ID]=false; if(on)return; on=true;
    window.dataLayer=window.dataLayer||[]; window.gtag=gtag;
    var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;document.head.appendChild(s);
    gtag('js',new Date());gtag('config',GA_ID);
  }
  function stop(){
    window['ga-disable-'+GA_ID]=true;
    document.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();
      if(/^_ga/.test(n))['',';domain=.maningisylvester.com'].forEach(function(d){document.cookie=n+'=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'+d;});});
  }
  function close(v){save(v);if(v==='yes')start();else stop();bar.remove();bar=null;document.body.classList.remove('has-cookies');}
  function ask(focus){
    if(bar)return; bar=document.createElement('div'); bar.className='cookies'; bar.setAttribute('role','region'); bar.setAttribute('aria-label','Cookies');
    bar.innerHTML='<p>This website uses cookies. <a href="/privacy/">Info</a></p><div><button type="button" class="btn">No thanks</button><button type="button" class="btn btn-ember">OK</button></div>';
    var b=bar.querySelectorAll('button'); b[0].addEventListener('click',function(){close('no');}); b[1].addEventListener('click',function(){close('yes');});
    document.body.appendChild(bar); document.body.classList.add('has-cookies'); if(focus)b[0].focus();
  }
  document.querySelectorAll('[data-cookies]').forEach(function(x){x.addEventListener('click',function(){ask(true);});});
  var v=read(); if(v==='yes')start(); else if(v!=='no')ask();
  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('a,button'); if(!t||!on)return;
    if(t.id==='checkStart')gtag('event','check_start');
    var h=t.getAttribute('href')||'';
    if(h.indexOf('wa.me/')>-1){
      gtag('event',t.id==='calcWa'?'calculator_enquiry':t.id==='resultWa'?'check_result_sent':'whatsapp_click',
        {link_text:(t.textContent||'').trim().slice(0,60),page_path:location.pathname});
    }else if(h.indexOf('zohobookings.com')>-1){
      gtag('event','booking_click',{link_text:(t.textContent||'').trim().slice(0,60),page_path:location.pathname});
    }else if(h.indexOf('mailto:')===0)gtag('event','email_click');
  },true);
})();

/* Design rows: arrows and a counter, shown only when a row has more to scroll to. */
(function(){
  var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.strip').forEach(function(strip){
    var items=[].slice.call(strip.children); if(items.length<2)return;
    var bar=document.createElement('div'); bar.className='strip-nav';
    function btn(label,d){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
      b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';return b;}
    var prev=btn('Previous design','M15 5l-7 7 7 7'),next=btn('Next design','M9 5l7 7-7 7'),n=document.createElement('span');
    n.setAttribute('aria-live','polite'); bar.append(prev,n,next); strip.after(bar);
    function pos(i){return items[i].offsetLeft-items[0].offsetLeft;}
    function max(){return strip.scrollWidth-strip.clientWidth;}
    function cur(){var x=strip.scrollLeft,b=0;if(x>=max()-4)return items.length-1;
      items.forEach(function(_,i){if(Math.abs(pos(i)-x)<Math.abs(pos(b)-x))b=i;});return b;}
    function draw(){bar.hidden=max()<8;var i=cur(),t=(i+1)+' of '+items.length;if(n.textContent!==t)n.textContent=t;
      prev.disabled=strip.scrollLeft<4;next.disabled=strip.scrollLeft>=max()-4;}
    function go(step){var x=strip.scrollLeft,t=null;
      if(step>0){for(var i=0;i<items.length;i++)if(pos(i)>x+4){t=pos(i);break;}}
      else{for(var j=items.length-1;j>=0;j--)if(pos(j)<x-4){t=pos(j);break;}}
      if(t!==null)strip.scrollTo({left:t,behavior:calm?'auto':'smooth'});}
    prev.onclick=function(){go(-1);}; next.onclick=function(){go(1);};
    var q; strip.addEventListener('scroll',function(){cancelAnimationFrame(q);q=requestAnimationFrame(draw);},{passive:true});
    addEventListener('resize',draw); items.forEach(function(a){var m=a.querySelector('img');if(m&&!m.complete)m.addEventListener('load',draw);}); draw();
  });
})();

/* Knowledge hub: search and topics. */
(function(){
  var q=document.getElementById('hubQ'); if(!q)return;
  var tabs=[].slice.call(document.querySelectorAll('.hub-topics button')),none=document.getElementById('hubNone'),topic='';
  function run(){
    var w=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean),any=0,on=!!(w.length||topic);
    document.querySelectorAll('[data-hub]').forEach(function(sec){
      var n=0,words=sec.id==='words';
      sec.querySelectorAll('li,details').forEach(function(el){
        var t=(el.textContent+' '+(el.dataset.topic||'')).toLowerCase();
        var ok=w.every(function(x){return t.indexOf(x)>-1;})&&(!topic||(!words&&el.dataset.topic.split(',').indexOf(topic)>-1));
        el.hidden=!ok; if(words)el.open=ok&&w.length>0; if(ok)n++;
      });
      sec.hidden=!n; any+=n; sec.classList.toggle('few',on); var ul=sec.querySelector('ul'); if(ul)ul.classList.toggle('few',on);
    });
    none.hidden=any>0;
  }
  q.addEventListener('input',run);
  tabs.forEach(function(b){b.addEventListener('click',function(){topic=b.dataset.t;tabs.forEach(function(x){x.setAttribute('aria-pressed',x===b);});run();});});
})();

/* Darasa Digital waiting list: saves to a Google Form. data-form holds the form id, data-f on each field its entry number. */
(function(){
  var f=document.getElementById('acForm'); if(!f) return;
  var m=document.getElementById('acMsg'),b=f.querySelector('button'),sel=document.getElementById('acCourse');
  document.querySelectorAll('[data-course]').forEach(function(a){a.addEventListener('click',function(){sel.value=a.getAttribute('data-course');});});
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var d=new URLSearchParams();
    f.querySelectorAll('[data-f]').forEach(function(i){d.append('entry.'+i.getAttribute('data-f'),i.value.trim());});
    b.disabled=true; b.textContent='Sending';
    fetch('https://docs.google.com/forms/d/e/'+f.getAttribute('data-form')+'/formResponse',{method:'POST',mode:'no-cors',body:d}).then(function(){
      if(typeof gtag==='function') gtag('event','waiting_list_signup',{course:sel.value});
      f.innerHTML='<p class="ac-done" role="status" tabindex="-1">You\u2019re on the list. We\u2019ll email you the dates.</p>'; f.firstChild.focus({preventScroll:true}); document.getElementById('join').scrollIntoView();
    }).catch(function(){
      b.disabled=false; b.textContent='Join the waiting list';
      m.textContent='That didn\u2019t send. Check your internet and try again, or message us on WhatsApp.';
    });
  });
})();

/* Home growth chart: the orange part grows once, when it comes into view. */
(function(){
  var g=document.getElementById('grow'); if(!g||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  g.classList.add('wait');
  var o=new IntersectionObserver(function(e){if(e[0].isIntersecting){g.classList.remove('wait');o.disconnect();}},{threshold:.4}); o.observe(g);
})();
