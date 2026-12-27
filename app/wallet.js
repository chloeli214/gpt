(()=>{
  'use strict';
  const M=ML,{S,T,h,btn}=M;
  const labels={
    login:['Daily gift','登入禮物'],badge:['Milestone','里程碑'],weekly:['Challenge','週挑戰'],bonus:['Surprise','驚喜'],
    opening:['Carried balance','原有餘額'],lesson:['Lesson','課程'],sound:['Listening','聽力'],
    game:['Game','遊戲'],chat:['Chat','對話'],writing:['Diary','日記'],review:['Review','複習'],
    mission:['Mission','任務'],birthday:['Birthday','生日'],item:['Shop','商店'],
    companion:['Companion','夥伴'],sticker:['Sticker','貼紙']
  };
  M.book=(id,type,activity,amount)=>{
    const next=S.coins+amount;
    if(!Number.isSafeInteger(next)||next<0||S.ledger.some(row=>row.id===id))return false;
    S.ledger.push({id,type,activity,day:M.day(),amount,status:'committed'});
    S.coins=next;
    return true
  };
  // All changes to inventory, ownership and balance share the same versioned record.
  M.trade=async(id,type,activity,amount,apply)=>{
    if(M.trading||!M.local.writable)return false;
    const {friend,outfit,decor}=S.profile;
    const before={plus:structuredClone(S.plus),coins:S.coins,owned:S.owned.slice(),companions:S.companions.slice(),world:structuredClone(S.world)};
    if(!M.book(id,type,activity,amount))return false;
    M.trading=true;
    try{
      apply();
      await M.local.trade(S);
      return true
    }catch{
      Object.assign(S,before);Object.assign(S.profile,{friend,outfit,decor});
      S.ledger=S.ledger.filter(row=>row.id!==id);
      M.closeDrawer();M.render();
      M.toast(T('Transaction cancelled. Your balance was restored.','交易已取消，已復原餘額。'));
      return false
    }finally{M.trading=false;M.save()}
  };
  M.on('receipts',value=>{
    const page=Math.max(0,Number(value)||0),start=page*10;
    const rows=S.ledger.slice(Math.max(0,S.ledger.length-start-10),S.ledger.length-start).reverse();
    M.drawer(T('Coin history','金幣紀錄'),`<div class="actions">${M.chip(M.cost(S.coins),'butter')}</div>
      <p>${T('Older passes start with their existing balance.','舊版護照沿用原有餘額。')}</p>
      ${rows.map(r=>`<details class="receipt"><summary>${h(r.day)} · ${T(...labels[r.type])} · <b>${r.amount>0?'+':''}${r.amount}</b></summary>
      <small>${h(r.activity)} · ${M.local.writable?T('Recorded','已記錄'):T('Check save status','請確認儲存狀態')}<br>ID · ${h(r.id)}</small></details>`).join('')||T('No transactions yet.','尚無交易。')}
      <div class="actions">${page?btn('receipts',page-1,T('Newer','較新'),'btn outline'):''}${start+10<S.ledger.length?btn('receipts',page+1,T('Older','較舊'),'btn outline'):''}</div>`)
  })
})();
