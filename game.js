export const BATTLE_LIMIT=60;
export const weapons={dagger:{name:'匕首',pace:1,mult:1},sword:{name:'剑',pace:1.5,mult:1.5},axe:{name:'斧',pace:2,mult:2}};
export const skills={
 drain:{name:'血契',prefix:'吸血',pace:2,duration:1.2,desc:'持续1.2秒，队内攻击者每次攻击回复12生命'},
 haste:{name:'疾风',prefix:'快嘴',pace:1.8,desc:'立即推进其他存活队友剩余读条的50%，不影响自身'},
 assist:{name:'帮助',prefix:'助手',pace:1,desc:'其他存活队友中读条秒数最低者进度+0.5秒'},
 heal:{name:'回春',prefix:'妈咪',pace:3,desc:'全体未倒下队友立即回复22生命'},
 enchant:{name:'附魔',prefix:'附伤',pace:1.5,duration:1,desc:'持续1秒，全队攻击额外造成10伤害'},
 sharpen:{name:'磨刀',prefix:'磨刀',pace:3,desc:'每位队友下次攻击的物理伤害翻倍，不叠层'},
 disrupt:{name:'损害',prefix:'害人',pace:2,desc:'敌方全体读条进度减少0.5秒，最低为0'}
};
export const surnames=['刘','张','白','李','王','赵','陈','林','周','吴','徐','孙','胡','朱','高','何','郭','马','罗','梁','宋','郑','谢','韩','唐','冯','于','董','萧','程','曹','袁','邓','许','沈','曾','彭','陆','苏','叶'];
let id=0;
export function recruit(rng=Math.random){const skill=Object.keys(skills)[Math.floor(rng()*7)],surname=surnames[Math.floor(rng()*surnames.length)];const prime=37+Math.floor(rng()*4);return {id:++id,prime,baseLevel:30,name:skills[skill].prefix+surname,age:30+Math.floor(rng()*4),limit:52+Math.floor(rng()*5),unlock:prime+7,skill,weapon:Object.keys(weapons)[Math.floor(rng()*3)],power:22+Math.floor(rng()*7),vigor:95+Math.floor(rng()*16)};}
export function stats(c){const prime=c.prime??37,base=c.baseLevel??30;const growth=Math.max(0,Math.min(c.age-base,prime-base)),decline=Math.max(0,c.age-prime);return {attack:Math.max(4,c.power+growth*2-decline*2)+(c.attackBonus??0),hp:Math.max(30,c.vigor+growth*5-decline*5)};}
export function generateRoute(rng=Math.random){return Array.from({length:21},(_,i)=>i===20?['boss']:(i===9||i===19)?['gate']:Array.from({length:2+Math.floor(rng()*2)},()=>['fight','recruit','event'][Math.floor(rng()*3)]));}
export function generateCampaignRoute(rng=Math.random){return [['introSolo'],['introRecruit'],['introNotes'],['introDuo'],...generateRoute(rng)];}
export function createIntroBattle(team,duo=false){const b=createBattle(team,0,false,()=>duo?.6:0);for(const e of b.enemies){e.hp=e.maxHp=duo?260:280;e.attack=duo?7:6;}return b;}
export function ageRoster(roster,amount,ids=roster.map(c=>c.id)){const selected=new Set(ids);const dead=[];for(const c of roster){if(selected.has(c.id))c.age+=amount;if(c.age>=c.limit)dead.push(c);}return {alive:roster.filter(c=>c.age<c.limit),dead};}
export function enemyCount(stage,rng=Math.random){const t=Math.max(0,Math.min(1,stage/20));const weights=[.55*(1-t)+.03*t,.35*(1-t)+.12*t,.08*(1-t)+.4*t,.02*(1-t)+.45*t];let r=rng();for(let i=0;i<4;i++){r-=weights[i];if(r<0)return i+1;}return 4;}
export function createBattle(team,stage,boss=false,rng=Math.random){const count=boss?4:enemyCount(stage,rng);return {allies:team.map((c,i)=>{const pace=effectivePace(c);return {...c,...stats(c),maxHp:stats(c).hp,pace,charge:pace*((i*.237+.11)%.65),actions:0,damage:0,kills:0,sharpened:false};}),enemies:Array.from({length:count},(_,i)=>{const hp=boss&&i===0?550:Math.round((720+stage*15)/count);return {name:boss&&i===0?'终钟守卫':['荒原游魂','巡路石像','残响','铁卫'][i],hp,maxHp:hp,attack:boss?17:8+stage*.35,pace:Math.max(2.2,3.3-stage*.025+i*.15),charge:.17+i*.41,actions:0};}),focus:null,time:0,buffs:{drain:0,enchant:0},events:[],visuals:[],visualId:0,result:null};}
export function settleGrowth(roster,b){if(b.growthSettled||!b.result)return null;b.growthSettled=true;const reports=[];let kills=0;for(const fighter of b.allies){kills+=fighter.kills??0;const c=roster.find(x=>x.id===fighter.id);if(!c)continue;const before={...c};c.age+=1+(fighter.kills??0);reports.push({before,after:{...c},kills:fighter.kills??0,dead:c.age>=c.limit});}return {reports,xp:kills*2,alive:roster.filter(c=>c.age<c.limit)};}
export function enterRoom(state){if(state.enteredRoom===state.step)return [];state.enteredRoom=state.step;const result=ageRoster(state.roster,1);state.roster=result.alive;state.active=state.active.map(id=>state.roster.some(c=>c.id===id)?id:null);return result.dead;}
export function tick(b,dt){let remaining=dt;while(remaining>1e-8&&!b.result){const step=Math.min(.02,remaining);stepBattle(b,step);remaining-=step;}return b;}
function stepBattle(b,dt){
 if(b.focus!=null&&!(b.enemies[b.focus]?.hp>0))b.focus=null;b.time=Math.min(BATTLE_LIMIT,b.time+dt);
 b.enemyBuffs??={drain:0,enchant:0};b.visuals??=[];b.visuals=b.visuals.filter(e=>b.time-e.time<1.2);
 const visual=(a,targets,label)=>{if(!targets.length)return;const key=x=>b.allies.includes(x)?'a'+b.allies.indexOf(x):'e'+b.enemies.indexOf(x);const source=key(a);b.visuals.push({id:++b.visualId,time:b.time,source,targets:targets.map(key),label,kind:source[0]==='e'?(targets.every(x=>b.enemies.includes(x))?'enemyBuff':'incoming'):targets.every(x=>b.allies.includes(x))?'buff':'outgoing'});};
 for(const buffs of [b.buffs,b.enemyBuffs])for(const k in buffs)buffs[k]=Math.max(0,buffs[k]-dt);
 const note=t=>{b.events.unshift(t);b.events=b.events.slice(0,8);};
 const ready=[];
 for(const [team,buffs] of [[b.allies,b.buffs],[b.enemies,b.enemyBuffs]])for(const a of team){if(a.hp<=0)continue;a.hp=Math.min(a.maxHp,a.hp+(a.regen??0)*dt);a.charge+=dt;if(a.charge+1e-8>=a.pace)ready.push(a);}
 for(const a of ready){if(a.hp<=0||a.charge+1e-8<a.pace)continue;const enemy=b.enemies.includes(a),own=enemy?b.enemies:b.allies,opp=enemy?b.allies:b.enemies,buffs=enemy?b.enemyBuffs:b.buffs;a.charge=Math.max(0,a.charge-a.pace);a.actions++;
 if(a.skill&&a.age>=a.unlock){switch(a.skill){
 case 'haste':{const targets=own.filter(x=>x!==a&&x.hp>0&&x.charge<x.pace);for(const x of targets)x.charge+=Math.max(0,x.pace-x.charge)*.5;visual(a,targets,'读条推进');break;}
 case 'heal':{const targets=own.filter(x=>x.hp>0&&x.hp<x.maxHp);for(const x of targets)x.hp=Math.min(x.maxHp,x.hp+22);visual(a,targets,'回血');break;}
 case 'assist':{const x=own.filter(x=>x!==a&&x.hp>0).sort((x,y)=>x.charge-y.charge)[0];if(x){const before=x.charge;x.charge=Math.min(x.pace,x.charge+.5);if(x.charge>before)visual(a,[x],'帮助');}break;}
 case 'sharpen':{const targets=own.filter(x=>x.hp>0&&!x.sharpened);for(const x of targets)x.sharpened=true;visual(a,targets,'磨刀');break;}
 case 'disrupt':{const targets=opp.filter(x=>x.hp>0&&x.charge>0);for(const x of targets)x.charge=Math.max(0,x.charge-.5);visual(a,targets,'读条削减');break;}
 default:buffs[a.skill]=skills[a.skill].duration;visual(a,own.filter(x=>x.hp>0),skills[a.skill].name);
 }note(`${a.name} · ${skills[a.skill].name}`);continue;}
 const focused=!enemy&&b.focus!=null?b.enemies[b.focus]:null;const target=focused?.hp>0?focused:opp.find(x=>x.hp>0);if(!target)continue;
 const dmg=Math.round(a.attack*(a.weapon?weapons[a.weapon].mult:1)*(a.sharpened?2:1))+(buffs.enchant>0?10:0);a.sharpened=false;const actual=Math.min(target.hp,dmg);if(!enemy)a.damage+=actual;target.hp=Math.max(0,target.hp-dmg);if(!enemy&&target.hp===0)a.kills=(a.kills??0)+1;
 visual(a,[target],buffs.enchant>0?'攻击·附伤':'攻击');
 if(buffs.drain>0){const before=a.hp;a.hp=Math.min(a.maxHp,a.hp+12);if(a.hp>before)visual(a,[a],'吸血');}
 if(target.medkit&&target.hp>0&&target.hp<target.maxHp*.3){target.hp=Math.min(target.maxHp,target.hp+target.maxHp*.4);target.medkit=false;note(`${target.name} · 急救包触发`);}
 note(`${a.name} 攻击 ${target.name} −${actual}`);
 }
 if(b.enemies.every(e=>e.hp<=0))b.result='win';else if(b.allies.every(a=>a.hp<=0)||b.time>=BATTLE_LIMIT)b.result='lose';
}
export function effectivePace(c){return Math.max(.5,(c.age>=c.unlock?skills[c.skill].pace:weapons[c.weapon].pace)-(c.paceReduction??0));}
export const rewards={bandage:{name:'绷带',desc:'指定角色永久获得每秒恢复 2 点生命；仅战斗中生效，不复活倒下者。'},medkit:{name:'急救包',desc:'下一场战斗，首位出战队员首次受到非致命伤后生命低于30%时，回复40%最大生命。每场最多触发一次。'},tongue:{name:'一本绕口令',desc:'指定角色永久缩短读条 0.2 秒；武器与功能技能均有效，最低 0.5 秒。'},clock:{name:'反方向的钟',desc:'指定角色等级降低2级，最低30级；回到解锁等级前会恢复武器攻击。'},heart:{name:'心脑方',desc:'指定角色等级上限永久增加1级。'},resin:{name:'松脂',desc:'指定角色攻击力永久增加5点，独立于等级衰减。'}};
export function applyReward(c,key){if(key==='bandage')c.regen=(c.regen??0)+2;if(key==='tongue')c.paceReduction=(c.paceReduction??0)+.2;if(key==='clock')c.age=Math.max(c.baseLevel??30,c.age-2);if(key==='heart')c.limit++;if(key==='resin')c.attackBonus=(c.attackBonus??0)+5;return c;}
export function addRival(b,c){const base=createBattle([c],0).allies[0];b.enemies.unshift({...base,damage:0});b.enemies=b.enemies.slice(0,4);return b;}

