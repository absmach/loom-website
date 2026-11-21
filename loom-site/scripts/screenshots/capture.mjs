// Capture the real local product. Seed a disposable host with seed.exs first.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
const modulePath=process.env.PLAYWRIGHT_MODULE;
const {chromium}=await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const base=new URL(process.env.LOOM_DASHBOARD_URL || 'http://127.0.0.1:4116');
if(!['127.0.0.1','localhost','[::1]'].includes(base.hostname))throw new Error('Capture only a local demo.');
const output=fileURLToPath(new URL('../../static/assets/screenshots/',import.meta.url));
const manifest=JSON.parse(fs.readFileSync(path.join(output,'manifest.json')));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:1440,height:1080},deviceScaleFactor:2});
 const visit=async route=>{await page.goto(new URL(route,base).href);await page.waitForSelector('.phx-connected');await page.evaluate(()=>document.fonts.ready);};
 const capture=async(name,locator)=>{
  await page.mouse.move(0,0);
  const bytes=await (locator||page).screenshot({path:path.join(output,name+'.png')});
  // PNG IHDR stores width and height at byte offsets 16 and 20.
  Object.assign(manifest.captures[name],{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
 };
 await visit('/loom');
 const route=await page.getByRole('link',{name:/^Research brief · Agent reliability/}).first().getAttribute('href');
 if(!route)throw new Error('The screenshot fixture is missing.');
 await visit(route+'&step=draft&tab=execution');
 await page.getByRole('button',{name:'Zoom out',exact:true}).click();
 await capture('execution');
 await visit(route+'&step=draft&tab=execution&execution_view=timeline');
 await capture('timeline',page.locator('#execution-timeline'));
 await visit(route+'&step=accept&tab=decisions');
 await capture('approval',page.locator('#approval-review'));
 await visit('/loom/overview');await capture('overview');
 await visit('/loom');await capture('runs');
 await visit('/loom/schedules');
 await page.locator('#schedule-new').click();
 await page.locator('#schedule-cadence').selectOption('cron');
 await page.locator('#schedule-cron').fill('0 9 * * 1-5');
 await page.locator('#schedule-timezone').fill('Europe/Paris');
 await page.locator('#schedule-reason').fill('Prepare a weekday research brief for human review.');
 await page.locator('#schedule-preview').click();
 await page.locator('#schedule-preview-panel').waitFor();
 await capture('schedule',page.locator('#schedule-request'));
 manifest.captured_at=new Date().toISOString();
 if(process.env.LOOM_SOURCE_REVISION)manifest.source_revision=process.env.LOOM_SOURCE_REVISION;
 fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log('Captured six real dashboard screens. Schedule preview was not submitted.');
} finally {await browser.close();}
