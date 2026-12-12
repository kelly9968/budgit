// Dedicated purchase identity bridge. No budget, Sheets, Drive or stored Budgie data.
const params = new URLSearchParams(location.hash.slice(1));
const target = params.get('origin') || '';
const nonce = params.get('nonce') || '';
history.replaceState(null, '', location.pathname);
const allowed = new Map([
  ['https://patch.boy.dev', 'Patchboy'], ['https://split.boy.dev', 'SplitBoy'],
  ['https://splitboy.com', 'SplitBoy'], ['https://app.splitboy.com', 'SplitBoy'],
]);
if (import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(target)) allowed.set(target, 'Boy apps');
const status = document.querySelector<HTMLElement>('#status')!;
const retry = document.querySelector<HTMLButtonElement>('#retry')!;
const container = document.querySelector<HTMLElement>('#google')!;
type Identity = { initialize: (options: {client_id:string;nonce:string;callback:(result:{credential:string})=>void})=>void;
  renderButton: (parent:HTMLElement, options:object)=>void };
async function start() {
  retry.hidden = true;
  container.replaceChildren();
  if (!allowed.has(target) || !/^[A-Za-z0-9_-]{32}$/.test(nonce) || !window.opener) {
    status.textContent = 'Open sign-in from the Patchboy or SplitBoy download page.'; return;
  }
  document.querySelector('#heading')!.textContent = 'Sign in to ' + allowed.get(target);
  status.textContent = 'Your Google account keeps your purchases together.';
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
      status.textContent='Signed in. Return to your download page.';
      window.close();
    }});
    identity.renderButton(container,{theme:'outline',size:'large',text:'signin_with',shape:'pill'});
  } catch { status.textContent='Google sign-in could not load. Check your connection and try again.';retry.hidden=false; }
}
retry.addEventListener('click',()=>void start());
void start();
export {};
