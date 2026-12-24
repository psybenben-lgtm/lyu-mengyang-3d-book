// Use the normal landing screen, onboarding and district navigation.
module.exports=async({page,frame,shot,mobile})=>{
 const tap=(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const {width,height}=page.viewportSize();
 await frame();
 await tap(Math.round(width*.502),Math.round(height*.815));
 const btn=page.locator('#ob-close-btn');
 await btn.waitFor({state:'visible'}).catch(async e=>{await shot('入口检查');throw e});
 await btn.click();
 const nav=page.locator('.dock-btn[data-dist="dream_space"]');
 await nav.waitFor({state:'visible'});
 console.log('opening district');
 await nav.click();
 await page.waitForFunction(()=>window.__WORLD_DETAIL_LEVEL__()>.94);
 await frame(7);
 await shot('普通入口');
 const card=page.locator('#zone-info-card.open');
 console.log('card',await card.count());
 const pt=mobile?[515,140]:[946,313];
 await tap(...pt);
 await page.locator('dialog.merch-gallery[open] .merch-hd:not([hidden])').waitFor({timeout:18000}).catch(async e=>{await shot('点击检查');throw e});
 await shot('普通入口图册');
 await page.locator('.merch-close').click();
};
