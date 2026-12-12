from pathlib import Path
from modules.bonus.integrate import apply as add_bonus
from modules.calendar.integrate import apply as add_calendar
from modules.layout.integrate import apply as add_layout
from modules.parent.integrate import apply as add_parent
from modules.rank.integrate import apply as add_rank
from modules.shop.integrate import apply as add_shop
from modules.dashboard.integrate import apply as add_dashboard
from modules.tokens.integrate import apply as add_tokens
src = Path(__file__).with_name('source.html')
s=src.read_text(encoding='utf-8')
s=s.replace('<title>聖塔莫妮卡碼頭的夕陽摩天輪</title>','<title>FamilyPoints</title>')
s=s.replace('<main class="wrap">','<main class="wrap" inert><p id="syncStatus" role="status">正在连接家庭数据…</p>')
s=s.replace('<div class="mnav">','<div class="family-row" id="familyNames"><div id="childSummary0" class="sc h0"></div><div class="mnav">',1)
s=s.replace('<span class="mt" id="mt"></span><button class="nav" id="next" type="button">▶</button></div>','<span class="mt" id="mt"></span><button class="nav" id="next" type="button">▶</button></div><div id="childSummary1" class="sc h1"></div></div>')
rank='    <button type="button" id="bRank">🏆 本月排行</button>\n'
s=s.replace(rank,'').replace('<nav class="actions" aria-label="功能入口">','<nav class="actions" aria-label="功能入口">\n'+rank.rstrip())
s=s.replace('<dialog id="dlg"><form method="dialog">','<dialog id="dlg"><button id="dcancel" type="button" aria-label="关闭弹窗">×</button><form method="dialog">')
s=s.replace('<button id="dcancel" type="button">取消</button>','')
s=s.replace(";$('dcancel').textContent=okText===false?'关闭':'取消';",";$('dok').disabled=false;")
s=s.replace("h='<div class=\"kids2\">'","h=''")
start=s.index(' S.kids.forEach(function(k,i){h+=')
end=s.index('\n for(var d=',start)
s=s[:start]+''' S.kids.forEach(function(k,i){
   $('childSummary'+i).innerHTML='<b>'+esc(k.name)+'</b> ⭐ '+bal(k)+' <small>今天 '+doneN(k,T)+'/'+k.tasks.length+'</small>';
 });
 h='<div class="cw"><div class="strip" id="strip">';'''+s[end:]
