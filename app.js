const $=i=>document.getElementById(i), noop=()=>{};
const L={vi:'Tiếng Việt',en:'English',zh:'中文',ja:'日本語',ko:'한국어',fr:'Français',de:'Deutsch',es:'Español',pt:'Português',it:'Italiano',ru:'Русский',th:'ไทย',id:'Bahasa Indonesia',hi:'हिन्दी',ar:'العربية',tr:'Türkçe',lo:'ລາວ',km:'ខ្មែរ'};
const NAME={vi:'tiếng Việt',en:'tiếng Anh',zh:'tiếng Trung',ja:'tiếng Nhật',ko:'tiếng Hàn',fr:'tiếng Pháp',de:'tiếng Đức',es:'tiếng Tây Ban Nha',pt:'tiếng Bồ Đào Nha',it:'tiếng Ý',ru:'tiếng Nga',th:'tiếng Thái',id:'tiếng Indonesia',hi:'tiếng Hindi',ar:'tiếng Ả Rập',tr:'tiếng Thổ Nhĩ Kỳ',lo:'tiếng Lào',km:'tiếng Khmer'};
const TAG={vi:'vi-VN',en:'en-US',zh:'zh-CN',ja:'ja-JP',ko:'ko-KR',fr:'fr-FR',de:'de-DE',es:'es-ES',pt:'pt-BR',it:'it-IT',ru:'ru-RU',th:'th-TH',id:'id-ID',hi:'hi-IN',ar:'ar-SA',tr:'tr-TR',lo:'lo-LA',km:'km-KH'};
const HI={vi:'Loa đang hoạt động. Bạn có nghe rõ không?',en:'The speaker is working. Can you hear me clearly?'};
// Khi con số nghe chưa chắc, app hỏi lại người vừa nói bằng tiếng của họ.
const ASK={vi:'Con số nghe chưa rõ. Xin nói lại.',en:'I did not catch the number clearly. Please say that again.',zh:'数字没有听清，请再说一遍。',ja:'数字がはっきり聞き取れませんでした。もう一度お願いします。',ko:'숫자를 잘 듣지 못했습니다. 다시 말씀해 주세요.',fr:"Je n'ai pas bien entendu le chiffre. Répétez, s'il vous plaît.",de:'Ich habe die Zahl nicht richtig verstanden. Bitte wiederholen Sie.',es:'No he oído bien el número. Repítalo, por favor.'};
const ASKT={vi:'Tên thuốc nghe chưa rõ. Xin nói lại.',en:'I did not catch the medicine name clearly. Please say it again.'};
const ICON={
  mic:'<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21"/></svg>',
  send:'<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  stop:'<svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor"/></svg>',none:''};
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1), phone=ios||/Android/i.test(navigator.userAgent);

// ---------- cài đặt ----------
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const cfg={a:'vi',b:'en',notes:'',slow:false,patient:false,live:true,tay:false};
try{Object.assign(cfg,JSON.parse(store.get('pd.cfg2')||'{}'))}catch{}
if(!L[cfg.a]||!L[cfg.b]||cfg.a===cfg.b)cfg.a='vi',cfg.b='en';
let khoa=store.get('pd.khoa')||''; // khóa Google của chủ máy, chỉ nằm trên máy này
const keep=()=>store.set('pd.cfg2',JSON.stringify(cfg));
for(const s of['a','b']){
  $(s).append(...Object.keys(L).map(c=>new Option(L[c],c)));$(s).value=cfg[s];
  $(s).onchange=()=>{const o=s==='a'?'b':'a',was=cfg[s];cfg[s]=$(s).value;if(cfg[s]===cfg[o]){cfg[o]=was;$(o).value=was}keep();draw();hang();dial()};
}
$('gear').onclick=()=>settings();
function settings(){$('notes').value=cfg.notes;for(const k of['slow','patient','live'])$(k).checked=cfg[k];liveNote();if(!$('set').open)$('set').showModal()}
$('ok').onclick=()=>$('set').close();
$('set').onclose=()=>{cfg.notes=$('notes').value.trim();for(const k of['slow','patient','live'])cfg[k]=$(k).checked;keep();hang();dial()};
const note=t=>{$('note').hidden=!t;$('note').firstElementChild.textContent=t||''};
$('note').lastElementChild.onclick=()=>note('');
$('try').onclick=async()=>{prime();$('set').close();if(on)stop();for(const c of[cfg.a,cfg.b])if(!await voiceOut(HI[c]||L[c],c,sayN))return note(noVoice(c));};

// ---------- hội thoại ----------
let turns=[], els=new Map();
function show(t){
  let e=els.get(t);if(!e){$('hello').hidden=true;e=document.createElement('button');e.className='turn';e.append(document.createElement('small'),document.createElement('b'),document.createElement('em'));e.onclick=()=>t.tam||again(t);els.set(t,e);$('log').append(e)}
  const[s,b,w]=e.children;w.hidden=!t.doubt&&!t.chua;w.textContent=t.doubt?unlike(t.doubt)+' Hãy nói lại. Bấm vào đây nếu vẫn muốn đọc câu này.':'Con số trong câu này chưa được nghe kiểm tra lần hai.';s.textContent=t.src;s.hidden=!t.src;b.textContent=t.err||t.out||(t.src?'':'…');b.hidden=!b.textContent;b.classList.toggle('long',b.textContent.length>120);
  e.classList.toggle('tam',!!t.tam);e.setAttribute('aria-label',t.err?`${t.err}`:`${t.out||t.src}. Bấm để nghe lại.`);$('log').scrollTop=1e9;
}
const unlike=({ten,v:[a,b]})=>{
  if(ten)return a?`Tên thuốc chưa chắc: ${a}${b?` hay ${b}`:''}?`:'Nghe tên thuốc chưa rõ.';
  if(!a||!b)return'Nghe con số chưa rõ.';const i=a.findIndex((v,k)=>v!==b[k]),k=i<0?a.length:i,f=x=>x===undefined?'không có số':String(x).replace('.',',');return`Con số chưa chắc: ${f(a[k])} hay ${f(b[k])}?`};
const drop=t=>{turns=turns.filter(x=>x!==t);els.get(t)?.remove();els.delete(t);if(!turns.length)$('hello').hidden=false};
$('copy').onclick=async()=>{
  const x=turns.filter(t=>t.out).map(t=>`${t.src}\n→ ${t.out}`).join('\n\n');if(!x)return note('Chưa có câu nào để chép.');
  try{await navigator.clipboard.writeText(x);const s=$('state').lastElementChild;s.textContent='Đã chép hội thoại';setTimeout(draw,1500)}catch{note('Trình duyệt không cho chép. Hãy chọn chữ rồi chép tay.')}
};

