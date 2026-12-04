const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/index.html','utf8');const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]);scripts.forEach(x=>new vm.Script(x));
const nodes={};function el(id){return nodes[id]??=( {textContent:'',innerHTML:'',style:{},disabled:false,open:false,scrollLeft:0,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},showModal(){this.open=true},close(){this.open=false}} )}
let initialized=false,requests=[];const state={kids:[{name:'甲',img:'',tasks:[],e:[]},{name:'乙',img:'',tasks:[],e:[]}],cost:10,prizes:['礼物']};
let saved;
class TestDate extends Date{
  constructor(...args){super(...(args.length ? args : [2026,11,31,12]));}
}
const context={console,Date:TestDate,JSON,String,Math,clearTimeout,setTimeout(fn,ms){return setTimeout(fn,ms).unref()},setInterval(){},localStorage:{getItem(){return null},setItem(){}},window:{addEventListener(){}},document:{getElementById:el,querySelector:()=>el('main'),hidden:false},fetch:async(path,args)=>{
  requests.push(path);
  if(path==='/api/state'&&args?.method==='POST')saved=JSON.parse(args.body).state;
  return {ok:true,status:200,json:async()=>path==='/api/auth'?{ok:true}:{version:1,state}};
}};
vm.runInNewContext(scripts[0],context);
setTimeout(async ()=>{
  assert(el('childSummary0').innerHTML.includes('甲'));
  assert(el('childSummary1').innerHTML.includes('乙'));
  assert.match(html,/id="childSummary0"[^\n]*id="mt"[^\n]*id="childSummary1"/);
  assert(!html.includes('<h1 class="brand"'));
  assert(!el('cards').innerHTML.includes('每天左半'));
  assert.equal(el('main').inert,false);
  assert.equal(el('mt').textContent,'12月');
  assert.equal((el('cards').innerHTML.match(/class="day\b/g)||[]).length,31);
  assert.match(el('cards').innerHTML,/data-d="2026-12-01"/);
  assert.match(el('cards').innerHTML,/data-d="2026-12-31"/);
  el('next').onclick();
  assert.equal(el('mt').textContent,'1月');
  assert.doesNotMatch(el('cards').innerHTML,/2026-12-28/);
  el('prev').onclick();
  assert.equal(el('mt').textContent,'12月');
  assert.doesNotMatch(html,/id="bGame"|id="bDraw"/);
  el('bShop').onclick();
  assert.match(el('db').innerHTML,/<span>礼物<\/span><button[^>]*data-shop-gift="0"/);
  assert.doesNotMatch(el('db').innerHTML,/type="password"/);
  state.prizes.push('拼图');
  el('bShop').onclick();
  assert.match(el('db').innerHTML,/<span>拼图<\/span><button[^>]*data-shop-gift="1"/);
  state.prizes.pop();
  for(const id of ['bParent']){
    el(id).onclick();
    assert(el('db').innerHTML.includes('type="password"'));
    assert(el('dlg').open);
  }
  el('dlg').querySelector=selector=>selector==='form'?el('form'):{focus(){}};
  el('f1').value='sample';
  el('dok').onclick({preventDefault(){}});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.match(el('db').innerHTML,/data-nm="0"/);
  assert.doesNotMatch(el('db').innerHTML,/data-nm="1"|id="npz"/);
  const click=dataset=>el('db').onclick({target:{closest:()=>({dataset})}});
  click({a:'parent-section',section:'1'});
  assert.match(el('db').innerHTML,/data-nm="1"/);
  click({a:'avatar-frame',i:'1',frame:'sun'});
  assert.match(el('db').innerHTML,/class="m frame-sun"/);
  assert.match(el('cards').innerHTML,/class="m frame-sun"/);
  assert.equal(saved.kids[1].avatarFrame,'sun');
  assert.equal(saved.kids[0].avatarFrame,undefined);
  click({a:'parent-section',section:'gifts'});
  assert.match(el('db').innerHTML,/id="npz"/);
  assert.doesNotMatch(el('db').innerHTML,/data-nm=/);
  await new Promise(resolve=>setTimeout(resolve,0));
  el('bBonus').onclick();
  assert.doesNotMatch(el('db').innerHTML,/type="password"/);
  assert.match(el('db').innerHTML,/甲.*乙/);
  click({a:'bonus-kid',i:'0'});
  assert.match(el('db').innerHTML,/做家务.*做计算.*做英语.*做运动.*百词斩.*小帮手/);
  click({a:'submit-bonus',bonus:'-1',i:'0',day:'2026-12-31'});
  click({a:'submit-bonus',bonus:'-1',i:'0',day:'2026-12-31'});
  assert.equal(state.kids[0].e.length,1);
  assert.equal(saved.kids[0].e[0].s,'wait');
  assert.equal(saved.kids[0].e[0].p,1);
  assert.match(el('childSummary0').innerHTML,/⭐ 0/);
  await new Promise(resolve=>setTimeout(resolve,0));
  click({a:'parent-section',section:'0'});
  assert.match(el('db').innerHTML,/额外积分：做家务/);
  click({a:'ok',i:'0',j:'0'});
  assert.equal(saved.kids[0].e[0].s,'ok');
  assert.match(el('childSummary0').innerHTML,/⭐ 1/);
  console.log('PASS: settings, frames, password-free bonus submission, duplicate guard, parent approval and balance');
},30);
