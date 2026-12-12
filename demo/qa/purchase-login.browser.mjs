import {chromium,expect} from '@playwright/test';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const origin='https://app.budgie.help';
const browser=await chromium.launch({headless:true,channel:'chrome'});
await mkdir('test-results/purchase-login',{recursive:true});
try{
 for(const width of [460,390]){
  const context=await browser.newContext({viewport:{width,height:650}});
  let fail=false,googleLoads=0;
  await context.route(origin+'/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   try {return route.fulfill({body:await readFile(resolve('dist','.'+path)),contentType:extname(path)==='.js'?'application/javascript':'text/html',headers:{'Cross-Origin-Opener-Policy':'unsafe-none'}});}catch{return route.fulfill({status:404});}
  });
  await context.route('https://accounts.google.com/gsi/client',route=>{
   googleLoads++;
   if(fail)return route.abort();
   return route.fulfill({contentType:'application/javascript',body:`window.google={accounts:{id:{initialize(options){window.options=options},renderButton(parent){const b=document.createElement('button');b.textContent='Sign in with Google';b.onclick=()=>{if(window.options.client_id!=='532088205401-is344hnilmckefu8ts635t9vq9nd79mv.apps.googleusercontent.com')throw Error('Wrong client');window.options.callback({credential:'verified-'+window.options.nonce})};parent.append(b)}}}};`});
  });
  await context.route('https://patch.boy.dev/**',route=>route.fulfill({contentType:'text/html',headers:{'Cross-Origin-Opener-Policy':'same-origin-allow-popups'},body:`<button onclick="window.open('${origin}/purchase-login.html#origin=https%3A%2F%2Fpatch.boy.dev&nonce=${'n'.repeat(32)}')">Open</button><script>window.addEventListener('message',e=>{if(e.origin==='${origin}')document.body.dataset.credential=e.data.credential})</script>`}));
  const page=await context.newPage();await page.goto('https://patch.boy.dev/');
  const popupPromise=page.waitForEvent('popup');await page.getByText('Open').click();const popup=await popupPromise;
  await expect(popup.locator('#heading')).toHaveText('Sign in to Patchboy');
  await expect(popup.getByRole('button',{name:'Sign in with Google',exact:true})).toBeVisible();
  assert.equal(new URL(popup.url()).hash,'');
  await popup.screenshot({path:`test-results/purchase-login/google-${width}.png`,fullPage:true});
  await popup.getByRole('button',{name:'Sign in with Google',exact:true}).click();
  await expect(page.locator('body')).toHaveAttribute('data-credential','verified-'+'n'.repeat(32));
  const before=googleLoads;
  const invalid=await context.newPage();await invalid.goto(origin+'/purchase-login.html#origin=https%3A%2F%2Fevil.test&nonce='+'n'.repeat(32));
  await expect(invalid.locator('#status')).toContainText('Open sign-in from');assert.equal(googleLoads,before);
  // Art of Touge: exact https://touge.boy.dev target, game-specific text, no purchase/download wording.
  await context.route('https://touge.boy.dev/**',route=>route.fulfill({contentType:'text/html',headers:{'Cross-Origin-Opener-Policy':'same-origin-allow-popups'},body:`<button onclick="window.open('${origin}/purchase-login.html#origin=https%3A%2F%2Ftouge.boy.dev&nonce=${'t'.repeat(32)}')">Open</button><button id="bad" onclick="window.open('${origin}/purchase-login.html#origin=https%3A%2F%2Ftouge.boy.dev&nonce=short')">Bad</button><script>window.addEventListener('message',e=>{if(e.origin==='${origin}'&&e.data.type==='boy-google-credential')document.body.dataset.credential=e.data.credential})</script>`}));
  const game=await context.newPage();await game.goto('https://touge.boy.dev/');
  const gamePopupPromise=game.waitForEvent('popup');await game.getByText('Open',{exact:true}).click();const gamePopup=await gamePopupPromise;
  await expect(gamePopup.locator('#heading')).toHaveText('Sign in to Art of Touge');
  await expect(gamePopup.locator('#status')).toHaveText('Your Google account syncs your race progress and garage across devices.');
  assert.doesNotMatch(await gamePopup.locator('main').innerText(),/purchase|download|buy/i);
  assert.equal(new URL(gamePopup.url()).hash,'');
  await gamePopup.screenshot({path:`test-results/purchase-login/touge-${width}.png`,fullPage:true});
  await gamePopup.getByRole('button',{name:'Sign in with Google',exact:true}).click();
  await expect(game.locator('body')).toHaveAttribute('data-credential','verified-'+'t'.repeat(32));
  // Nonce is still required, and the Touge-specific unsupported text has no purchase wording either.
  const badPopupPromise=game.waitForEvent('popup');await game.locator('#bad').click();const badPopup=await badPopupPromise;
  await expect(badPopup.locator('#status')).toHaveText('Open sign-in from Art of Touge.');
  assert.equal(await badPopup.locator('#google button').count(),0);
  // Lookalike origins stay rejected (no wildcard / subdomain / scheme matching).
  for(const bad of ['https://touge.boy.dev.evil.test','http://touge.boy.dev','https://evil.touge.boy.dev','https://boy.dev']){
   const p=await context.newPage();const loads=googleLoads;
   await p.goto(origin+'/purchase-login.html#origin='+encodeURIComponent(bad)+'&nonce='+'t'.repeat(32));
   await expect(p.locator('#status')).toHaveText('Open sign-in from Patchboy, SplitBoy or Art of Touge.');assert.equal(googleLoads,loads);await p.close();
  }
  fail=true;
  const retryPromise=page.waitForEvent('popup');await page.getByText('Open').click();const retry=await retryPromise;
  await expect(retry.locator('#retry')).toBeVisible();
  await retry.screenshot({path:`test-results/purchase-login/error-${width}.png`,fullPage:true});
  fail=false;await retry.locator('#retry').click();await expect(retry.getByRole('button',{name:'Sign in with Google',exact:true})).toBeVisible();
  assert(await retry.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await context.close();
 }
 console.log('Budgie bridge: existing client, Art of Touge sign-in text, exact opener origin, nonce forwarding, no URL credentials, unsupported origins, load failure/retry, desktop/phone passed with Google fixture.');
}finally{await browser.close();}
