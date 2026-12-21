const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;
uniform vec2 R,PM;uniform float T,O,SP,M0;uniform vec3 Q[19];uniform sampler2D S,P,H;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
float sm(float a,float b,float k){float t=max(k-abs(a-b),0.)/k;return max(a,b)+t*t*k*.25;}
vec2 cov(vec2 u,float z){float ta=16./9.,sa=R.x/R.y;vec2 q=u-.5;if(sa>ta)q.y*=ta/sa;else q.x*=sa/ta;return q/z+.5;}
vec4 hs(vec2 p,vec2 c){vec2 u=(p-c)/.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);vec4 k=texture2D(H,u);k.a*=1.-smoothstep(.45,.95,u.x+u.y-1.);return k;}
void main(){
 float asp=R.x/R.y;vec2 uv=v,p=(uv-.5)*vec2(asp,1.);float f;
 if(M0<.5){vec2 q=p-vec2(0.,-.03);q.x/=.86;f=.235*O-length(q)+(fb(p*2.5+3.)-.5)*.16-(1.-smoothstep(0.,.05,O))*.25;}
 else{float x=mix(asp*.75,asp*.1,SP);f=p.x+p.y*.12-x+(fb(vec2(p.y*2.2,3.))-.5)*.34;}
 for(int i=0;i<19;i++){if(Q[i].z>0.)f=sm(f,Q[i].z-length(p-Q[i].xy),.045);}
 f+=(n(p*13.)-.5)*.1+(n(p*42.)-.5)*.044+(n(p*120.)-.5)*.012;
 vec2 su=cov(uv,1.06);su.x+=sin(T*.05236)*.012;
 su+=(vec2(fb(p*2.+T*.05),fb(p*2.+9.-T*.05))-.5)*.012+PM*.006;
 vec3 sky=texture2D(S,su).rgb;vec3 pt=texture2D(P,cov(uv,1.1)-PM*.016).rgb;
 float d=-f,w=mix(.007,.023,n(p*30.)),ha=smoothstep(.5,.75,O);
 vec2 hc=vec2(.045,-.195+.05*(1.-ha));vec4 hd=hs(p,hc);
 vec3 col;
 if(f>0.){col=pt*mix(.42,1.,smoothstep(0.,.075,f));}
 else if(d<w){float fi=n(p*400.)*.5+n(p*900.)*.5;col=vec3(.984,.98,.965)-.05*fi;col*=mix(.88,1.,smoothstep(0.,.004,d));}
 else{float e=d-w;col=sky*(1.-.13*(1.-smoothstep(0.,.05,e)));col+=(1.-smoothstep(0.,.006,e))*.07;
  if(M0<.5)col*=1.-.42*hs(p-vec2(.012,-.018),hc).a*ha;}
 if(M0<.5){vec3 hr=hd.rgb*(f>0.?.62:1.);col=mix(col,hr,hd.a*ha);}
 col+=(h(uv*R+fract(T)*91.)-.5)*.018;
 gl_FragColor=vec4(col,1.);}`;

const smooth = (a: number, b: number, x: number) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

interface Tear { x: number; y: number; r: number; l: number; t: number }

/**
 * Draws a sheet of "printed paper" (texture 0) that tears open to reveal
 * texture 1 (and, in hero mode, a hand cut-out from texture 2).
 * mode 0 = 'hole' (round opening + overlay cut-out), mode 1 = 'split' (slanted vertical tear).
 */
export class TearRevealEngine {
  failed = false;
  private m: 0 | 1 = 0;
  onFail?: () => void;

  private gl: WebGLRenderingContext;
  private u!: Record<string, WebGLUniformLocation | null>;
  private tears: Tear[] = [];
  private ptr = { x: 0, y: 0, in: false, last: null as null | { x: number; y: number } };
  private pm = [0, 0];
  private tg = [0, 0];
  private ready = false;
  private vis = false;
  private started = 0;
  private startedFlag = false;
  private raf = 0;
  private q = new Float32Array(57);
  private io: IntersectionObserver;
  private cleanups: (() => void)[] = [];

  constructor(
    private cv: HTMLCanvasElement,
    private host: HTMLElement,
    mode: 0 | 1,
    srcs: (string | null)[],
    private life: number,
    private reduced: boolean,
  ) {
    this.m = mode;
    const gl = cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) { this.failed = true; this.gl = null as never; this.io = null as never; return; }
    this.gl = gl;
    const mk = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.failed = true; this.io = null as never; return; }
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const al = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(al);
    gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    const L = (n: string) => gl.getUniformLocation(pr, n);
    this.u = { R: L('R'), PM: L('PM'), T: L('T'), O: L('O'), SP: L('SP'), M0: L('M0'), Q: L('Q') };
    gl.uniform1i(L('S'), 0); gl.uniform1i(L('P'), 1); gl.uniform1i(L('H'), 2);
    gl.uniform1f(this.u['M0'], mode);

    const real = srcs.filter(Boolean).length;
    let loaded = 0;
    srcs.forEach((s, i) => {
      const tx = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (!s) return;
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        if (!this.gl) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        if (++loaded === real) { this.ready = true; this.kick(); }
      };
      im.onerror = () => { this.failed = true; this.onFail?.(); };
      im.src = s;
    });

    if (!reduced) this.bindPointer();
    const onResize = () => { if (reduced && this.ready) this.draw(0); };
    window.addEventListener('resize', onResize);
    this.cleanups.push(() => window.removeEventListener('resize', onResize));
    this.io = new IntersectionObserver(es => {
      this.vis = es[0].isIntersecting;
      cancelAnimationFrame(this.raf); this.raf = 0;
      if (this.vis) this.kick();
    });
    this.io.observe(cv);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.io?.disconnect();
    this.cleanups.forEach(f => f());
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null as never;
  }

  private kick() {
    if (!this.ready || !this.vis) return;
    if (this.reduced) { this.draw(0); return; }
    if (!this.startedFlag) { this.startedFlag = true; this.started = performance.now() + 350; }
    if (!this.raf) this.raf = requestAnimationFrame(this.loop);
  }

  private loop = (now: number) => {
    if (!this.vis || !this.gl) { this.raf = 0; return; }
    this.draw(now);
    this.raf = requestAnimationFrame(this.loop);
  };

  private pos(e: PointerEvent) {
    const r = this.cv.getBoundingClientRect();
    const ux = (e.clientX - r.left) / r.width, uy = 1 - (e.clientY - r.top) / r.height;
    return { x: (ux - 0.5) * r.width / r.height, y: uy - 0.5, ux, uy };
  }

  private add(x: number, y: number, r: number, l: number) {
    this.tears.push({ x, y, r, l, t: performance.now() / 1000 });
    if (this.tears.length > 18) this.tears.shift();
  }

  private bindPointer() {
    const h = this.host;
    const move = (e: PointerEvent) => {
      const p = this.pos(e);
      this.ptr.x = p.x; this.ptr.y = p.y; this.ptr.in = true;
      this.tg = [p.ux * 2 - 1, p.uy * 2 - 1];
      h.classList.add('moved');
      const l = this.ptr.last;
      if (!l || Math.hypot(p.x - l.x, p.y - l.y) >= 0.055) {
        this.add(p.x, p.y, 0.085 + Math.random() * 0.03, this.life);
        this.ptr.last = { x: p.x, y: p.y };
      }
    };
    const leave = () => { this.ptr.in = false; this.ptr.last = null; this.tg = [0, 0]; };
    const down = (e: PointerEvent) => { const p = this.pos(e); this.add(p.x, p.y, 0.17, 4.2); };
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerleave', leave);
    h.addEventListener('pointerdown', down);
    this.cleanups.push(() => {
      h.removeEventListener('pointermove', move);
      h.removeEventListener('pointerleave', leave);
      h.removeEventListener('pointerdown', down);
    });
  }

  private draw(now: number) {
    const { gl, u, cv } = this;
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.max(2, (cv.clientWidth * dpr) | 0), h = Math.max(2, (cv.clientHeight * dpr) | 0);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u['R'], w, h);
    const t = now / 1000;
    gl.uniform1f(u['T'], t);
    this.pm[0] += (this.tg[0] - this.pm[0]) * 0.05;
    this.pm[1] += (this.tg[1] - this.pm[1]) * 0.05;
    gl.uniform2f(u['PM'], this.pm[0], this.pm[1]);

    let o = 1, sp = 1;
    if (!this.reduced) {
      const k = Math.min(1, Math.max(0, (now - this.started) / (this.m ? 1800 : 1500)));
      const e = 1 - Math.pow(1 - k, 4);
      o = this.m ? 1 : e + Math.sin(Math.PI * k) * 0.05 * (1 - k) * 3;
      sp = this.m ? e : 1;
    }
    gl.uniform1f(u['O'], o);
    gl.uniform1f(u['SP'], sp);

    const q = this.q; q.fill(0);
    if (!this.reduced) {
      if (this.ptr.in) { q[0] = this.ptr.x; q[1] = this.ptr.y; q[2] = 0.075; }
      let j = 1;
      const tn = performance.now() / 1000;
      for (let i = this.tears.length - 1; i >= 0; i--) {
        const a = this.tears[i], g = (tn - a.t) / a.l;
        if (g >= 1) { this.tears.splice(i, 1); continue; }
        const s = a.r * smooth(0, 0.07, g) * (1 - smooth(0.1, 1, g));
        if (j < 19) { q[j * 3] = a.x; q[j * 3 + 1] = a.y; q[j * 3 + 2] = s; j++; }
      }
    }
    gl.uniform3fv(u['Q'], q);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    cv.style.visibility = 'visible';
  }
}