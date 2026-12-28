module.exports=async({page,frame,tap,press,assert,shot})=>{
 const state=await page.evaluate(()=>{
   const scene=window.__QA_STAGES__.dream_space;
   const visible=name=>{
     let o=scene.root.getObjectByName(name);
     if(!o)return false;
     while(o){if(!o.visible)return false;o=o.parent}return true;
   };
   const checks=()=>['Hero_Missile_Launcher','Hero_Submarine_Zone','SEAT_Campfire_01','Tent_Carpet','Tent_Door','Tent_Bear'].map(visible);
   const details=checks();scene.setDetailLevel(0);scene._applyDetailImmediate(0);
   const overview=checks();scene.setDetailLevel(1);scene._applyDetailImmediate(1);
   return {details,overview,removed:['Merch_Showcase_Zone','Zone_Merch_Booth','Zone_Apparel_Rack'].map(n=>!scene.root.getObjectByName(n)),
    pond:scene.root.getObjectByName('Ground_Camp_Pad').children.some(n=>n.material.name==='mat_pond_blue'&&n.visible),
    actions:[...new Set(scene.clickables.map(n=>n.userData.dreamAction))]};
 });
 console.log(state);
 assert([...state.details,...state.overview,...state.removed,state.pond].every(Boolean));
 assert(!state.actions.includes('merch_item'));
 for(const act of ['tent','missile','submarine','campfire','soccer_ball','camp_vending'])assert(state.actions.includes(act));
 await frame(4);
 const point=(name,xyz)=>page.evaluate(({name,xyz})=>{
    const o=window.__QA_STAGES__.dream_space.root.getObjectByName(name);
    const v=o.localToWorld(o.position.clone().fromArray(xyz||[0,0,0])).project(window.__QA_CTX__.perspCam);
    return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];
 },{name,xyz});
 await shot('正面');
 const rewardState=()=>page.evaluate(()=>{
   const p=JSON.parse(localStorage.getItem('lyu_player_profile_v1'));
   return {count:p.rewardGrants.filter(id=>id==='exp_dream_space').length,tickets:p.stats.gachaTickets};
 });
 const before=await rewardState();
 for(const [name,pos] of [['Camp_Tent_Jelly',[0,2.56,.44]],['Tent_Carpet'],['Tent_Door'],['Tent_Host'],['Tent_Rack_-1'],['Tent_Rack_1']]){
   const xy=await point(name,pos);console.log('click',name,xy);
   await tap(...xy);
   await page.locator('dialog.merch-gallery[open] .merch-stall').waitFor({timeout:9000}).catch(async e=>{await shot('热区检查');throw e;});
   assert.equal(await page.locator('[data-item]').count(),19);
   await press('.merch-close');
 }
 const after=await rewardState();
 assert.equal(after.count,1);
 assert.equal(after.tickets,before.tickets+(before.count?0:1));
 console.log('all entrance targets verified, one reward for repeated visits',before,after);
};