// ---------- trạng thái ----------
let tip='', tipT, on=false, opening=false, muted=false, hearing=false, speaking=false;
const hint=x=>{tip=x;clearTimeout(tipT);tipT=setTimeout(()=>{tip='';draw()},3500);draw()};
const waiting=()=>lv.busy||turns.some(t=>t.say&&!t.done);
function draw(){
  const s=!on?'off':speaking?'speak':muted?'mute':opening?'link':hearing?'hear':waiting()?'wait':'listen';
  document.body.dataset.s=s;
  const pair=`${NAME[cfg.a]} hoặc ${NAME[cfg.b]}`;
  const[t,d]={off:[turns.length?'Bấm để nói tiếp':'Bấm để bắt đầu',''],link:['Đang mở micro…','Chờ một chút rồi hãy nói'],listen:['Mời nói',tip||`Nói ${pair}`],hear:['Đang nghe','Ngừng một chút hoặc bấm nút để dịch ngay'],wait:['Đang dịch…',''],speak:['Đang đọc ra loa','Bấm để dừng đọc'],mute:['Micro đang tắt','Bấm để nói tiếp'],...(cfg.tay?{off:['Bấm nút tiếng bạn sắp nói','Nói xong bấm lần nữa, app đọc bản dịch ngay'],listen:['Bấm nút tiếng bạn sắp nói',tip||'Nói xong bấm lần nữa. Có thể giữ nút rồi thả.'],hear:[`Đang nghe ${NAME[giu?.l]||''}`,'Nói xong bấm lần nữa'],speak:['Đang đọc ra loa','Bấm một nút để dừng đọc và nói luôn']}:{})}[s];
  $('state').innerHTML='<span></span><small></small>';$('state').firstChild.textContent=t;$('state').lastChild.textContent=d;
  $('orb').querySelector('span').innerHTML=ICON[s==='speak'?'stop':s==='link'?'none':s==='hear'?'send':'mic'];$('orb').setAttribute('aria-label',t+(d?'. '+d:''));
  const tay=cfg.tay;document.body.classList.toggle('bn',tay);$('orb').hidden=tay;$('tay').hidden=!tay;$('che').hidden=on;
  for(const b of $('che').children)b.setAttribute('aria-pressed',!!b.dataset.m===tay);
  for(const[i,c]of[['na',cfg.a],['nb',cfg.b]]){const g=giu?.l===c&&!giu.het,[x,y]=$(i).children;$(i).lang=c;$(i).setAttribute('aria-pressed',g);x.textContent=L[c];y.textContent=(g?XONG:BAMNOI)[c]||(g?XONG:BAMNOI).en}
  $('mute').hidden=!on||tay;$('end').hidden=!on;$('mute').setAttribute('aria-pressed',muted);
  $('how').textContent=!khoa?'Lần đầu dùng: bấm nút tròn, rồi dán khóa Google miễn phí. Chỉ cần làm một lần.'.replace('nút tròn',cfg.tay?'một nút tiếng':'nút tròn'):cfg.tay?'Bấm nút tiếng bạn sắp nói rồi nói. Nói xong bấm lần nữa, app dịch và đọc ra loa ngay.':`Bấm nút một lần rồi nói ${pair}. App tự nhận ra, dịch sang tiếng kia và đọc ra loa.`;
}
$('orb').onclick=()=>{prime();if(!on)return start();if(speaking)return hushNow();if(muted)return setMuted(false);if(hearing)cut(true)};
// Cách nói thứ hai: mỗi tiếng một nút. App biết chắc câu bắt đầu ở đâu, hết ở đâu và là tiếng gì, nên không phải đoán, không phải chờ.
let giu=null; // tiếng đang thu: l là mã tiếng, ep là đang giữ ngón tay
const BAMNOI={vi:'Bấm để nói',en:'Tap to speak'}, XONG={vi:'Nói xong, bấm lần nữa',en:'Tap when done'};
function ghi(l,t0=0){
  prime();if(on&&lv.busy)return;
  if(!on){start();if(!on)return}else if(speaking)hushNow();
  if(muted)setMuted(false);giu={l,t0,ep:!!t0,het:false};alive();draw();
}
function tha(){const g=giu;if(!g||g.het)return;g.het=true;draw();setTimeout(()=>{if(giu!==g)return;if(hearing)cut(true);giu=null;draw()},160)} // chờ thêm chút cho kịp chữ cuối
for(const[i,s]of[['na','a'],['nb','b']]){
  const b=$(i);let t0=0,da=false;
  // Lần bấm đầu phải đợi sự kiện click thì iPhone mới cho mở loa, từ đó về sau thu ngay lúc chạm.
  b.onpointerdown=e=>{da=false;if(!on||lv.busy||e.button)return;da=true;t0=performance.now();try{b.setPointerCapture(e.pointerId)}catch{}giu?tha():ghi(cfg[s],t0)};
  b.onpointerup=b.onpointercancel=()=>{if(da&&giu&&giu.t0===t0){if(performance.now()-t0>450)tha();else giu.ep=false}};
  b.onclick=()=>{if(da){da=false;return}giu?tha():ghi(cfg[s])};b.oncontextmenu=e=>e.preventDefault();
}
for(const b of $('che').children)b.onclick=()=>{cfg.tay=!!b.dataset.m;keep();if(on)stop();draw()};
$('mute').onclick=()=>setMuted(!muted);
$('end').onclick=()=>stop();
function setMuted(m){muted=m;if(m){hearing=false;if(lv.u&&!lv.u.end){if(lv.u.t)lv.u.t.done=true;if(!lv.u.tat)taiTat(lv.u);lv.u=null;moiLai()}micOff(true).then(pump)}else if(!speaking)micOn();draw()}
function alive(){clearTimeout(idleT);if(on)idleT=setTimeout(()=>stop('Đã tự tắt micro vì 3 phút không ai nói. Bấm nút tròn để nói tiếp.'),180000)}
let idleT, lock=null;
async function start(){
  note('');
  if(!navigator.mediaDevices?.getUserMedia||!AC)return note(ios?'Cửa sổ này không dùng được micro. Hãy chép link rồi mở bằng Safari.':'Trình duyệt này không dùng được micro. Hãy mở link bằng Chrome, Edge hoặc Safari.');
  if(!khoa){settings();$('khoaB').scrollIntoView({block:'nearest'});return}
  on=true;muted=hearing=speaking=false;sayN++;
  ctx??=new AC();ctx.resume().catch(noop); // phải mở ngay trong cú chạm thì iPhone mới cho chạy
  alive();warm();dial();micOn();
  try{lock=await navigator.wakeLock?.request('screen');if(!on){lock?.release();lock=null}}catch{}
}
function stop(why){
  on=opening=muted=hearing=speaking=false;giu=null;sayN++;clearTimeout(idleT);window.speechSynthesis?.cancel();micOff();
  pre=null;hang();hushPcm();for(const t of[...turns]){t.say=false;if(!t.done){t.dead=true;t.ctl?.abort();drop(t)}}
  lock?.release().catch(noop);lock=null;if(why)note(why);draw();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)awayAt=Date.now();else if(!on)banMoi();if(document.hidden&&on&&phone)stop('Đã dừng vì bạn rời khỏi trang. Bấm nút tròn để nói tiếp.')});

// ---------- micro ----------
// iPhone đẩy tiếng ra loa trong khi micro còn mở, nên trên điện thoại phải tắt hẳn micro trước khi đọc rồi mở lại sau.
const AC=window.AudioContext||window.webkitAudioContext;
let inLv=0, ctx=null, node=null, src=null, stream=null, micN=0, heardAt=0, live=false, sound=false;
const route=x=>{try{if(navigator.audioSession)navigator.audioSession.type=x}catch{}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)), soon=(p,ms)=>Promise.race([Promise.resolve(p).catch(noop),sleep(ms)]);
const micErr=e=>e?.name==='NotAllowedError'?(ios?'Chưa được dùng micro. Bấm biểu tượng ở đầu thanh địa chỉ Safari, vào cài đặt trang web, đặt Micrô thành Cho phép rồi bấm nút tròn.':'Chưa được dùng micro. Hãy cho phép micro cho trang này rồi thử lại.'):e?.name==='NotFoundError'?'Không tìm thấy micro trên máy này.':'Không mở được micro. Đóng ứng dụng khác đang dùng micro rồi thử lại.';
const WORK=`registerProcessor('tai',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===2048){this.port.postMessage(this.b.slice());this.n=0}}return true}})`;
async function ears(c){ // bộ lấy mẫu âm thanh
  let nd;
  try{const u=URL.createObjectURL(new Blob([WORK],{type:'text/javascript'}));await c.audioWorklet.addModule(u);URL.revokeObjectURL(u);nd=new AudioWorkletNode(c,'tai');nd.port.onmessage=e=>frame(e.data,c)}
  catch{nd=c.createScriptProcessor(2048,1,1);nd.onaudioprocess=e=>frame(new Float32Array(e.inputBuffer.getChannelData(0)),c)}
  const z=c.createGain();z.gain.value=0;nd.connect(z).connect(c.destination);return nd;
}
async function plug(n){
  if(!ctx||ctx.state==='closed'){ctx=new AC();node=null}
  const c=ctx;if(c.state!=='running')await soon(c.resume(),700);
  const nd=node||await ears(c);if(n!==micN||c!==ctx)return;node=nd;
  src?.disconnect();src=c.createMediaStreamSource(stream);src.connect(nd);
}
async function micOn(){
  if(!on||muted)return;const n=++micN;live=false;opening=true;draw();
  try{
    if(!stream){
      route('auto');const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      if(n!==micN||!on)return s.getTracks().forEach(t=>t.stop());stream=s;
    }
    reset();heardAt=0;sound=false;live=true;await plug(n);
    // Không có mẫu nào chảy về: dựng lại bộ thu một lần, vẫn không được thì xin một cú chạm.
    for(let k=0;k<2;k++){
      for(let w=0;w<15&&!heardAt;w++){await sleep(100);if(n!==micN)return}
      if(heardAt)break;
      if(k)return stop('Micro bị ngắt. Bấm nút tròn để nói tiếp.');
      ctx?.close().catch(noop);ctx=null;await plug(n);if(n!==micN)return;
    }
    // iPhone đôi khi mở micro nhưng chỉ trả về im lặng tuyệt đối.
    if(ios)setTimeout(()=>{if(n===micN&&live&&!sound&&!hearing){ctx?.close().catch(noop);ctx=null;plug(n).catch(noop)}},2500);
  }catch(e){if(n===micN&&on)stop(micErr(e))}
}
async function micOff(all){
  micN++;live=opening=false;reset();
  if(!phone&&on&&!all)return;
  src?.disconnect();src=null;stream?.getTracks().forEach(t=>t.stop());stream=null;
  if(ctx?.state==='running')await soon(ctx.suspend(),400);
}

