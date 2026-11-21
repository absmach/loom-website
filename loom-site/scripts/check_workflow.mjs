// Run against the local preview. Requires Playwright and a local Chrome installation.
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const url=process.env.LOOM_PREVIEW_URL || 'http://127.0.0.1:3000/';
if(!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw new Error('Use a local preview URL.');
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:1600,height:1200}});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install();
 await page.goto(url);await page.evaluate(()=>document.fonts.ready);
 const demo=page.locator('#workflow-demo'), run=page.locator('#run-demo');
 if(await demo.getByRole('button',{name:'Run example',exact:true}).count()!==1)throw new Error('Duplicate play controls');
 await demo.scrollIntoViewIfNeeded();await page.clock.runFor(100);
 await demo.screenshot({path:join(tmpdir(),'loom-workflow-desktop.png')});
 await run.click();await page.clock.runFor(3600);
 if(await page.locator('[data-node="validate"]').getAttribute('class').then(x=>!x.includes('active')))throw new Error('Tests not active in parallel');
 if(await page.locator('[data-node="review"]').getAttribute('class').then(x=>!x.includes('active')))throw new Error('Review not active in parallel');
 await page.locator('[data-node="build"]').click();
 if(await demo.getAttribute('data-state')!=='paused')throw new Error('Selection did not pause');
 if(await run.innerText()!=='Resume')throw new Error('Pause control out of sync');
 const before=await demo.innerText();await page.clock.runFor(20000);
 if(before!==await demo.innerText())throw new Error('Paused run progressed');
 await run.click();await page.clock.runFor(2200);
 await demo.screenshot({path:join(tmpdir(),'loom-workflow-repair.png')});
 await page.clock.runFor(10000);
 if(await demo.getAttribute('data-state')!=='approval')throw new Error('Did not reach approval');
 await page.clock.runFor(20000);
 if(await demo.getAttribute('data-state')!=='approval')throw new Error('Autoapproved');
 await demo.screenshot({path:join(tmpdir(),'loom-workflow-approval.png')});
 await page.locator('[data-bar="fail"]').click();
 if(!await page.locator('#wf-evidence').innerText().then(x=>x.includes('4 passed · 1 failed')))throw new Error('Failure not retained');
 await page.locator('[data-bar="validate"]').click();
 if(!await page.locator('#wf-evidence').innerText().then(x=>x.includes('5 passed · 0 failed')))throw new Error('Pass missing');
 await run.click();
 if(await demo.getAttribute('data-state')!=='complete')throw new Error('Approval failed');
 await run.click();await page.clock.runFor(1800);await page.locator('#reset-demo').click();await page.clock.runFor(20000);
 if(await demo.getAttribute('data-state')!=='ready' || await page.locator('.wf-time-bar.visible').count())throw new Error('Reset left work running');
 console.log('PASS parallel execution, pause, retained failure, manual approval, replay, reset cancellation');
 for(const [width,height] of [[1440,900],[1366,768],[1280,720],[1024,768],[1366,650],[1280,600]]){
  await page.setViewportSize({width,height});await page.clock.runFor(100);
  const fit=await demo.evaluate(e=>({height:e.getBoundingClientRect().height,available:innerHeight-document.querySelector('.site-header').getBoundingClientRect().height-12,clipped:[...e.querySelectorAll('.wf-node,.wf-inspector')].some(n=>n.scrollHeight>n.clientHeight+1)}));
  if(fit.height>fit.available || fit.clipped)throw new Error('Demo does not fit '+width+'×'+height+': '+JSON.stringify(fit));
 }
 const script=await page.locator('script[src*="/app.js"]').getAttribute('src');
 if(!/\?v=[0-9a-f]{12}$/.test(script))throw new Error('Script is not versioned');
 console.log('PASS single-screen laptop layouts and versioned script');
 for(const width of [1440,1200,1050,900,768,700,390,320]){
  await page.setViewportSize({width,height:1000});await page.clock.runFor(100);
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Page overflow '+width);
  const overflow=await page.locator('.wf-node').evaluateAll(nodes=>nodes.some(n=>n.scrollWidth>n.clientWidth));
  if(overflow)throw new Error('Node overflow '+width);
  if(width===390)await demo.screenshot({path:join(tmpdir(),'loom-workflow-mobile.png')});
  console.log('PASS layout '+width);
 }
 await page.emulateMedia({reducedMotion:'reduce'});await run.click();await page.clock.runFor(1600);
 if(await page.locator('.wf-connections .flow').first().evaluate(e=>getComputedStyle(e).animationName)!=='none')throw new Error('Reduced motion ignored');
 await page.locator('#reset-demo').click();await page.locator('[data-node="review"]').focus();await page.keyboard.press('Enter');
 if(await page.locator('[data-node="review"]').getAttribute('aria-pressed')!=='true')throw new Error('Keyboard inspection failed');
 if(errors.length)throw new Error(errors.join('\n'));
 console.log('PASS reduced motion, keyboard inspection, no browser errors');
}finally{await browser.close();}
