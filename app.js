(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const modal=$('settings');
  const history=[];
  const wells = [...document.querySelectorAll('.well')];
  const fx = createShowEffects($('celebration'));
  const key = 'vong-quay-trung-thuong:v1';
  const customized = value => Draw.digits(value).some(n=>n!==null);
  const allNumbers = s => s.prizes.flatMap(p => p.winners);
  const initial = () => ({
    min: 1, max: 250, duration: 5, active: 0, preset: [],
    sound: true, image: '', revision: 0,
    prizes: ['Giải Khuyến khích','Giải Ba','Giải Nhì','Giải Nhất','Giải Đặc biệt']
      .map((name,i) => ({name, count: [5,3,2,1,1][i], winners: []}))
  });
  let busy = false, resultTimer, noticeTimer, draft, draftSelection, reading = false;
  function notify(message) {
    $('notice').textContent = message;
    $('notice').hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => $('notice').hidden = true, 5400);
  }
  function upgrade(data) {
    // Map older one-turn overrides onto their intended turn before allowing
    // the operator to choose a different award.
    const next=Draw.next(data.prizes);
    if(next>=0 && customized(data.locks) && Draw.scheduled(data)===null){
      const p=data.prizes[next];
      p.plan ??= [];
      while(p.plan.length<=p.winners.length)p.plan.push(null);
      p.plan[p.winners.length]=data.locks;
    }
    if(!Number.isInteger(data.active) || data.active< -1 || data.active>=data.prizes.length){
      const last=data.prizes.findIndex(p=>p.winners.includes(data.last));
      data.active=last>=0 ? last : Math.max(0,next);
    }
    delete data.locks;
    delete data.last;
    return data;
  }
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data && !Draw.validate(data) && [3,5,8,10].includes(data.duration)
        && Array.isArray(data.preset) && typeof data.image === 'string') return upgrade(data);
    } catch {
      notify('Trình duyệt không cho phép đọc kết quả đã lưu.');
    }
    return null;
  }
  let state = load() || initial();
  function save() {
    state.revision = Date.now();
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      notify('Không thể lưu trên trình duyệt. Hãy tải kết quả CSV trước khi đóng trang.');
    }
  }
  function refresh() {
    const latest = load();
    if (!latest || latest.revision <= state.revision) return false;
    state = latest;
    history.length=0;
    clearTimeout(resultTimer);
    render();
    if ($('settings').open) $('settings').close();
    return true;
  }
  addEventListener('storage', e => {
    if (e.key === key && !busy) refresh();
  });

  function iconToggle(id, alt, title) {
    $(id).classList.toggle('alt',alt);
    $(id).title = title;
    $(id).setAttribute('aria-label',title);
  }
  function soundButton() {
    iconToggle('sound', !state.sound, state.sound ? 'Tắt âm thanh' : 'Bật âm thanh');
  }
  $('sound').onclick = () => {
    state.sound = !state.sound;
    fx.setSound(state.sound);
    soundButton();
    if(!busy) save();
  };
  async function toggleFull() {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { notify('Không thể chuyển sang toàn màn hình trên trình duyệt này.'); }
  }
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').onclick = toggleFull;
  // A pointer click on a tool must not take over Space on the stage.
  document.querySelector('.tools').addEventListener('click',e=>{
    if(e.detail) e.target.closest('button')?.blur();
  });
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement;
    iconToggle('fullscreen',full,full ? 'Thoát toàn màn hình' : 'Toàn màn hình');
  });

  function showNumber(n) {
    const digits = Draw.format(n ?? 0);
    wells.forEach((well,i) => {
      well.firstElementChild.replaceChildren(document.createElement('span'));
      well.firstElementChild.firstElementChild.textContent = digits[i];
      well.firstElementChild.style.transform = '';
    });
    $('number').textContent = digits;
  }
  function drawIndex() {
    const {active,prizes}=state;
    for(let offset=0;offset<prizes.length;offset++){
      const i=(Math.max(0,active)+offset)%prizes.length;
      if(prizes[i].winners.length<prizes[i].count)return i;
    }
    return -1;
  }
  function stage(){
    const p=state.prizes[state.active];
    const total=p?.winners.length;
    const done=drawIndex()<0;
    $('prizeName').textContent=p?.name ?? '';
    $('turn').textContent=!p ? '' : total===p.count ? 'Đã trao '+total+'/'+p.count : 'Lượt '+(total+1)+'/'+p.count;
    $('spin').disabled=done || busy;
    $('spin').classList.toggle('done',done);
    $('spin').querySelector('span').textContent=busy?'Đang quay':done?'Đã hoàn tất':total?'Quay tiếp':'Quay ngay';
    $('reset').disabled=busy || (p ? !total : !allNumbers(state).length);
    const label=p?'Xóa lượt gần nhất của '+p.name:'Xóa tất cả kết quả';
    $('reset').setAttribute('aria-label',label);
    $('reset').title=label+' (R)';
    $('demo').hidden=!state.preset.length && !state.prizes.some(prize=>prize.plan?.some(customized));
    [...$('board').children].forEach((el,k)=>{
      el.classList.toggle('current',k===state.active);
      el.setAttribute('aria-pressed',String(k===state.active));
      el.disabled=busy;
    });
  }
  function selectAward(index){
    if(busy || modal.open || refresh())return;
    clearTimeout(resultTimer);
    fx.cancel();
    state.active=index;
    showNumber(state.prizes[index]?.winners.at(-1));
    stage();
  }
  function cycleAward(step){
    const count=state.prizes.length;
    const start=state.active<0 && step<0 ? 0 : state.active;
    selectAward((start+step+count)%count);
    $('board').children[state.active]?.scrollIntoView({block:'nearest',inline:'nearest'});
    if(document.activeElement.closest('button'))document.activeElement.blur();
  }
  document.addEventListener('click',e=>{
    if(!e.target.closest('button,dialog,.tools') && state.active!==-1)selectAward(-1);
  });
  function updateBoard(fresh = null) {
    const board = $('board');
    board.replaceChildren();
    const count = state.prizes.length;
    board.style.setProperty('--columns', Math.ceil(count / Math.ceil(count/5)));
    state.prizes.forEach((p,i)=>{
      const panel = document.createElement('button');
      panel.type='button';
      panel.className='award';
      panel.onclick=e=>{
        if(e.detail) panel.blur();
        selectAward(i);
      };
      panel.innerHTML = awardIcon(count-i-1,i,p.name);
      const title = document.createElement('span');
      title.className='award-name';
      title.textContent = p.name;
      const nums = document.createElement('span');
      nums.className = 'winners';
      if(!p.winners.length){
        const blank = document.createElement('span');
        blank.className = 'empty';
        blank.textContent = '– – –';
        blank.setAttribute('aria-label','Chưa có kết quả');
        nums.append(blank);
      }
      for (const n of p.winners) {
        const s = document.createElement('span');
        s.textContent = Draw.format(n);
        if(n===fresh) s.classList.add('new');
        nums.append(s);
      }
      panel.title = p.name + ' · Đã trao ' + p.winners.length + '/' + p.count;
      panel.append(title,nums);
      board.append(panel);
    });
  }
  function imageStyle(el, data) {
    el.style.backgroundImage = data.startsWith('data:image/') ? 'url("'+data+'")' : '';
  }
  function render() {
    imageStyle($('backdrop'),state.image);
    $('backdrop').classList.toggle('custom',!!state.image);
    showNumber(state.prizes[state.active]?.winners.at(-1));
    updateBoard();
    stage();
    soundButton();
  }

  // A short continuous strip wraps at every tenth digit. Its position is derived
  // from elapsed time, so even an interrupted frame cannot change the winner.
  function roll(well,index,digit,duration,started) {
    const strip = well.firstElementChild;
    const from = Number(strip.firstElementChild.textContent);
    const to = Number(digit);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = Math.max(1,Math.round(duration / [720,650,580][index]))*10 + (10+to-from)%10;
    const easeIn = 150, easeOut = Math.min(duration*.5,1350);
    const distance = duration - easeIn/2 - easeOut/2;
    const sequence = Array.from({length:11},(_,k)=>{
      const item = document.createElement('span');
      item.textContent = (from+k)%10;
      return item;
    });
    strip.replaceChildren(...sequence);
    well.classList.remove('landed');
    well.classList.add('moving');
    return new Promise(resolve=>{
      function drawFrame(now) {
        const t = Math.max(now-started,0);
        if(t>=duration) {
          const stop = sequence[(to-from+10)%10];
          strip.replaceChildren(stop);
          strip.style.transform = '';
          well.classList.remove('moving');
          well.classList.add('landed');
          if(!reduce && strip.animate) strip.animate(
            [{transform:'translateY(0)'},{transform:'translateY(-2.8%)'},{transform:'translateY(0)'}],
            {duration:170,easing:'ease-out'});
          fx.stopReel(index);
          resolve();
          return;
        }
        if(!reduce) {
          let travelled = t-easeIn/2;
          if(t<easeIn) travelled=t*t/(2*easeIn);
          if(t>duration-easeOut) travelled=distance-(duration-t)**2/(2*easeOut);
          const fraction = (steps*travelled/distance)%10;
          strip.style.transform = 'translate3d(0,'+(-100*fraction)+'%,0)';
        }
        requestAnimationFrame(drawFrame);
      }
      requestAnimationFrame(drawFrame);
    });
  }

  async function spin() {
    if (busy || modal.open || refresh()) return;
    const index = drawIndex();
    if (index<0) return;
    const candidates=Draw.candidates(state,index);
    const n=Draw.pick(candidates);
    if(n===null) return;
    const prize = state.prizes[index];
    clearTimeout(resultTimer);
    history.length=0;
    busy = true;
    state.active=index;
    stage();
    $('machine').classList.add('rolling');
    fx.setSound(state.sound);
    fx.start();
    // Reserve before animation so closing or refreshing cannot redraw this turn.
    if(customized(Draw.scheduled(state,index))) state.preset.push(n);
    prize.winners.push(n);
    save();
    const digits=Draw.format(n);
    const start=performance.now();
    await Promise.all(wells.map((well,i) => roll(well,i,digits[i],state.duration*[560,780,1000][i],start)));
    $('machine').classList.remove('rolling');
    busy=false;
    if(refresh()) { fx.cancel();return; }
    save();
    $('number').textContent = digits;
    updateBoard(n);
    stage();
    $('prizeName').textContent = 'Chúc mừng '+digits+' · '+prize.name;
    $('turn').textContent = '';
    fx.celebrate();
    // Keep this award selected until the next spin or an explicit click.
    resultTimer=setTimeout(stage,4200);
  }
  $('spin').onclick = spin;
  const choices=document.createElement('select');
  choices.add(new Option('Ngẫu nhiên',''));
  for(let n=0;n<=9;n++)choices.add(new Option(n,n));
  const places=['Hàng trăm','Hàng chục','Hàng đơn vị'];
  function error(text) { $('error').textContent=text; }
  function summary() {
    const total=[...$('tiers').querySelectorAll('input[type=number]')].reduce((a,b)=>a+(b.valueAsNumber||0),0);
    $('summary').textContent = $('tiers').childElementCount+' hạng · '+total+' lượt';
    $('download').disabled = !allNumbers(state).length;
    $('original').disabled = !draft.image;
    [...$('tiers').children].forEach((row,i)=>{
      const [name,count,remove]=row.children;
      name.setAttribute('aria-label','Tên giải '+(i+1));
      count.setAttribute('aria-label','Số lượng giải '+(i+1));
      remove.setAttribute('aria-label','Xóa hạng giải '+(i+1));
      remove.disabled=!!draft.prizes[i].winners.length || draft.prizes.length===1;
      remove.title=draft.prizes[i].winners.length ? 'Cần xóa kết quả trước khi bỏ giải này' : 'Xóa hạng giải';
    });
  }
  function renderSlots(row,p) {
    const slots=row.querySelector('.slots');
    const count=Number.isInteger(p.count) && p.count<=1000 ? p.count : 0;
    slots.replaceChildren();
    if(count<1 && !p.winners.length)return;
    const head=document.createElement('div');
    head.className='slot-heading';
    head.innerHTML='<span>Lượt</span><span>Hàng trăm</span><span>Hàng chục</span><span>Đơn vị</span>';
    slots.append(head);
    for(let i=0;i<Math.max(count,p.winners.length);i++){
      const line=document.createElement('div');
      line.className='slot-row';
      const turn=document.createElement('span');
      turn.textContent=i+1;
      line.append(turn);
      const mask=Draw.digits(p.winners[i] ?? p.plan[i]);
      places.forEach((place,k)=>{
        const select=choices.cloneNode(true);
        select.setAttribute('aria-label','Lượt '+(i+1)+' · '+place);
        select.disabled=i<p.winners.length;
        select.value=mask[k]??'';
        select.classList.toggle('chosen',mask[k]!==null);
        select.onchange=()=>{
          mask[k]=select.value===''?null:Number(select.value);
          select.classList.toggle('chosen',mask[k]!==null);
          while(p.plan.length<=i) p.plan.push(null);
          p.plan[i]=customized(mask) ? mask.slice() : null;
        };
        line.append(select);
      });
      slots.append(line);
    }
  }
  function rowFor(p) {
    const row=document.createElement('div');
    row.className='prize-row';
    p.plan ??= [];
    const name=document.createElement('input');
    name.type='text'; name.value=p.name; name.maxLength=36; name.placeholder='Tên giải';
    const count=document.createElement('input');
    count.type='number';count.min=1;count.max=1000;count.value=p.count;count.inputMode='numeric';
    const slots=document.createElement('div');
    slots.className='slots';
    slots.setAttribute('role','group');
    slots.setAttribute('aria-label',p.name || 'Giải mới');
    name.oninput=()=>slots.setAttribute('aria-label',name.value.trim() || 'Giải mới');
    count.oninput=()=>{p.count=count.valueAsNumber;renderSlots(row,p);};
    const remove=document.createElement('button');
    remove.type='button';remove.textContent='×';
    remove.onclick=()=>{
      draft.prizes.splice(draft.prizes.indexOf(p),1);
      row.remove();
      error('');summary();
    };
    row.append(name,count,remove,slots);
    renderSlots(row,p);
    $('tiers').append(row);
    return name;
  }
  function openSettings(){
    if (busy || modal.open) return;
    refresh();
    draft=JSON.parse(JSON.stringify(state));
    draftSelection=draft.prizes[state.active];
    $('minimum').value=Draw.format(state.min);
    $('maximum').value=Draw.format(state.max);
    $('duration').value=state.duration;
    $('tiers').replaceChildren();
    draft.prizes.forEach(rowFor);
    imageStyle($('preview'),draft.image);
    $('upload').value='';
    error('');summary();
    modal.showModal();
    modal.querySelector('.scroll-area').scrollTop=0;
  }
  $('form').oninput=()=>{error('');summary();};
  $('add').onclick=()=>{
    const p={name:'',count:1,winners:[]};
    draft.prizes.push(p);
    const input=rowFor(p);
    summary();input.focus();
  };
  function resetResults(undo=false){
    if(busy || modal.open || refresh())return;
    const {active,prizes}=state;
    if(undo){
      const saved=history.pop();
      if(!saved)return;
      state.active=saved.active;
      for(const [i,results] of saved.rows)prizes[i].winners.push(...results);
      state.preset.push(...saved.preset);
    } else {
      // An empty selected award is a no-op. Only explicit deselection clears all.
      const rows=[];
      if(active===-1){
        prizes.forEach((p,i)=>{if(p.winners.length)rows.push([i,p.winners.splice(0)]);});
      }else if(prizes[active].winners.length){
        rows.push([active,[prizes[active].winners.pop()]]);
      }
      if(!rows.length)return;
      const removed=new Set(rows.flatMap(([,results])=>results));
      history.push({active,rows,preset:state.preset.filter(n=>removed.has(n))});
      state.preset=state.preset.filter(n=>!removed.has(n));
    }
    clearTimeout(resultTimer);
    fx.cancel();
    save();render();
  }
  $('reset').onclick=()=>resetResults();
  $('original').onclick=()=>{
    draft.image='';$('upload').value='';imageStyle($('preview'),'');summary();
  };
  $('upload').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    const current=draft;
    reading=true;
    try {
      const image=await createImageBitmap(file);
      const scale=Math.min(1,1920/image.width,1200/image.height);
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(scale*image.width));
      canvas.height=Math.max(1,Math.round(scale*image.height));
      const ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      image.close();
      if(current===draft && modal.open) {
        draft.image=canvas.toDataURL('image/jpeg',.84);
        imageStyle($('preview'),draft.image);
        summary();error('');
      }
    } catch { error('Không đọc được hình. Hãy chọn ảnh JPG, PNG hoặc WebP.'); }
    finally { reading=false; }
  };
  $('form').onsubmit=e=>{
    e.preventDefault();
    if(reading)return error('Hãy đợi ảnh tải xong.');
    draft.min=$('minimum').valueAsNumber;
    draft.max=$('maximum').valueAsNumber;
    draft.duration=Number($('duration').value);
    [...$('tiers').children].forEach((row,i)=>{
      draft.prizes[i].name=row.children[0].value.trim();
      draft.prizes[i].count=row.children[1].valueAsNumber;
    });
    const prizes=draft.prizes.map(p=>({...p, plan:p.plan.slice(0,p.count)}));
    const msg=Draw.validate({...draft,prizes});
    if(msg)return error(msg);
    if(refresh())return;
    clearTimeout(resultTimer);
    fx.cancel();
    history.length=0;
    const active=draft.prizes.indexOf(draftSelection);
    state={...draft,prizes,active:draftSelection && active<0 ? Math.max(0,Draw.next(prizes)) : active};
    save();render();modal.close();
  };
  $('close').onclick=$('cancel').onclick=()=>modal.close();
  $('download').onclick=()=>{
    const rows=[['Giải thưởng','Lượt','Số trúng','Chế độ']];
    for(const p of state.prizes) {
      const name=/^[=+@-]/.test(p.name) ? "'"+p.name : p.name;
      p.winners.forEach((n,i)=>rows.push([name,i+1,Draw.format(n),state.preset.includes(n)?'Đặt trước':'Ngẫu nhiên']));
    }
    const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    a.download='ket-qua-vong-quay.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };

  document.addEventListener('keydown',e=>{
    if(e.key==='Tab' && !modal.open && !e.altKey && !e.ctrlKey && !e.meta){
      e.preventDefault();
      if(!busy && !e.repeat)cycleAward(e.shiftKey ? -1 : 1);
      return;
    }
    if(e.repeat) return;
    if(e.code==='KeyK' && e.shiftKey && (e.ctrlKey || e.meta)){
      e.preventDefault();
      if(modal.open)modal.close();
      else openSettings();
      return;
    }
    if(modal.open || e.altKey || e.shiftKey)return;
    if(e.ctrlKey || e.meta){
      if(e.code==='KeyZ'){e.preventDefault();resetResults(true);}
      return;
    }
    if(e.code==='KeyR'){e.preventDefault();resetResults();return;}
    if(e.code==='Escape'){selectAward(-1);return;}
    if(e.code==='Space' && !(e.target.closest('button') && e.target!==$('spin'))) {
      e.preventDefault();spin();
    }
    if(e.code==='KeyF' && document.fullscreenEnabled)toggleFull();
  });
  // Touch shortcut for a projector operated from a phone.
  let hold;
  $('headline').addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')hold=setTimeout(openSettings,1400);
  });
  for(const name of ['pointerup','pointercancel','pointerleave']) {
    $('headline').addEventListener(name,()=>clearTimeout(hold));
  }
  render();
})();