// ---------- nghe: biết lúc nào bắt đầu và nói xong ----------
const E={floor:.0015};
const kill=t=>{if(t){t.dead=true;t.ctl?.abort()}};
function reset(){kill(E.sp);kill(E.old);if(E.tam)drop(E.tam);Object.assign(E,{old:null,tam:null,lv:false,pre:[],buf:[],mp3:[],enc:null,gain:0,win:[],on:false,sp:null,loud:0,quiet:0,back:0,voice:0,tone:0,t:0,skip:.12,hp:0,px:0,rest:new Float32Array(0)});inLv=0}
function to16(x,sr){
  const r=sr/16000;if(r===1)return x;
  const a=new Float32Array(E.rest.length+x.length);a.set(E.rest);a.set(x,E.rest.length);
  const n=Math.floor(a.length/r),o=new Float32Array(n);
  for(let i=0;i<n;i++){const p=Math.floor(i*r),q=Math.max(p+1,Math.floor((i+1)*r));let s=0;for(let k=p;k<q&&k<a.length;k++)s+=a[k];o[i]=s/(q-p)}
  E.rest=a.slice(Math.floor(n*r));return o;
}
function frame(raw,c){
  if(!live||c!==ctx||speaking)return;
  if(!heardAt){heardAt=performance.now();opening=false;if(moLai){toc=toc.replace(/ Micro nghe lại.*$/,'')+` Micro nghe lại sau ${giay(heardAt-moLai+80)} giây.`;moLai=0}draw()}
  const x=to16(raw,c.sampleRate),d=x.length/16000;if(!d)return;
  let s=0;for(const v of x){const h=E.hp=.96*(E.hp+v-E.px);E.px=v;s+=h*h}
  const r=inLv=Math.sqrt(s/x.length);if(r>1e-6)sound=true;
  if(E.skip>0){E.skip-=d;return}
  if(!E.on){
    E.pre.push(x);if(E.pre.length*d>.5)E.pre.shift();
    // Phòng ồn đều thì tiếng nói chỉ to hơn nền một chút, nên nhận thêm theo cao độ giọng người.
    if(r>Math.max(.0045,E.floor*3)||r>Math.max(.0045,E.floor*1.4)&&pitch(x)>.6)E.loud+=d;else{E.loud=Math.max(0,E.loud-d*1.5);E.floor+=(r-E.floor)*(r<E.floor?.4:.05)}
    if(cfg.tay?!giu||giu.het:E.loud<.12)return;
    E.on=true;E.lv=sang();E.dau=performance.now();if(cfg.tay)E.loud=0;const pre=cfg.tay?E.pre.slice(-Math.ceil(.25/d)):E.pre;E.pre=[];if(window.lamejs)E.enc=new lamejs.Mp3Encoder(1,16000,32);
    for(const p of pre){feed(p);if(pitch(p)>.6)E.tone+=d}
    E.voice=E.loud;E.quiet=E.t=0;E.win=[];hearing=true;warm();alive();draw();return;
  }
  feed(x);E.t+=d;E.win.push(r);if(E.win.length*d>2.5)E.win.shift();
  // Chỗ ồn đều (quạt, máy lạnh) không được tính là tiếng nói: so với mức thấp nhất trong 2,5 giây gần đây.
  const low=E.win.length*d>1.5?Math.min(...E.win)*1.7:0;
  const p=pitch(x);
  if(r>Math.max(.003,E.floor*1.8,low)||p>.6&&r>Math.max(.003,E.floor*1.4,low*.8)){E.voice+=d;E.back+=d;if(p>.6)E.tone+=d}else E.back=0;
  if(E.back>.08){const t=E.sp;E.sp=null;if(t)E.quiet>=.45&&E.t>1.5&&!E.old&&!E.lv?E.old=t:kill(t);E.quiet=0}else E.quiet+=d;
  if(E.lv&&human())lv.u&&!lv.u.end?tell(x):begin();
  // Vừa ngừng một chút đã gửi dịch trước. Nếu đúng là nói xong thì bản dịch gần như có sẵn.
  const u=E.lv&&lv.u&&!lv.u.end&&lv.u;if(u){if(u.tat&&E.back>.08)u.tat=u.xong=false;else if(u.tat&&E.back>0)u.them=true;else if(!u.tat&&E.quiet>=.25)taiTat(u)}
  if(!E.sp&&E.quiet>=.25&&human()&&!E.lv&&!cfg.tay)send(E.sp=turn());
  if(cfg.tay){if(E.t>(E.lv?90:28)||giu&&!giu.ep&&E.quiet>=(human()?3:8))tha();return} // quên bấm lần hai thì tự chốt
  if(E.quiet>=cho()||E.t>(E.lv?90:28))cut(false);
}
// Phải im bao lâu mới coi là nói xong. Khi dịch trực tiếp, bản chép lời cho biết câu đã trọn ý (có dấu chấm) hay người nói mới dừng lấy hơi.
// Bản chép lời có khi tự thêm dấu chấm ở chỗ lấy hơi. Câu dừng ở những chữ này thì chắc chắn còn nói tiếp.
const LUNG=/(?:^|\s)(?:và|nhưng|thì|là|mà|của|với|cho|để|vì|nên|hoặc|hay|khi|nếu|tại|ở|từ|bị|các|những|một|mỗi|khoảng|như|do|bởi|trong|trên|sẽ|đang|rất|and|but|or|the|a|an|of|with|from|because|if|when|my|your|his|every|about|very|at)["'”’)]*[.!?…,]+["'”’)]*$/iu;
const cho=()=>{
  const u=E.lv&&lv.u;if(cfg.patient)return 1.7;if(!E.lv)return E.t>20?.3:E.t>10?.5:.9;
  const x=u&&u.xong&&u.tai.trim();if(x)return /[.!?。！？…]["'”’)]*$/.test(x)&&!LUNG.test(x)?(E.t>4||risky(u)?.75:.55):1.3; // câu dài hay có chỗ ngừng lấy hơi
  return lv.tai?.ok?1.05:.9;
};
const human=()=>E.voice>=.22&&E.tone>=.1;
// Giọng người có cao độ, tiếng quạt, tiếng gõ thì không: tìm chu kỳ lặp lại trong khoảng 80-400 Hz.
function pitch(x){
  const n=x.length>>1,y=new Float32Array(n);let m=0,best=0;for(let i=0;i<n;i++)m+=y[i]=(x[2*i]+x[2*i+1])/2;m/=n;for(let i=0;i<n;i++)y[i]-=m;
  for(let g=20;g<=100;g++){let s=0,a=1e-9,b=1e-9;for(let i=0;i+g<n;i++){const u=y[i],v=y[i+g];s+=u*v;a+=u*u;b+=v*v}best=Math.max(best,s/Math.sqrt(a*b))}
  return best;
}
// Nén MP3 ngay trong lúc nói để lúc gửi chỉ còn khoảng 4 KB mỗi giây. Nói nhỏ thì khuếch đại lên.
function feed(x){
  E.buf.push(x);if(!E.enc)return;
  let top=0;for(const v of x)top=Math.max(top,Math.abs(v));
  const was=E.gain||Math.min(12,Math.max(1,.4/(top||1))),g=E.gain=Math.min(was,Math.max(1,.8/(top||1))),y=new Int16Array(x.length);
  for(let i=0;i<x.length;i++)y[i]=Math.max(-1,Math.min(1,x[i]*(was+(g-was)*Math.min(1,i/64))))*32767;
  const o=E.enc.encodeBuffer(y);if(o.length)E.mp3.push(o);
}
// Người nói ngừng rồi nói tiếp: phần dịch được tới đó hiện tạm lên màn hình. Loa không đọc bản tạm, vì nửa câu có thể trái nghĩa cả câu.
function tam(t){E.old=null;if(t.code||t.bo||t.doubt||!t.out||!t.tl)return;if(E.tam)drop(E.tam);Object.assign(t,{say:false,on:true,tam:true,snd:null});E.tam=t;turns.push(t);show(t)}
function pack(){
  if(E.enc)return new Blob(E.mp3,{type:'audio/mp3'});
  let n=0,p=0;for(const x of E.buf)n+=x.length;const all=new Float32Array(n);for(const x of E.buf){all.set(x,p);p+=x.length}return wav(all);
}
const turn=snd=>({src:'',out:'',tl:'',err:'',say:true,done:false,on:false,snd:snd||pack()});
function cut(tap){
  dut=performance.now()-E.quiet*1000;
  if(tap&&cfg.tay&&E.voice<.06){reset();E.skip=0;hearing=false;hint('Chưa nghe thấy tiếng nói');return}
  let t=E.sp;const floor=E.floor,few=E.win.length?Math.min(...E.win):floor,u=E.lv&&lv.u&&!lv.u.end&&lv.u;
  if(u){feed(new Float32Array(2400));u.snd=pack();reset();E.skip=0;E.floor=Math.max(floor,Math.min(few,.05));hearing=false;return finish(u)}
  if(!t&&E.buf.length&&(tap||human())){feed(new Float32Array(2400));send(t=turn())}
  const cu=E.tam;E.tam=null;hold=tap?0:performance.now()+((cfg.patient?1.7:.9)-E.quiet)*1000;E.sp=null;reset();E.skip=0;E.floor=Math.max(floor,Math.min(few,.05));hearing=false;
  if(t){t.on=true;t.cu=cu;turns.push(t);if(t.done)return settle(t);if(!cu||t.out)show(t);if(t.out)early(t)}else if(cu)drop(cu);
  draw();pump();
}
function wav(x){ // dùng khi bộ nén chưa tải xong
  let top=0;for(const v of x)top=Math.max(top,Math.abs(v));const up=Math.min(12,Math.max(1,.7/(top||1)));
  const b=new DataView(new ArrayBuffer(44+x.length*2)),w=(o,s)=>{for(let i=0;i<s.length;i++)b.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');b.setUint32(4,36+x.length*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,16000,true);b.setUint32(28,32000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,x.length*2,true);
  for(let i=0;i<x.length;i++){const v=Math.max(-1,Math.min(1,x[i]*up));b.setInt16(44+i*2,v<0?v*32768:v*32767,true)}
  return new Blob([b],{type:'audio/wav'});
}

// ---------- dịch ----------
const ERR={bad_key:'Google không nhận khóa này. Hãy dán khóa khác.',rate_limited:'Đã chạm giới hạn miễn phí của Google. Chờ một phút, rồi bấm vào đây để dịch lại.',upstream_error:'Chưa dịch được. Kiểm tra mạng, rồi bấm vào đây để dịch lại.'};
let warmAt=0;
const BAN='5'; // phải trùng với tệp ban.txt và mọi chỗ ghi ?v=
let moi='', awayAt=Date.now(), dm=null; // dm: phần gọi Google
const dmP=import('./dich.js?v=5').then(m=>dm=m);dmP.catch(noop);
const warm=()=>{if(khoa&&Date.now()-warmAt>20000){warmAt=Date.now();dm?.warm(khoa)}};
const banMoi=()=>fetch('ban.txt?'+Date.now(),{cache:'no-store'}).then(async r=>{if(r.ok){moi=(await r.text()).trim().slice(0,9);renew()}}).catch(noop);
// Có bản mới thì tự tải lại khi đang nghỉ, mỗi bản chỉ thử một lần.
function renew(){if(!moi||moi===BAN||on||$('set').open||turns.length&&Date.now()-awayAt<6e5)return;try{if(sessionStorage.getItem('ban')===moi)return;sessionStorage.setItem('ban',moi)}catch{return}location.replace(location.pathname+'?v='+encodeURIComponent(moi)+location.hash)}
async function send(t){
  const pair=[cfg.a,cfg.b],c=t.ctl=new AbortController(),tm=setTimeout(()=>c.abort('slow'),18000);
  const past=turns.filter(x=>x.done&&x.out&&!x.doubt&&!x.tam&&x!==t).slice(-3).map(x=>`[${x.sl}] ${x.src}\n[${x.tl}] ${x.out}`).join('\n');
  let code='';
  for(let k=0;k<2;k++){
    code='upstream_error';let raw='';
    try{
      const m=dm||await dmP;
      await m.dich({key:khoa,audio:t.snd,a:cfg.a,b:cfg.b,notes:cfg.notes,past,signal:c.signal},x=>{
        if(t.dead)return;if(x.lai){raw=t.src=t.out=t.tl=''} // dịch lại câu nghe thiếu
        if(x.t){raw+=x.t;read(t,raw,pair)}if(x.so)t.doubt={v:x.so};if(x.ten)t.doubt??={ten:true,v:x.ten};if(x.chua)t.chua=true;if(x.bo)t.bo=true;if(x.error)code=x.error;if(x.stop)code='';
      });
    }catch{}
    if(t.dead){clearTimeout(tm);return}
    if(code!=='upstream_error'||c.signal.aborted)break;
    t.src=t.out=t.tl='';t.doubt=null;t.chua=t.bo=false;if(!k)await sleep(150);
  }
  clearTimeout(tm);warmAt=Date.now();t.ctl=null;t.done=true;t.code=code;if(t.on)settle(t);else if(E.old===t)tam(t);
}
// Câu đã nói xong và đã có kết quả.
function settle(t){
  if(t.cu){drop(t.cu);t.cu=null}
  const code=t.code;
  if(code){t.say=false;t.src=t.out='';t.err=ERR[code]||ERR.upstream_error;show(t);if(code==='bad_key'){drop(t);return keyBad()}}
  else if(t.bo||!t.out||!t.tl){drop(t);if(t.bo)hint('Nghe chưa rõ, xin nói lại')}
  else{t.snd=null;if(!t.doubt&&/\[\?\]/.test(t.src+t.out))t.doubt={ten:!/\d/.test(t.src),v:[]};show(t)}
  draw();pump();
}
// Dòng 1: mã ngôn ngữ, dòng 2: lời nghe được, dòng 3: bản dịch.
function read(t,raw,[a,b]){
  const l=raw.replace(/^\s+/,'').split('\n'),k=l[0].trim().toLowerCase();if(l.length<2||(k!==a&&k!==b))return;
  t.sl=k;t.tl=k===a?b:a;const rest=l.slice(1).map(x=>x.trim()).filter(Boolean);t.src=rest[0]||'';t.out=rest.slice(1).join(' ');if(t.on&&(t.out||!t.cu)){if(t.cu){drop(t.cu);t.cu=null}show(t);if(t.out)early(t)}
}

// ---------- đọc ra loa ----------
let sayN=0, primed=false;
const base=c=>c.toLowerCase().split(/[-_]/)[0];
const noVoice=c=>ios?`Chưa phát được ${NAME[c]} ra loa. Tắt chế độ im lặng, tăng âm lượng rồi bấm vào câu dịch để nghe lại.`:`Máy này chưa phát được giọng ${NAME[c]}. Kiểm tra âm lượng hoặc cài thêm giọng đọc.`;
// iPhone chỉ cho trang phát tiếng nếu lần đầu nằm ngay trong một cú chạm.
function prime(){if(primed||!window.speechSynthesis)return;primed=true;const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}
function pump(){
  if(!on||speaking||hearing||lv.busy)return;const t=turns.find(t=>t.say),w=hold-performance.now();
  if(t&&w>0){clearTimeout(holdT);holdT=setTimeout(pump,w+10);return draw()}
  if(t?.out&&!t.done)early(t);
  if(!t&&pre){pre=null;if(!muted)micOn()}
  if(!t||!t.done)return draw();t.say=false;speak(t,t.doubt);
}
// Tắt micro và chuyển sang loa mất vài phần mười giây, nên làm luôn trong lúc bản dịch còn đang về.
let pre=null, hold=0, holdT; // hold: đoạn dài được chia ra dịch trước, nhưng chỉ đọc khi người nói đã im đủ lâu
const shut=async()=>{await micOff();if(phone){route('playback');if(ctx&&ctx.state!=='closed')soon(ctx.resume(),600);await sleep(120)}};
function early(t){if(!pre&&on&&performance.now()>=hold&&!speaking&&!hearing&&!muted&&turns.find(x=>x.say)===t)pre=shut()}
async function speak(t,doubt){
  const n=++sayN;speaking=true;hearing=false;draw();
  const p=pre||shut();pre=null;await p;if(n!==sayN)return;
  const q=doubt&&(doubt.ten?ASKT:ASK)[t.sl],ok=doubt?!q||await voiceOut(q,t.sl,n,true):await voiceOut(t.out,t.tl,n,true);if(n!==sayN)return;
  if(!ok)note(noVoice(t.tl));
  await sleep(200);if(n!==sayN)return;vang=doubt?q||'':t.out;
  speaking=false;alive();
  // Còn câu đã dịch xong thì đọc luôn, khỏi mở micro rồi lại tắt.
  const next=turns.find(t=>t.say);if(on&&next&&!muted){if(next.done)return pump();pre=Promise.resolve();return draw()}
  if(on&&!muted)micOn();else draw();
}
function hushNow(){sayN++;hushPcm();window.speechSynthesis?.cancel();speaking=false;for(const t of turns)if(t.done)t.say=false;if(on&&!muted)micOn();draw()}
function again(t){
  if(t.err&&t.snd){t.err='';t.done=false;t.say=true;show(t);send(t);return draw()}
  if(!t.out)return;prime();
  if(on){if(speaking)window.speechSynthesis?.cancel();speak(t)}else{const n=++sayN;voiceOut(t.out,t.tl,n).then(ok=>{if(!ok&&n===sayN)note(noVoice(t.tl))})}
}
const parts=x=>x.match(/[^.!?。！？…]+[.!?。！？…]*(\s+|$)|\S+\s*/g).reduce((a,s)=>{const l=a.at(-1);if(l&&(l+s).length<180)a[a.length-1]=l+s;else a.push(s);return a},[]).map(s=>s.trim()).filter(Boolean);
async function voiceOut(text,lang,n,ready){
  const y=window.speechSynthesis;if(!y)return false;
  const vs=y.getVoices();if(vs.length&&!vs.some(v=>base(v.lang)===base(lang)))return false;
  route('playback');if(y.speaking||y.pending){y.cancel();await sleep(80)}else if(phone&&!ready)await sleep(120);
  if(n!==sayN)return true;
  const xs=parts(text.replace(/\[\?\]/g,''));if(!xs.length)return true;
  return new Promise(done=>{
    let left=xs.length,began=false,cap=setTimeout(()=>{y.cancel();done(false)},4000);const fin=ok=>{clearTimeout(cap);done(ok)};
    for(const x of xs){
      const u=new SpeechSynthesisUtterance(x);u.lang=TAG[lang]||lang;u.rate=cfg.slow?.8:1;u.volume=1;
      // iPhone tự chọn đúng giọng theo ngôn ngữ; máy khác thì chỉ rõ giọng.
      if(!ios){const v=vs.find(v=>v.lang.replace('_','-')===u.lang)||vs.find(v=>base(v.lang)===base(lang));if(v)u.voice=v}
      u.onstart=()=>{if(!began){began=true;kip('dịch sau khi nói xong');clearTimeout(cap);cap=setTimeout(()=>{y.cancel();fin(true)},5000+text.length*(cfg.slow?190:150))}};
      u.onend=()=>{if(!--left)fin(true)};u.onerror=e=>fin(e.error==='canceled'||e.error==='interrupted');y.speak(u);
    }
  });
}

// ---------- dịch ngay trong lúc đang nói ----------
// Ba phiên nối thẳng tới Google. Hai phiên dịch, mỗi phiên một chiều. Phiên thứ ba là mô hình khác, chỉ chép lời, dùng làm lần nghe thứ hai.
// Đo với Google thật thì phiên dịch chạy theo dòng thời gian của âm thanh gửi lên và chậm hơn lời nói khoảng 2 giây:
// - người nói dứt lời rồi vẫn phải gửi im lặng đều đặn, nếu không đuôi câu bị giữ lại và lẫn sang câu sau;
// - gửi dồn im lặng cho nhanh thì mất tiếng;
// - phiên không báo hết lượt mà gửi im lặng mãi, nên phải tự nhận ra lúc bản dịch đã đọc xong.
const LIVE='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=';
const lv={why:'',s:[],tai:null,t0:0,fail:0,hong:0,u:null,busy:false,nodes:[],im:0};
let so=null;import('./so.js?v=5').then(m=>so=m).catch(noop);
let toc='', dut=0, moLai=0; // đo thời gian từ lúc dứt lời tới lúc loa phát
const giay=x=>(Math.max(0,x)/1000).toFixed(1).replace('.',',');
function kip(cach,u){
  if(!dut)return;const n=performance.now(),k=u&&u.end?[`nhận ra nói xong ${giay(u.end-dut)}`,`tắt micro ${giay((u.tatMic||u.end)-u.end)}`,`chờ thêm Google ${giay(n-Math.max(u.tatMic||0,u.end))}`]:[cach];
  toc=`Lần gần nhất: loa phát sau ${giay(n-dut)} giây kể từ lúc dứt lời (${k.join(', ')}).`;dut=0;
}
function liveNote(){
  $('khoaB').hidden=!!khoa;$('cu').hidden=!!khoa||!store.get('pd.khoa');$('khoaC').hidden=!khoa;$('tocS').textContent=[toc,lv.why&&`Dịch trong lúc nói chưa nối được: ${lv.why}`].filter(Boolean).join(' ');$('tocS').hidden=!$('tocS').textContent;
  $('liveS').textContent='Câu có con số hay tên thuốc được hai mô hình nghe riêng. Hai bên lệch nhau thì app dịch lại hoặc nhắc nói lại.';
}
// Google từ chối khóa có khi chỉ là trục trặc nhất thời. Phải hỏi lại rồi mới kết luận, và không tự xóa khóa đã lưu.
let hoiKhoa=false;
async function keyBad(){
  if(hoiKhoa||!khoa)return;hoiKhoa=true;stop('Đang hỏi lại Google về khóa…');
  const k=khoa,e=await dmP.then(m=>m.thuKhoa(k)).catch(()=>'busy');hoiKhoa=false;if(khoa!==k)return;
  if(e!=='bad_key'&&e!=='wait'){lv.fail=0;note(e?'Chưa nối được Google. Khóa vẫn còn lưu, chờ một chút rồi bấm nút tròn.':'Google vừa trục trặc. Khóa vẫn dùng được, hãy bấm nút tròn lại.');return draw()}
  khoa='';bao('Google không nhận khóa đang lưu. Thử lại khóa đó, hoặc dán khóa khác.');settings();draw();
}
const bao=x=>{$('khoaS').textContent=x;$('khoaS').hidden=!x};
$('cu').onclick=()=>{$('khoa').value=store.get('pd.khoa')||'';$('luu').click()};
$('xoa').onclick=()=>{khoa='';store.set('pd.khoa','');if(on)stop();hang();liveNote();draw()};
$('khoaB').onsubmit=async v=>{
  v.preventDefault();
  const k=$('khoa').value.trim(),b=$('luu');if(!k)return $('khoa').focus();
  b.disabled=true;b.textContent='Đang kiểm tra khóa…';
  const e=/^[\w.-]{20,200}$/.test(k)?await dmP.then(m=>m.thuKhoa(k)).catch(()=>'busy'):'bad_key';b.disabled=false;
  if(e){b.textContent={bad_key:'Khóa chưa đúng, dán lại rồi bấm',wait:'Khóa mới cần chờ 1 phút, rồi bấm lại'}[e]||'Chưa nối được Google, bấm để thử lại';return}
  khoa=k;store.set('pd.khoa',k);const giu=store.get('pd.khoa')===k;bao('');navigator.storage?.persist?.().catch(noop);$('khoa').value='';b.textContent='Lưu khóa';lv.why='';lv.fail=0;liveNote();draw();warm();
  if(!giu)note('Safari không cho lưu khóa. Hãy thoát chế độ Riêng tư, hoặc tắt Chặn tất cả cookie trong cài đặt Safari.');
};
function noi(setup,nhan,dong){ // mở một phiên; tin gửi trước khi phiên sẵn sàng thì xếp hàng
  const w=new WebSocket(LIVE+encodeURIComponent(khoa)),s={w,ok:false,q:[]};w.binaryType='arraybuffer';
  s.gui=m=>{const j=JSON.stringify(m);if(s.ok){if(w.readyState===1)w.send(j)}else if(w.readyState<2)s.q.push(j)};
  w.onopen=()=>w.send(JSON.stringify({setup}));
  w.onmessage=e=>{const m=JSON.parse(typeof e.data==='string'?e.data:new TextDecoder().decode(e.data));if(m.setupComplete){s.ok=true;for(const j of s.q.splice(0))w.send(j)}nhan(s,m)};
  w.onclose=e=>dong(s,e);return s;
}
async function dial(){
  if(!on||!cfg.live||!khoa||lv.fail>3)return;
  if(!dm)try{await dmP}catch{return}
  if(!on)return;
  if(!lv.s.length){
    lv.t0=performance.now();
    lv.s=[[cfg.a,cfg.b],[cfg.b,cfg.a]].map(([from,to])=>Object.assign(noi({model:'models/'+dm.LIVE,systemInstruction:{parts:[{text:dm.guide(from,to,cfg.notes)}]},inputAudioTranscription:{},outputAudioTranscription:{},
      generationConfig:{responseModalities:['AUDIO'],translationConfig:{targetLanguageCode:({zh:'zh-Hans',pt:'pt-BR'})[to]||to,echoTargetLanguage:false},speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Kore'}}}}},got,
      (s,e)=>{if(!lv.s.includes(s))return;lv.why=`mã ${e.code} ${e.reason}`.trim().slice(0,160);console.warn('live',lv.why);if(!s.ok)lv.fail++;hang();if(/API key/i.test(e.reason))return keyBad();if(on)setTimeout(dial,600)}),{from,to}));
  }
  if(!lv.tai&&lv.hong<4)lv.tai=noi({model:'models/'+dm.EAR,generationConfig:{responseModalities:['TEXT']},inputAudioTranscription:{languageCodes:[cfg.a,cfg.b].map(x=>TAG[x]||x),customVocabulary:dm.tuNghe(cfg.notes)}},nghe2,
    (s,e)=>{if(lv.tai!==s)return;lv.tai=null;if(!s.ok)lv.hong++;console.warn('nghe lần hai',e.code,e.reason.slice(0,120));if(on)setTimeout(dial,900)});
}
function hang(){moiLai(false);const s=lv.tai;lv.tai=null;try{s?.w.close(1000)}catch{}}
// Chỉ thay hai phiên dịch, giữ phiên chép lời: bậc miễn phí cho tối đa 5 phiên cùng lúc.
function moiLai(noiLai=true){const s=lv.s;lv.s=[];for(const{w}of s)try{w.close(1000)}catch{}if(noiLai)dial()}
// Phiên mới mở chưa kịp sẵn sàng thì vẫn dùng được, lời nói sẽ xếp hàng chờ.
const sang=()=>lv.s.length===2&&lv.s.every(s=>s.w.readyState<2)&&(lv.s.every(s=>s.ok)||!lv.fail&&performance.now()-lv.t0<2500);
const goi=x=>({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:btoa(String.fromCharCode(...new Uint8Array(x.buffer)))}}});
const NIN=goi(new Int16Array(1600)); // 0,1 giây im lặng
const gui3=m=>{for(const s of lv.s)s.gui(m);lv.tai?.gui(m)};
function tell(x){
  const y=new Int16Array(x.length);let g=E.gain||1;for(let i=0;i<x.length;i++)y[i]=Math.max(-1,Math.min(1,x[i]*g))*32767;
  gui3(goi(y));
}
// Phiên bị đóng nếu im quá 120 giây, nên thỉnh thoảng gửi một chút im lặng.
setInterval(()=>{if(!hearing&&!lv.im)gui3(NIN)},50000);
// Vừa ngừng một chút đã bảo phiên chép lời chốt câu, để biết sớm câu đã trọn ý chưa. Âm thanh vẫn gửi tiếp nên nói tiếp thì nó nghe tiếp.
function taiTat(u){u.chot=performance.now();u.tat=true;u.xong=u.them=false;lv.tai?.gui({realtimeInput:{audioStreamEnd:true}})}
// Đã bảo chốt câu mà phiên chép lời không còn gì thêm thì nó không trả lời, nên quá một lúc coi như đã chép xong.
function daXong(u){if(!u.xong&&u.tat&&!u.tam&&u.tai.trim()&&performance.now()-u.chot>800){u.xong=true;ve(u)}return u.xong}
function nghe2(s,m){
  const c=m.serverContent,u=lv.u;if(!c||!u||lv.tai!==s)return;
  if(c.interimInputTranscription?.text)u.tam=c.interimInputTranscription.text;
  if(c.inputTranscription?.text){u.tai+=c.inputTranscription.text;u.tam='';if(u.tat)u.xong=true}
  if(c.generationComplete&&u.tat)u.xong=true;
  ve(u);
}
// Mỗi câu dùng một phiên chép lời mới, để chữ sót của câu trước không lẫn vào câu sau.
function taiMoi(){const s=lv.tai;if(!s?.dung)return;lv.tai=null;try{s.w.close(1000)}catch{}dial()}
// Gói tiếng đầu tiên thường có một đoạn lặng ở đầu, cắt đi cho loa phát ngay. Chừa 20 ms để không mất âm đầu.
function gotDau(f){let i=0;while(i<f.length&&Math.abs(f[i])<.004)i++;return i<f.length?f.subarray(Math.max(0,i-480)):f}
function begin(){
  taiMoi();
  // Dùng tiếp phiên cũ chỉ khi câu trước đã ra trọn, cả hai phiên im hẳn một giây và phiên ngược chiều không nói lảm nhảm gì.
  // Còn không thì mở phiên mới, nếu không đuôi câu cũ sẽ lẫn vào câu này. Lời đang nói được xếp hàng chờ nên không mất.
  const c=lv.u;if(c&&(lv.im&&!c.het||Object.values(c.side).some(d=>performance.now()-d.cuoi<1000||d!==c.win&&d.out.trim())))moiLai();
  if(lv.im){clearInterval(lv.im);lv.im=0}
  lv.u={side:{},win:null,t:null,end:0,at:0,tai:'',tam:'',tat:false,xong:false,from:cfg.tay&&giu?giu.l:'',som:!cfg.tay&&!!vang&&E.dau-heardAt<500};if(lv.tai)lv.tai.dung=true;for(const x of E.buf)tell(x);
}
function got(s,m){
  if(m.setupComplete){lv.fail=0;lv.why='';return}
  const c=m.serverContent,u=lv.u;if(!c||!u||!lv.s.includes(s))return;
  const d=u.side[s.to]??={from:s.from,to:s.to,src:'',out:'',lang:'',dem:{},pcm:[],nghi:null,im:0,cuoi:0,done:false};
  const i=c.inputTranscription,o=c.outputTranscription;
  if(i?.text){d.src+=i.text;if(i.languageCode){const l=base(i.languageCode);d.dem[l]=(d.dem[l]||0)+i.text.length;d.lang=Object.keys(d.dem).sort((x,y)=>d.dem[y]-d.dem[x])[0]}}
  if(o?.text)d.out+=o.text;if(i?.text||o?.text){d.im=0;d.cuoi=u.at=performance.now()}
  for(const p of c.modelTurn?.parts||[])if(p.inlineData?.data){
    const b=Uint8Array.from(atob(p.inlineData.data),c=>c.charCodeAt(0)),v=new Int16Array(b.buffer,0,b.length>>1),f=new Float32Array(v.length);let q=0;for(let k=0;k<v.length;k++){f[k]=v[k]/32768;q+=f[k]*f[k]}
    // Bỏ các gói im lặng, chỉ giữ một gói để có chỗ ngắt tự nhiên.
    if(Math.sqrt(q/v.length)>.0015){if(d.nghi&&d.pcm.length)d.pcm.push(d.nghi);d.nghi=null;d.pcm.push(d.pcm.length?f:gotDau(f));d.im=0;d.cuoi=u.at=performance.now()}else{d.nghi=f;d.im+=v.length/24000}
  }
  if(u.end&&(c.turnComplete||c.generationComplete))d.done=true;
  ve(u);
}
// Câu nói bằng tiếng nào thì theo bản chép lời, vì phiên dịch ngược chiều có khi hiểu nhầm câu tiếng Việt thành tiếng Anh rồi vẫn dịch trơn tru.
function tieng(u){
  if(!u.from)return doan(u);
  // Đã bấm nút tiếng nào thì theo nút đó. Chỉ khi chiều ấy không ra chữ nào mà chiều kia có, tức là bấm nhầm nút, mới theo lời nghe được.
  const co=k=>Object.values(u.side).some(d=>d.out.trim()&&(d.from===u.from)===k);
  return u.end&&performance.now()-u.end>900&&!co(true)&&co(false)&&doan(u)||u.from;
}
function doan(u){
  const e=(u.tai+' '+u.tam).normalize('NFC').trim(),w=e.split(/\s+/);if(!e||![cfg.a,cfg.b].includes('vi'))return'';
  if(/[ăđơư\u1ea0-\u1ef9]/i.test(e))return w.filter(x=>/[ăđơư\u1ea0-\u1ef9]/i.test(x)).length/w.length>.12?'vi':'';
  return w.length>3&&!/[àáâãèéêìíòóôõùúýĩũ]/i.test(e)?(cfg.a==='vi'?cfg.b:cfg.a):'';
}
function chon(u){
  const ds=Object.values(u.side).filter(d=>d.out.trim()),l=tieng(u);if(ds.length<2&&!l)return u.win||ds[0]||null;
  if(l)return ds.find(d=>d.from===l)||null;
  const e=(u.tai+' '+u.tam).trim(),[x,y]=ds,f=d=>(d.lang&&d.lang===d.to?-1:0)+(e&&so?so.alike(d.src,e):0),k=f(x)-f(y);
  return Math.abs(k)>.1?k>0?x:y:u.win||x;
}
// Cả hai phiên đều cho là câu nói thuộc chiều của mình mà chưa có bản chép lời thì chưa biết chọn bên nào.
const phan=u=>!tieng(u)&&Object.values(u.side).filter(d=>d.out.trim()&&d.lang!==d.to).length>1;
let tenThuoc;const ten=()=>tenThuoc??=new Set(dm.tuNghe('').map(x=>x.toLowerCase()));
function ve(u){
  if(u.bo)return;
  if(!u.phat)u.win=chon(u);
  const l=tieng(u),ds=Object.values(u.side),v=u.win||ds.find(d=>d.from===l&&d.src)||ds.find(d=>d.src&&d.lang!==d.to)||ds.find(d=>d.src);if(!v?.src&&!v?.out)return;
  if(!u.t){if(u.end&&!lv.busy)return;u.t={src:'',out:'',tl:'',err:'',say:false,done:false,on:true};turns.push(u.t)}
  const n=x=>x.trim().split(/\s+/).length,e=u.xong&&n(u.tai)>=n(v.src)*.8&&so&&!so.sot(v.src,u.tai)&&so.thuoc(u.tai).every(x=>ten().has(x))?u.tai:v.src; // bản chép lời trọn câu, tên thuốc có thật thì hiện bản đó vì thường đúng hơn
  Object.assign(u.t,{src:e.trim(),out:u.win&&(l||u.end||!(u.tai+u.tam).trim()||![cfg.a,cfg.b].includes('vi'))?u.win.out.trim():'',sl:v.from,tl:v.to});show(u.t);
}
// Bản dịch đã ra hết: sau khi dứt lời, Google gửi toàn im lặng. Bản dịch chưa có dấu chấm thì chờ lâu hơn, vì có thể còn đuôi câu.
const du=u=>/[.!?。！？…]["'”’)]*$/.test(u.win.out.trim())?1.3:2.5;
// Dịch xong từng câu một, đủ số câu so với bản chép lời thì chỉ cần nửa giây lặng là đọc hết. Chỗ ngắt dài nhất đo được giữa hai gói tiếng là 0,45 giây.
const cau=x=>(x.trim().match(/[.!?。！？…]+["'”’)]*(?=\s|$)/g)||[]).length;
const dem=x=>x.trim().split(/\s+/).length;
const du2=u=>u.xong&&du(u)<2&&cau(u.win.out)>=cau(u.tai)&&dem(u.win.out)>=dem(u.tai)*(u.win.to==='vi'?.9:.55)&&(!so||!so.khac(u.win.src,u.tai,true))?.5:du(u);
const ra=u=>u.end&&(u.win?u.win.done||u.win.im>=du(u)&&performance.now()-u.end>1200:performance.now()-u.end>5000);
const over=u=>ra(u)||u.end&&u.win&&u.win.pcm.length&&u.win.im>=du2(u)&&performance.now()-u.end>700||performance.now()-Math.max(u.at,u.end)>3500;
function imLang(u){
  const t0=performance.now(),s0=lv.s;let k=0;clearInterval(lv.im);
  lv.im=setInterval(()=>{
    const t=(performance.now()-t0)/100;if(!on||lv.s!==s0||ra(u)||t>150){clearInterval(lv.im);lv.im=0;return}
    k=Math.max(k,Math.floor(t)-5);for(;k<t;k++)gui3(NIN);
  },50);
}
const risky=u=>!!u&&[u.tai,u.tam,...Object.values(u.side).flatMap(d=>[d.src,d.out])].some(x=>so?so.HAS_NUM.test(x)||so.thuoc(x).length>0:/\d/.test(x));
// So bản dịch với lần nghe thứ hai. Trả về null là đọc được, 'cho' là chưa nghe xong lần hai, {lai} là phải dịch lại từ bản chép lời, còn lại là chỗ lệch phải hỏi lại.
const loi=u=>{const x=u.tai.trim(),d=u.win&&so?so.sot(u.win.src,x):'';return d?x+' '+d:x};
// Micro vừa mở đã có tiếng, mà lời nghe được trùng với câu loa vừa đọc: đó là tiếng loa còn vọng, không phải người nói.
let vang='';const tron=x=>` ${x.normalize('NFC').toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim()} `;
const DEM=/^(?:[\s.,!?…]*(?:à|ờ|ờm|ừm|ơ|u+m+|u+h+m*|h+m+|m{2,}|e+r+m*|ah|eh)(?![\p{L}]))+[\s.,!?…]*$/iu; // chỉ là tiếng ậm ừ
const thua=(u,x)=>{const y=x||u.tam||u.win?.src||'',z=tron(y);return u.som&&z.trim()&&tron(vang).includes(z)||DEM.test(x||u.win?.src||'')};
function kiem(u,het){
  const w=u.win,x=daXong(u)?u.tai.trim():'';if(u.end&&thua(u,x))return{bo:true,im:true};if(!so||!w)return null;
  if(!x&&phan(u)&&lv.tai?.ok&&performance.now()-u.end<1600)return'cho';
  if(x&&w.src.trim().split(/\s+/).length>3&&so.alike(w.src,x)<.35)return{bo:true};
  const som=k=>k&&!het&&performance.now()-u.end<(u.xong&&!u.tam?800:1200)?'cho':k; // lời chép có khi về làm hai đợt
  if(x&&so.khac(w.src,x,het)){xin(u);return som({lai:true})}
  if(!risky(u))return null;
  if(!x){if(lv.tai?.ok&&performance.now()-u.end<1600)return'cho';if(u.t&&!u.t.chua){u.t.chua=true;show(u.t)}return het?so.lech(w.out,w.src,w.from,w.to,true):null}
  const y=loi(u),d=y.slice(x.length),k=so.lech(w.out,y,w.from,w.to,het);
  if(d&&u.t&&!u.t.chua&&(so.HAS_NUM.test(d)||so.thuoc(d).length)){u.t.chua=true;show(u.t)}
  if(k&&khop(u,y,w.from,het)){xin(u);return som({lai:true})} // hai lần nghe giống nhau, chỉ bản dịch sai hay sót
  return som(k);
}
// Bản chép lời có được ít nhất một phiên dịch nghe ra y như vậy (cùng con số, cùng thuốc) không?
const khop=(u,y,from,het)=>Object.values(u.side).some(d=>d.src.trim()&&!so.lech(d.src,y,d.lang||d.from,from,het));
// Xin bản dịch bằng chữ từ bản chép lời. Gọi ngay khi thấy cần, lúc phải đọc thì đã có sẵn hoặc sắp có.
function xin(u){
  const l=tieng(u),w=u.win||Object.values(u.side).find(d=>l?d.from===l:d.src&&d.lang!==d.to);if(!w)return null;
  const text=loi(u);if(u.xin?.text!==text||u.xin.from!==w.from)u.xin={text,from:w.from,to:w.to,p:dm.chu({key:khoa,text,from:w.from,to:w.to,notes:cfg.notes})};
  return u.xin;
}
async function dichLai(u,mine){
  lv.busy=true;speaking=false;draw();const q=xin(u),qua=()=>performance.now()-u.end;
  const r=await Promise.race([q.p,sleep(6000).then(()=>'')]);if(!mine())return;
  const s=()=>u.win?.src||Object.values(u.side).find(d=>d.src)?.src||'',le=()=>s()&&!khop(u,q.text,q.from,true)?so.lech(s(),q.text,q.from,q.from,true):null;
  let k=le();while(k&&mine()&&!ra(u)&&qua()<4500){await sleep(30);k=le()} // lời của phiên dịch về chậm hơn
  if(!mine())return;lv.busy=false;u.bo=true;let t=u.t;
  if(!r){if(t)drop(t);hint('Nghe chưa rõ, xin nói lại');return endLive(u,mine)}
  if(!t)turns.push(t=u.t={err:'',say:false,on:true});
  k||=so.lech(r,q.text,q.from,q.to,true);
  Object.assign(t,{src:q.text,out:r,sl:q.from,tl:q.to,done:true,chua:!!t.chua||!s()&&(so.HAS_NUM.test(q.text)||so.thuoc(q.text).length>0)});if(k)t.doubt=k;show(t);
  return speak(t,k||undefined);
}
async function finish(u){
  const n=++sayN,mine=()=>n===sayN&&on,s0=lv.s;u.end=performance.now();for(const d of Object.values(u.side))d.im=0;lv.busy=true;draw();
  if(!u.tat||u.them)taiTat(u);imLang(u);
  const quiet=shut().then(()=>{u.tatMic=performance.now()}),qua=()=>performance.now()-u.end,co=()=>u.tai||u.tam||Object.values(u.side).some(d=>d.src||d.out);
  let k=null;while(mine()&&lv.s===s0&&(k=kiem(u),!k?.im&&(!u.win?.pcm.length||k==='cho'))&&qua()<(co()?4500:2200))await sleep(15);
  await quiet;if(!mine())return;if(k==='cho')k=null;u.phat=true;
  if(k?.im){lv.busy=false;u.bo=true;if(u.t)drop(u.t);return endLive(u,mine)}
  const w=u.win;
  if(w&&(w.pcm.length||w.out.trim())&&lv.s===s0){
    if(!k&&w.pcm.length){lv.busy=false;speaking=true;draw();await playPcm(u,()=>mine()&&!(k=[kiem(u)].find(x=>x&&x!=='cho')))}
    else while(mine()&&!k&&!over(u)){await sleep(30);k=[kiem(u)].find(x=>x&&x!=='cho')}
    if(!mine())return;
    k||=kiem(u,true);if(k?.lai&&xin(u))return dichLai(u,mine);lv.busy=speaking=false;const t=u.t;t.done=true;
    if(k?.bo){u.bo=true;drop(t);if(!k.im)hint('Nghe chưa rõ, xin nói lại');return endLive(u,mine)}
    if(k){t.doubt=k;show(t);return speak(t,k)}
    return w.pcm.length?endLive(u,mine):speak(t);
  }
  if(!co()){lv.busy=false;return endLive(u,mine)} // không có lời nào
  if(so&&u.xong&&u.tai.trim()&&xin(u))return dichLai(u,mine); // có lời chép mà chưa có bản dịch
  const h=turn(u.snd);send(h);while(mine()&&!h.done)await sleep(30); // Google không dịch trực tiếp được thì gửi cả câu
  if(!mine())return kill(h);lv.busy=false;const t=u.t;if(lv.u===u)lv.u=null;
  u.bo=true;if(t)drop(t);h.on=true;turns.push(h);pre=Promise.resolve();settle(h);
}
async function endLive(u,mine){if(u.t)u.t.done=true;speaking=false;taiMoi();alive();draw();vang=u.t&&!u.bo?u.t.out||'':'';await sleep(80+Math.min(400,(ctx?.outputLatency||0)*1000));if(!mine())return;moLai=performance.now();if(!muted)micOn();else draw()}
async function playPcm(u,mine){
  route('playback');if(!ctx||ctx.state==='closed'){ctx=new AC();node=null}if(ctx.state!=='running')await soon(ctx.resume(),600);
  const c=ctx,q=u.win.pcm;let at=c.currentTime+.04,i=0;
  while(mine()){
    while(i<q.length){const x=q[i++],b=c.createBuffer(1,x.length,24000),k=c.createBufferSource();b.copyToChannel(x,0);k.buffer=b;k.connect(c.destination);at=Math.max(at,c.currentTime+.02);if(i===1)kip('dịch trong lúc nói',u);k.start(at);at+=b.duration;lv.nodes.push(k)}
    if(over(u)&&c.currentTime>=at&&(u.het=u.win.im>=du2(u),true)||c.state!=='running'&&performance.now()-u.end>60000)break;await sleep(15);
  }
  if(!mine())for(const k of lv.nodes)try{k.stop()}catch{}
  lv.nodes=[];
}
function hushPcm(){for(const k of lv.nodes)try{k.stop()}catch{}lv.nodes=[];lv.busy=false}

// ---------- quả cầu theo âm lượng ----------
let amp=0;
(function beat(){
  requestAnimationFrame(beat);const v=on&&live&&!speaking?inLv:0;
  amp+=(Math.min(1,Math.sqrt(v)*2.2)-amp)*.3;if(amp<.004)amp=0;for(const i of['orb','tay'])$(i).style.setProperty('--lv',amp.toFixed(3));
})();
draw();