start=s.index("$('bParent').onclick=function()")
end=s.index('\nfunction opts()',start)
s=s[:start]+"$('bParent').onclick=function(){gate('家长设置',settings)};"+s[end:]
s=s.replace("var st=dlg.scrollTop;modal('⚙️ 家长设置',h,false);dlg.scrollTop=st", "var st=dlg.querySelector('form').scrollTop;modal('⚙️ 家长设置',h,false);dlg.querySelector('form').scrollTop=st")
start=s.index('function save(){')
end=s.index('\nvar ym=',start)
s=s[:start]+'''var version=0,ready=false,saving=false,queued=false,blocked=false;
try{if(localStorage.getItem(KEY)&&!localStorage.getItem(KEY+'.before-cloud'))localStorage.setItem(KEY+'.before-cloud',localStorage.getItem(KEY))}catch(e){}
function status(t){var el=document.getElementById('syncStatus');el.textContent=t;el.hidden=!t}
function cache(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function save(){cache();if(!ready||blocked)return;queued=true;flush()}
async function flush(){if(saving||!queued||blocked)return;saving=true;queued=false;status('正在保存…');var snapshot=JSON.stringify(S);
 try{var r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:version,state:JSON.parse(snapshot)})});
 if(!r.ok)throw new Error(r.status===409?'另一台设备已修改数据。当前修改已留在此浏览器，请刷新后查看最新数据。':r.status===401?'登录已过期，请刷新并重新验证。':'保存失败，当前修改已留在此浏览器。请检查网络后刷新。');
 var d=await r.json();version=d.version;status('已保存到服务器');
 }catch(e){blocked=true;try{localStorage.setItem(KEY+'.unsynced.'+Date.now(),JSON.stringify(S))}catch(_){}status(e.message);document.querySelector('main').inert=true;modal('数据未同步','<p>'+esc(e.message)+'</p>',false)}
 finally{saving=false;if(queued&&!blocked)flush()}}
const verificationKey = KEY + '.verifiedUntil';
const verificationDuration = 30 * 60 * 1000;
let verifiedUntil = 0;
function rememberVerification(until) {
  verifiedUntil = until;
  try { localStorage.setItem(verificationKey, String(until)); } catch (_) {}
}
function recentlyVerified() {
  try { verifiedUntil = Number(localStorage.getItem(verificationKey) ?? verifiedUntil); } catch (_) {}
  const remaining = verifiedUntil - new Date().getTime();
  return remaining > 0 && remaining <= verificationDuration;
}
function gate(title,next){modal(title,'<input type="password" id="f1" inputmode="numeric" autocomplete="off" placeholder="请输入家长密码" aria-label="家长密码" autofocus><p id="authError" role="alert"></p>','验证',function(){
 var input=$('f1');$('dok').disabled=true;
 fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:input.value})}).then(async function(r){var d=await r.json();if(!dlg.open||$('f1')!==input)return;if(!r.ok)throw new Error(d.error||'验证失败');rememberVerification(new Date().getTime()+verificationDuration);dlg.close();next()}).catch(function(e){if(dlg.open&&$('f1')===input){$('authError').textContent=e.message;$('dok').disabled=false}});return false},true);}
async function boot(){try{var r=await fetch('/api/state');if(r.status===401){rememberVerification(0);gate('FamilyPoints · 家庭验证',boot);return}if(!r.ok)throw new Error('暂时无法读取服务器数据，请刷新重试');var d=await r.json();version=d.version;if(d.state){S=d.state;cache()}ready=true;document.querySelector('main').inert=false;render();status('');if(!d.state)save()}catch(e){status(e.message)}}
setInterval(async function(){if(!ready||saving||queued||blocked||dlg.open||document.hidden)return;try{var r=await fetch('/api/state');if(r.status===401){ready=false;document.querySelector('main').inert=true;boot();return}if(!r.ok)return;var d=await r.json();if(d.state&&d.version>version){S=d.state;version=d.version;cache();render();status('已同步最新数据')}}catch(e){}},5000);
window.addEventListener('beforeunload',function(e){if(saving||queued){e.preventDefault();e.returnValue=''}});
'''+s[end:]
s=s.replace('render()})();', 'boot()})();',1)
# An active draw cannot continue writing into a different modal after it closes.
css='''
.family-row{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:12px;align-items:center;padding:4px 0}.family-row .sc{min-width:0;overflow-wrap:anywhere}.family-row .mt{font-size:16px;min-width:6em;white-space:nowrap}.family-row .mnav{gap:4px}.family-row .nav{padding:5px 10px}#syncStatus{font:12px var(--font-ui);margin:0;color:var(--page-muted)}
#dlg{overflow:visible;padding:0;max-height:none;width:min(calc(100vw - 48px),560px)}#dlg form{padding:18px;max-height:calc(100dvh - 150px);overflow:auto;border-radius:10px}#dlg #dcancel{position:absolute;right:-14px;top:-48px;width:40px;height:40px;padding:0;font-size:28px;line-height:32px;background:var(--cream);box-shadow:2px 2px 0 var(--ink)}#dlg menu:has(#dok[style*="none"]){display:none}
@media(max-width:640px){.family-row{gap:6px}.family-row .sc{padding:5px 4px;font-size:12px}.family-row .sc small{display:block}.family-row .mt{min-width:5.5em;font-size:13px}.family-row .nav{font-size:13px;padding:5px}.family-row .mnav{gap:1px}}
'''
s=s.replace('</style>',css+'</style>',1)
s=s.replace('var d=await r.json();if(d.state&&d.version>version)', 'var d=await r.json();if(saving||queued||blocked||dlg.open)return;if(d.state&&d.version>version)')

start = s.index('function settings(){')
end = s.index("$('db').onclick=", start)
settings_js = Path(__file__).with_name('parent-settings.js').read_text(encoding='utf-8')
s = s[:start] + settings_js + "\n" + s[end:]
s = s[:s.index(" else if(a==='dp')")] + s[s.index(" else if(a==='draw')"):]
s = s[:s.index(" else if(t.dataset.pz")] + s[s.index(" else if(t.dataset.up"):]
old_avatar = """<div class="m">'+(kk.img?'<img class="ph" alt="" src="'+kk.img+'">':face(ok))+'</div>"""
assert old_avatar in s
s = s.replace(old_avatar, "'+avatar(kk,ok)+'", 1)
s = s.replace(" if(a==='ok'||a==='no')", """ if(a==='parent-section'){
   parentSection=b.dataset.section;
   dlg.querySelector('form').scrollTop=0;
   settings();
   dlg.querySelector('[data-section="'+parentSection+'"]')?.focus();
   return;
 }
 if(a==='avatar-frame'){
   if(!k || !avatarFrames.some(frame => frame.id === b.dataset.frame))return;
   k.avatarFrame=b.dataset.frame;
   save();render();settings();
   dlg.querySelector('[data-frame="'+k.avatarFrame+'"]').focus();
   return;
 }
 if(a==='ok'||a==='no')""", 1)
