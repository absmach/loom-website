// See README.md for the isolated host and deterministic coding fixture.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const url=process.env.LOOM_DASHBOARD_URL;
const id=process.env.LOOM_CODE_WORKFLOW;
if(!url || !id || !['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw new Error('Provide a local demo URL and the workflow ID.');
const out=fileURLToPath(new URL('../../static/assets/screenshots/',import.meta.url));
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1250},deviceScaleFactor:2});
const visit=async query=>{await page.goto(`${url}/coding/runs/${id}?${query}`);await page.waitForSelector('.phx-connected');await page.evaluate(()=>document.fonts.ready);};
await visit('tab=output&step=candidate');
await page.getByText('Recorded tree diff',{exact:true}).click();
await page.getByText('Review feedback',{exact:true}).click();
await page.getByText('Recorded validation',{exact:true}).click();
await page.mouse.move(0,0);
await page.locator('.loom-output-layout').screenshot({path:out+'/code-candidate.png'});
// Marketing capture retains the complete application shell and run context.
await page.getByText('Coding evidence',{exact:true}).click();
await page.setViewportSize({width:1440,height:1180});
await page.locator('.loom-main').evaluate(el=>el.scrollTo(0,0));
await page.evaluate(()=>window.scrollTo(0,0));
await page.mouse.move(0,0);
await page.screenshot({path:out+'/code-workspace.png'});
await page.setViewportSize({width:1440,height:1250});
await visit('tab=execution&execution_view=timeline&step=code-2');
await page.getByRole('button',{name:'Expand all',exact:true}).click();
await page.locator('[data-timing-step="code-2"][data-timing-attempt]:not([data-timing-span])').first().click();
await page.waitForSelector('[data-span-record]');
const group=page.locator('[data-timing-group="code-2"]');
await group.scrollIntoViewIfNeeded();
await page.mouse.move(0,0);
await group.screenshot({path:out+'/repair-trace.png'});

await visit('tab=output&step=validate-2');
await page.getByText('Compare evaluations',{exact:true}).click();
const value=await page.locator('#evaluation-baseline option').filter({hasText:'validate-1'}).first().getAttribute('value');
await page.locator('#evaluation-baseline').selectOption(value);await page.locator('#evaluation-comparison-results').waitFor();
await page.mouse.move(0,0);
await page.locator('.loom-evaluation-comparison').screenshot({path:out+'/validation-repair.png'});
await browser.close();

const manifest=JSON.parse(fs.readFileSync(out+'/manifest.json'));
for(const name of ['code-candidate','repair-trace','validation-repair','code-workspace']){
 const bytes=fs.readFileSync(out+'/'+name+'.png');
 Object.assign(manifest.captures[name],{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sha256:crypto.createHash('sha256').update(bytes).digest('hex'),captured_at:new Date().toISOString()});
}
fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');
