// Fumigènes : un seul contexte WebGL, déplacé d'un écran à l'autre
import { hex2 } from '../core/util.js';
let cv, gl, pr, U = {}, raf = 0, st = { a: [1, .42, .1], b: [.2, .25, .35], k: 0, m: 0 }, host = null, t0 = performance.now(), last = 0; export const smokeOpt = { on: true, still: false };
const FS = `precision mediump float;uniform vec2 r;uniform float t,m;uniform vec3 a,b;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){float v=0.,w=.5;for(int i=0;i<5;i++){v+=w*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;w*=.5;}return v;}
void main(){vec2 u=gl_FragCoord.xy/r;float as=r.x/r.y;vec2 p=vec2(u.x*as,u.y)*1.6;float s=t*.055;
vec2 q=vec2(f(p+vec2(0.,-s*2.2)),f(p+vec2(5.2,-s*2.6+1.3)));float d=f(p+2.3*q+vec2(s*.4,-s*3.));
float L=exp(-pow((u.x-.02)/.34,2.))*(1.1-.55*u.y),R=exp(-pow((u.x-.98)/.34,2.))*(1.1-.55*u.y);
float C=exp(-pow((u.x-.5)/.46,2.))*pow(1.-u.y,.8);
float da=smoothstep(.28,.95,d*1.25)*mix(L*1.35,C*1.25,m),db=smoothstep(.28,.95,d*1.25)*mix(R*1.35,C*.0,m);
vec3 c=vec3(.047,.053,.063);float g=pow(q.x,1.6);c+=a*da*(.55+g*1.15)+b*db*(.55+g*1.15);
c+=(a*L+b*R)*.05*(1.-m);float fl=exp(-length((u-vec2(mix(.0,.5,m),-.05))*vec2(as,1.4))*3.2);c+=mix(a,vec3(1.),.35)*fl*.55;
fl=exp(-length((u-vec2(1.,-.05))*vec2(as,1.4))*3.2)*(1.-m);c+=mix(b,vec3(1.),.35)*fl*.5;c+=(h(gl_FragCoord.xy+t)-.5)*.018;gl_FragColor=vec4(c,1.);}`;
function init() { cv = document.createElement('canvas'); cv.className = 'smokecv'; gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }; pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; return; } gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0); for (const k of 'rtmab') U[k] = gl.getUniformLocation(pr, k); }
const col = h => { const c = hex2(h).map(v => v / 255); const l = Math.max(...c); return l < .3 ? c.map(v => v + .26) : c.map(v => v * .92); };
export function smoke(el, c1, c2, mode = 0) { if (!smokeOpt.on) { el.style.background = `radial-gradient(90% 120% at ${mode ? '50% 110%' : '0 100%'},${c1}99,transparent 70%),radial-gradient(90% 120% at 100% 100%,${mode ? 'transparent' : c2 + '99'},transparent 70%),#0d0f12`; return; } if (!cv) init(); if (!gl) { smokeOpt.on = false; return smoke(el, c1, c2, mode); } st.a = col(c1); st.b = col(c2 || c1); st.m = mode; if (cv.parentNode !== el) { el.prepend(cv); host = el; } size(); draw(performance.now()); if (!raf && !smokeOpt.still) raf = requestAnimationFrame(loop); }
function size() { if (!host) return; const w = Math.max(80, Math.round(host.clientWidth * .5)), h = Math.max(60, Math.round(host.clientHeight * .5)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
function draw(t) { size(); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, (t - t0) / 1000 + 20); gl.uniform1f(U.m, st.m); gl.uniform3fv(U.a, st.a); gl.uniform3fv(U.b, st.b); gl.drawArrays(gl.TRIANGLES, 0, 3); }
function loop(t) { if (!host || !host.isConnected || document.hidden) { raf = 0; return; } raf = requestAnimationFrame(loop); if (t - last < 32) return; last = t; draw(t); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && host?.isConnected && !raf && gl && !smokeOpt.still) raf = requestAnimationFrame(loop); });
