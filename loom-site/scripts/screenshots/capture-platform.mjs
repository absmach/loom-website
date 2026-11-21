// Full application capture of the isolated Platform fixture. See README.md.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const url=process.env.LOOM_DASHBOARD_URL;
const id=process.env.LOOM_PLATFORM_WORKFLOW;
if(!url || !id || !['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw new Error('Provide a local demo URL and the workflow ID.');
const out=fileURLToPath(new URL('../../static/assets/screenshots/',import.meta.url));
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1280},deviceScaleFactor:2});
 await page.goto(`${url}/research/runs/${id}?tab=execution&execution_view=timeline&step=Research`);
 await page.waitForSelector('.phx-connected #execution-timeline');await page.evaluate(()=>document.fonts.ready);
 await page.getByRole('button',{name:'Expand all',exact:true}).click();
 await page.locator('[data-timing-step="Research"][data-timing-attempt]:not([data-timing-span])').first().click();
 await page.waitForSelector('[data-span-record]');
 // Set native disclosure state; preserve product content and styling.
 await page.locator('details[data-timing-group]').evaluateAll(items=>items.forEach(el=>el.open=el.dataset.timingGroup==='Research'));
 await page.locator('.loom-timing-scroll').evaluate(el=>el.scrollTo(0,0));
 await page.locator('.loom-main').evaluate(el=>el.scrollTo(0,0));
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.mouse.move(0,0);
 await page.screenshot({path:out+'/platform-timeline.png'});
 if(await page.locator('[data-span-record]').count()!==2)throw new Error('Expected the demo agent and tool spans.');
}finally{await browser.close();}
const manifest=JSON.parse(fs.readFileSync(out+'/manifest.json'));
const bytes=fs.readFileSync(out+'/platform-timeline.png');
Object.assign(manifest.captures['platform-timeline'],{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sha256:crypto.createHash('sha256').update(bytes).digest('hex'),captured_at:new Date().toISOString()});
fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');
