// Dedicated purchase identity bridge. No budget, Sheets, Drive or stored Budgie data.
const params = new URLSearchParams(location.hash.slice(1));
const target = params.get('origin') || '';
const nonce = params.get('nonce') || '';
history.replaceState(null, '', location.pathname);
type Product = { name: string; hint: string; done: string; unsupported: string };
const purchase = (name: string): Product => ({ name, hint: 'Your Google account keeps your purchases together.',
  done: 'Signed in. Return to your download page.', unsupported: 'Open sign-in from the Patchboy or SplitBoy download page.' });
const touge: Product = { name: 'Art of Touge', hint: 'Your Google account syncs your race progress and garage across devices.',
  done: 'Signed in. Return to your game.', unsupported: 'Open sign-in from Art of Touge.' };
const allowed = new Map<string, Product>([
  ['https://patch.boy.dev', purchase('Patchboy')], ['https://split.boy.dev', purchase('SplitBoy')],
  ['https://splitboy.com', purchase('SplitBoy')], ['https://app.splitboy.com', purchase('SplitBoy')],
  ['https://touge.boy.dev', touge],
]);
if (import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(target)) allowed.set(target, purchase('Boy apps'));
const status = document.querySelector<HTMLElement>('#status')!;
const retry = document.querySelector<HTMLButtonElement>('#retry')!;
const container = document.querySelector<HTMLElement>('#google')!;
type Identity = { initialize: (options: {client_id:string;nonce:string;callback:(result:{credential:string})=>void})=>void;
  renderButton: (parent:HTMLElement, options:object)=>void };
async function start() {
  retry.hidden = true;
  container.replaceChildren();
  if (!allowed.has(target) || !/^[A-Za-z0-9_-]{32}$/.test(nonce) || !window.opener) {
    status.textContent = allowed.get(target)?.unsupported ?? 'Open sign-in from Patchboy, SplitBoy or Art of Touge.'; return;
  }
  const product = allowed.get(target)!;
  document.querySelector('#heading')!.textContent = 'Sign in to ' + product.name;
  status.textContent = product.hint;
  try {
    if (!(window as unknown as {google?:{accounts?:{id?:Identity}}}).google?.accounts?.id) {
      await new Promise<void>((resolve,reject)=>{
        const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';
        const timer=setTimeout(()=>{script.remove();reject(new Error());},15000);
        script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error());};
        document.head.append(script);
      });
    }
    const identity=(window as unknown as {google:{accounts:{id:Identity}}}).google.accounts.id;
    identity.initialize({client_id:import.meta.env.VITE_GOOGLE_CLIENT_ID,nonce,callback:({credential})=>{
      window.opener.postMessage({type:'boy-google-credential',credential},target);
      status.textContent=product.done;
      window.close();
    }});
    identity.renderButton(container,{theme:'outline',size:'large',text:'signin_with',shape:'pill'});
  } catch { status.textContent='Google sign-in could not load. Check your connection and try again.';retry.hidden=false; }
}
retry.addEventListener('click',()=>void start());
void start();
export {};
