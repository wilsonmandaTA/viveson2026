const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'script.js'),'utf8');
const pages=['index','about','services','solutions','blog','contact'];
function setup(page='contact', {canvas=false,reduced=false,desktop=false}={}) {
  const dom=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'),{url:'https://viveson.in/'+page+'.html',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window, observers=[], frames=new Map(), media=[];
  let id=0;
  w.matchMedia=(query)=>({matches:query.includes('reduced-motion')?reduced:desktop,addEventListener:(_,fn)=>media.push(fn)});
  w.IntersectionObserver=class{constructor(fn){this.fn=fn;observers.push(this)} observe(node){this.node=node}unobserve(){}};
  w.requestAnimationFrame=(fn)=>{frames.set(++id,fn);return id};
  w.cancelAnimationFrame=(key)=>frames.delete(key);
  w.HTMLCanvasElement.prototype.getContext=()=>canvas?new Proxy({}, {get:()=>()=>{},set:()=>true}):null;
  w.fetch=()=>{throw Error('Forms must use native CAPTCHA verification, never AJAX')};
  w.eval(source);
  const form=w.document.querySelector('.contact-form')||w.document.querySelector('form');
  const send=()=>{const event=new w.Event('submit',{bubbles:true,cancelable:true});form.dispatchEvent(event);return event.defaultPrevented};
  const fill=()=>{for(const el of form.querySelectorAll('input[required]'))el.value=el.type==='email'?'sandeep_test@gmail.com':'Test';form.elements.namedItem('message').value='Test message — automated local QA';};
  return {w,dom,form,send,fill,observers,frames,media};
}
for(const page of pages) test(page+': secure forms and local assets',()=>{
  const {w,dom}=setup(page);
  assert.equal(w.document.querySelector('meta[http-equiv="Content-Security-Policy"]').content.includes("script-src 'self'"),true);
  assert.equal(w.document.querySelector('meta[name="referrer"]').content,'strict-origin-when-cross-origin');
  for(const f of w.document.forms){assert.equal(f.action,'https://formsubmit.co/wilson@viveson.in');assert.equal(f.method,'post');assert.equal(f.noValidate,false);assert.equal(f.elements._captcha.value,'true');assert.equal(f.elements._honey.tabIndex,-1);assert.equal(f.querySelector('textarea').maxLength,5000);}
  for(const el of w.document.querySelectorAll('[src],link[href],a[href]')){const ref=el.getAttribute('src')||el.getAttribute('href');if(!ref||/^(https?:|#|mailto:)/.test(ref))continue;assert.equal(fs.existsSync(path.join(root,ref.split(/[?#]/)[0])),true,ref);}
  assert.equal(w.document.querySelectorAll('script:not([src])').length,0);
  dom.window.close();
});
test('invalid/whitespace fields prevent submission and receive focus',()=>{const t=setup();t.fill();const field=t.form.elements.firstName;field.value='  ';assert.equal(t.send(),true);assert.equal(t.w.document.activeElement,field);assert.equal(field.getAttribute('aria-invalid'),'true');t.dom.window.close();});
test('native verification preserves input and blocks duplicate submission',()=>{const t=setup();t.fill();assert.equal(t.send(),false);assert.equal(t.form.querySelector('button').disabled,true);assert.equal(t.send(),true);assert.equal(t.form.elements.message.value,'Test message — automated local QA');assert.doesNotMatch(t.form.textContent,/Thank you/);t.w.dispatchEvent(new t.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(t.form.querySelector('button').disabled,false);assert.equal(t.send(),false);t.dom.window.close();});
test('honeypot prevents submission',()=>{const t=setup();t.fill();t.form.elements._honey.value='bot';assert.equal(t.send(),true);t.dom.window.close();});
test('invalid email prevents submission',()=>{const t=setup();t.fill();t.form.elements.email.value='invalid';assert.equal(t.send(),true);t.dom.window.close();});
test('mobile menu traps focus, closes on Escape, restores focus and background',async()=>{const t=setup();const d=t.w.document,toggle=d.querySelector('[data-menu-toggle]'),menu=d.querySelector('[data-mobile-menu]');toggle.focus();toggle.click();await new Promise(resolve=>setTimeout(resolve,320));assert.equal(d.activeElement,menu.querySelector('a'));assert.equal(d.querySelector('main').inert,true);const last=menu.querySelectorAll('a');last[last.length-1].focus();d.dispatchEvent(new t.w.KeyboardEvent('keydown',{key:'Tab',bubbles:true}));assert.equal(d.activeElement,toggle);d.dispatchEvent(new t.w.KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true}));assert.equal(d.activeElement,last[last.length-1]);d.dispatchEvent(new t.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(d.activeElement,toggle);assert.equal(d.querySelector('main').inert,false);assert.equal(menu.inert,true);t.dom.window.close();});
test('canvas pauses off-screen and in hidden tabs; resumes on return',()=>{const t=setup('index',{canvas:true});const observer=t.observers.find(o=>o.node?.hasAttribute('data-particle-canvas'));assert.ok(observer);assert.equal(t.frames.size,0);observer.fn([{isIntersecting:true}]);assert.equal(t.frames.size,1);observer.fn([{isIntersecting:false}]);assert.equal(t.frames.size,0);observer.fn([{isIntersecting:true}]);Object.defineProperty(t.w.document,'hidden',{value:true,configurable:true});t.w.document.dispatchEvent(new t.w.Event('visibilitychange'));assert.equal(t.frames.size,0);Object.defineProperty(t.w.document,'hidden',{value:false,configurable:true});t.w.document.dispatchEvent(new t.w.Event('visibilitychange'));assert.equal(t.frames.size,1);t.w.dispatchEvent(new t.w.PageTransitionEvent('pagehide'));assert.equal(t.frames.size,0);t.w.dispatchEvent(new t.w.PageTransitionEvent('pageshow'));assert.equal(t.frames.size,1);t.dom.window.close();});
test('reduced motion does not start canvas',()=>{const t=setup('index',{canvas:true,reduced:true});assert.equal(t.observers.some(o=>o.node?.hasAttribute('data-particle-canvas')),false);assert.equal(t.frames.size,0);t.dom.window.close();});
test('CNAME and responsive image budgets',()=>{assert.equal(fs.readFileSync(path.join(root,'CNAME'),'utf8').trim(),'viveson.in');for(const width of [640,1024,1672])assert.ok(fs.statSync(path.join(root,`assets/viveson-hero-${width}.webp`)).size<130000);});
test('generated navigation and footer stay consistent',()=>{require('node:child_process').execFileSync(process.execPath,[path.join(root,'scripts/layout.cjs'),'--check']);});
test('all seven forms offer the direct-email fallback without changing FormSubmit',()=>{
  let count=0;
  for(const page of pages){
    const {w,dom}=setup(page);
    for(const form of w.document.forms){
      const link=form.querySelector('a.email-fallback');
      assert.ok(link,`${page}: fallback missing`);
      assert.equal(link.textContent,'Email us directly');
      assert.equal(link.getAttribute('href'),'mailto:wilson@viveson.in');
      assert.equal(link.hasAttribute('target'),false);
      assert.equal(form.action,'https://formsubmit.co/wilson@viveson.in');
      assert.equal(form.elements._captcha.value,'true');
      count++;
    }
    dom.window.close();
  }
  assert.equal(count,7);
});
