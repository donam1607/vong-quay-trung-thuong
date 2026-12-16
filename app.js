(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const fields = [...document.querySelectorAll('#locks select')];
  const wells = [...document.querySelectorAll('.well')];
  const fx = createShowEffects($('celebration'));
  const key = 'vong-quay-trung-thuong:v1';
  const random = () => [null,null,null];
  const allNumbers = s => s.prizes.flatMap(p => p.winners);
  const initial = () => ({
    min: 1, max: 250, duration: 5, locks: random(), last: null, preset: [],
    sound: true, image: '', revision: 0,
    prizes: ['Giải Khuyến khích','Giải Ba','Giải Nhì','Giải Nhất','Giải Đặc biệt']
      .map((name,i) => ({name, count: [5,3,2,1,1][i], winners: []}))
  });
  let busy = false, resultTimer, noticeTimer, draft, reading = false;
  function notify(message) {
    $('notice').textContent = message;
    $('notice').hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => $('notice').hidden = true, 5400);
  }
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data && !Draw.validate(data) && [3,5,8,10].includes(data.duration)
        && Array.isArray(data.preset) && typeof data.image === 'string') return data;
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
    clearTimeout(resultTimer);
    render();
    if ($('settings').open) $('settings').close();
    if ($('restart').open) $('restart').close();
    notify('Đã đồng bộ thay đổi từ thẻ khác.');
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

  function makeBulb(x,y) {
    const b = document.createElement('i');
    b.className = 'bulb';
    b.style.left = x+'%';
    b.style.top = y+'%';
    document.querySelector('.rim').append(b);
  }
  for (let i=0; i<17; i++) {
    makeBulb(.6 + i*98.8/16,0);
    makeBulb(.6 + (16-i)*98.8/16,100);
  }
  for (let i=1; i<=6; i++) {
    makeBulb(0,i*100/7);
    makeBulb(100,(7-i)*100/7);
  }

  function fixedMode() { return Draw.scheduled(state) !== null || state.locks.some(n => n !== null); }
  function showNumber(n) {
    const digits = Draw.format(n ?? 0);
    wells.forEach((well,i) => {
      well.firstElementChild.replaceChildren(document.createElement('span'));
      well.firstElementChild.firstElementChild.textContent = digits[i];
      well.firstElementChild.style.transform = '';
    });
    $('number').textContent = digits;
  }
  function setNext() {
    const i = Draw.next(state.prizes);
    const prize = state.prizes[i];
    $('prizeName').textContent = prize?.name || 'Đã trao tất cả các giải';
    $('turn').textContent = prize ? 'Lượt '+(prize.winners.length+1)+'/'+prize.count : '';
    $('spin').disabled = !prize || busy;
    $('spin').classList.toggle('done', !prize);
    $('spin').querySelector('span').textContent = !prize ? 'Đã hoàn tất' : 'Quay ngay';
    const fixed = fixedMode();
    const reserved = state.prizes.some(p=>p.plan?.some((n,k)=>k>=p.winners.length && n!==null));
    $('mode').hidden = !prize || !(fixed || reserved);
    $('mode').textContent = fixed ? 'Chế độ đặt trước' : 'Có số dành riêng cho lượt sau';
    [...$('board').children].forEach((el,k)=>el.classList.toggle('current',k===i));
  }
  function updateBoard(active = Draw.next(state.prizes), fresh = null) {
    const board = $('board');
    board.replaceChildren();
    const count = state.prizes.length;
    board.style.setProperty('--columns', Math.ceil(count / Math.ceil(count/5)));
    state.prizes.forEach((p,i)=>{
      const panel = document.createElement('article');
      panel.className = 'award' + (active===i ? ' current' : '');
      // Badges are built exclusively from numeric ranks. Prize labels are plain text.
      panel.innerHTML = awardIcon(count-i-1,i);
      const title = document.createElement('h3');
      title.textContent = p.name;
      const nums = document.createElement('div');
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
        if(state.preset.includes(n)) {
          s.classList.add('fixed');
          s.title = 'Lượt có số đặt trước';
        }
        nums.append(s);
      }
      panel.title = p.name + ' · Đã trao ' + p.winners.length + '/' + p.count;
      panel.append(title,nums);
      board.append(panel);
    });
    $('noteFixed').hidden = !state.preset.length;
  }
  function imageStyle(el, data) {
    el.style.backgroundImage = data.startsWith('data:image/') ? 'url("'+data+'")' : '';
  }
  function render() {
    imageStyle($('backdrop'),state.image);
    $('backdrop').classList.toggle('custom',!!state.image);
    showNumber(state.last);
    updateBoard();
    setNext();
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
    if (busy || $('settings').open || $('restart').open || refresh()) return;
    const index = Draw.next(state.prizes);
    if (index<0) return;
    const candidates=Draw.candidates(state);
    const n=Draw.pick(candidates);
    if(n===null) return notify('Hãy mở cài đặt để chọn lại các ô số.');
    const prize = state.prizes[index];
    clearTimeout(resultTimer);
    busy = true;
    setNext();
    $('spin').querySelector('span').textContent = 'Đang quay';
    $('machine').classList.add('rolling');
    fx.setSound(state.sound);
    fx.start();
    // Reserve before animation so closing or refreshing cannot redraw this turn.
    if(fixedMode()) state.preset.push(n);
    state.locks = random();
    state.last = n;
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
    $('prizeName').textContent = 'Chúc mừng '+digits+' · '+prize.name;
    $('turn').textContent = '';
    $('mode').hidden = true;
    updateBoard(index,n);
    fx.celebrate();
    const done=Draw.next(state.prizes)===-1;
    $('spin').disabled = done;
    $('spin').classList.toggle('done',done);
    $('spin').querySelector('span').textContent = done ? 'Đã hoàn tất' : 'Quay tiếp';
    resultTimer=setTimeout(setNext,4200);
  }
  $('spin').onclick = spin;
  const modal=$('settings');
  const restart=$('restart');
  fields.forEach(select=>{
    select.add(new Option('Ngẫu nhiên',''));
    for(let n=0;n<=9;n++)select.add(new Option(n,n));
  });
  function error(text) { $('error').textContent=text; }
  function summary() {
    const total=[...$('tiers').querySelectorAll('input[type=number]')].reduce((a,b)=>a+(b.valueAsNumber||0),0);
    $('summary').textContent = $('tiers').childElementCount+' hạng · '+total+' lượt';
    const scheduled=Draw.scheduled(draft) !== null;
    const finished=Draw.next(draft.prizes) === -1;
    fields.forEach(s=>s.disabled=scheduled || finished);
    $('lockNote').hidden = !scheduled && !finished && fields.every(s=>!s.value);
    $('lockNote').textContent = finished ? 'Đã trao hết các giải.'
      : scheduled ? 'Lượt tiếp theo đã có số đặt trước. Xóa số ở lượt đó nếu muốn chọn từng chữ số.'
      : 'Các chữ số cố định chỉ áp dụng cho lượt tiếp theo. Màn hình sẽ hiện “Chế độ đặt trước”.';
    $('reset').disabled = !allNumbers(draft).length;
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
    for(let i=0;i<Math.max(count,p.winners.length);i++){
      const label=document.createElement('label');
      label.textContent='Lượt '+(i+1);
      const input=document.createElement('input');
      input.type='text';input.inputMode='numeric';input.maxLength=3;
      input.placeholder='– – –';input.autocomplete='off';
      input.disabled=i<p.winners.length;
      const value=p.winners[i] ?? p.plan[i];
      input.value=value==null ? '' : Number.isInteger(value) ? Draw.format(value) : value;
      input.title=input.disabled ? 'Đã trao' : 'Để trống để quay ngẫu nhiên';
      input.oninput=()=>{
        const v=input.value.trim();
        while(p.plan.length<=i) p.plan.push(null);
        p.plan[i]=v==='' ? null : /^\d{1,3}$/.test(v) ? Number(v) : v;
      };
      input.onblur=()=>{if(Number.isInteger(p.plan[i])) input.value=Draw.format(p.plan[i]);};
      label.append(input);
      slots.append(label);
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
    if (busy || modal.open || restart.open) return;
    refresh();
    draft=JSON.parse(JSON.stringify(state));
    $('minimum').value=Draw.format(state.min);
    $('maximum').value=Draw.format(state.max);
    $('duration').value=state.duration;
    $('tiers').replaceChildren();
    draft.prizes.forEach(rowFor);
    fields.forEach((el,i)=>el.value=state.locks[i]??'');
    imageStyle($('preview'),draft.image);
    $('resetInfo').hidden=true;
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
  function resetResults(target){
    target.prizes.forEach(p=>p.winners=[]);
    target.last=null;target.preset=[];target.locks=random();
  }
  function requestReset(){
    if(busy)return notify('Hãy đợi ba ô số dừng trước khi đặt lại.');
    if(refresh())return;
    if(!allNumbers(state).length)return notify('Chưa có kết quả để đặt lại.');
    restart.showModal();
  }
  $('reset').onclick=requestReset;
  $('keepResults').onclick=()=>restart.close();
  $('confirmReset').onclick=()=>{
    if(refresh())return;
    restart.close();
    if(modal.open) {
      resetResults(draft);
      draft.prizes.forEach((p,i)=>renderSlots($('tiers').children[i],p));
      fields.forEach(s=>s.value='');
      $('resetInfo').hidden=false;
      summary();error('');
      return;
    }
    clearTimeout(resultTimer);
    fx.cancel();
    resetResults(state);
    save();render();
    notify('Đã đặt lại kết quả. Cơ cấu giải và số đặt trước được giữ nguyên.');
  };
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
    draft.locks=fields.map(s=>s.disabled || s.value===''?null:Number(s.value));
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
    state={...draft,prizes};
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
    if(e.repeat || restart.open) return;
    if(e.code==='KeyK' && e.shiftKey && (e.ctrlKey || e.meta)){
      e.preventDefault();
      if(modal.open)modal.close();
      else if(busy)notify('Vui lòng đợi ba ô số dừng trước khi mở cài đặt.');
      else openSettings();
      return;
    }
    if(modal.open || e.ctrlKey || e.altKey || e.meta)return;
    if(e.code==='KeyR' && !e.shiftKey){e.preventDefault();requestReset();return;}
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