s = s.replace("S.kids[+t.dataset.nm].name=t.value.trim()||'宝贝';save();render()", """var kid=S.kids[+t.dataset.nm];kid.name=t.value.trim()||'宝贝';
  dlg.querySelector('[data-section="'+t.dataset.nm+'"]').textContent=kid.name;
  dlg.querySelector('[data-a="profile-child"][data-i="'+t.dataset.nm+'"]').textContent=kid.name;save();render()""")
s = s.replace("else if(t.dataset.up!==undefined&&t.files[0]){var i=+t.dataset.up;readImg(t.files[0],function(u){S.kids[i].img=u;save();render();settings()})}",
              "else if(t.dataset.up!==undefined&&t.files[0])uploadAvatar(t)")
s = s.replace('</style>', '''
.day{flex-basis:128px}
.m{width:50px;height:50px;position:relative;box-sizing:border-box;border-radius:50%;flex:none}
.m:not(.frame-plain){padding:3px;background:var(--avatar-edge)}
.m:not(.frame-plain) .ph{border:0}
.frame-sun{--avatar-edge:repeating-conic-gradient(#d98a25 0deg 15deg,#f9cf5d 15deg 30deg)}
.frame-flower{--avatar-edge:repeating-conic-gradient(#d76d9b 0deg 20deg,#ffd2df 20deg 40deg)}
.frame-candy{--avatar-edge:repeating-conic-gradient(#cb537e 0deg 25deg,#fff3dd 25deg 50deg)}
.frame-star{--avatar-edge:repeating-conic-gradient(#7757b3 0deg 18deg,#e4cdff 18deg 36deg)}
.frame-rainbow{--avatar-edge:conic-gradient(#e46d71,#e6b443,#70a984,#648cce,#a577bd,#e46d71)}
.m .frame-charm,.sp .m .frame-charm{position:absolute;right:-2px;bottom:-3px;background:transparent;border:0;min-height:0;padding:0;line-height:1;font-size:15px;pointer-events:none;filter:none}
.parent-buttons,.parent-identity{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.parent-profile{margin-top:10px}
#dlg .parent-buttons button[aria-pressed="true"]{background:var(--ink);color:var(--cream)}
</style>''', 1)

s = s.replace('<button type="button" id="bDraw">🎰 进入抽奖</button>',
              '<button type="button" id="bBonus">额外积分</button>', 1)
s = s.replace('    <button type="button" id="bGame">🎮 进入游戏</button>\n', '', 1)
start = s.index("$('bGame').onclick=")
end = s.index("$('bShop').onclick=", start)
s = s[:start] + s[end:]
start = s.index("$('bShop').onclick=")
end = s.index("$('bRank').onclick=", start)
s = s[:start] + """$('bShop').onclick=function(){
 const gifts=S.prizes.map(name=>'<li class="rv">'+esc(name)+'</li>').join('');
 modal('🛒 兑换商店',gifts ? '<ul class="shop-gifts">'+gifts+'</ul>' : '<p>家长还没添加礼物。</p>',false);
};
""" + s[end:]
start = s.index("$('bDraw').onclick=")
end = s.index('boot()})();', start)
s = s[:start] + Path(__file__).with_name('bonus-points.js').read_text(encoding='utf-8') + '\n' + s[end:]
s = s.replace(" else if(a==='draw'){draw(i);return}", """ else if(a==='bonus-menu'){showBonusDay();return}
 else if(a==='bonus-activity'){chooseBonusChild(Number(b.dataset.bonus));return}
 else if(a==='submit-bonus'){submitBonus(Number(b.dataset.bonus),k);return}""")

s = s.replace("$('mt').textContent=y+'年'+(m+1)+'月';", "$('mt').textContent=(m+1)+'月';", 1)
s = s.replace('id="prev" type="button"', 'id="prev" type="button" aria-label="上个月"')
s = s.replace('id="next" type="button"', 'id="next" type="button" aria-label="下个月"')
s = s.replace('</style>', '.shop-gifts{margin:0;padding:0;list-style:none}\n</style>', 1)
for integrate in (add_tokens, add_calendar, add_bonus, add_shop, add_rank, add_parent, add_layout, add_dashboard):
    s = integrate(s)
Path(__file__).with_name('index.html').write_text(s,encoding='utf-8')