export const nodes={introSolo:{name:'荒原初战',icon:'⚔',desc:'前方有一名敌人'},introRecruit:{name:'耳边传来一个亲切的声音',icon:'?',desc:'有人在路旁呼唤你'},introNotes:{name:'随机事件',icon:'?',desc:'未知的遭遇 · 进入后揭晓'},introDuo:{name:'结伴迎敌',icon:'⚔',desc:'两名敌人挡住了去路'},event:{name:'随机事件',icon:'?',desc:'未知的遭遇 · 进入后揭晓'},fight:{name:'荒原交锋',icon:'⚔',desc:'自动战斗 · 每击杀+2经验 · 战后成长与效果奖励'},recruit:{name:'偶遇同行者',icon:'✦',desc:'随机遇见 3 位角色 · 选择 1 位'},study:{name:'旧日手记',icon:'▤',desc:'获得 6 经验，留待分配'},years:{name:'流年之风',icon:'◷',desc:'包括后备，全员等级 +2 · 获得 3 经验'},gate:{name:'岁月关隘',icon:'⌛',desc:'花完库存经验才能通过'},boss:{name:'终钟之庭',icon:'♜',desc:'最终自动战斗 · 击败终钟守卫'}};


export function recoverAfterBattle(b){if(!b.result)return;for(const a of b.allies){a.hp=a.maxHp;a.charge=0;a.sharpened=false;}for(const k in b.buffs)b.buffs[k]=0;}
