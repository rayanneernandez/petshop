/* Abertura com fotos: WebGL puro, sem bibliotecas. A rolagem conduz a cena. */
(function () {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const FS = `
  precision highp float;
  uniform vec2 uRes; uniform vec3 uCor; uniform float uT;
  uniform sampler2D uA, uB;
  uniform vec4 uRA, uRB;            // x, y (canto), largura, altura em px
  uniform vec4 uGA, uGB;            // giro, borrão do giro, borrão vertical, borrão de zoom
  uniform vec4 uPA, uPB;            // pivô u,v; raio do giro; deslocamento do corpo
  uniform float uVento, uMix, uCorte, uModo, uClarao;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  vec3 foto(sampler2D t, vec2 px, vec4 r, vec4 p, float ang, float dy, float dz, float vento){
    vec2 piv = r.xy + p.xy * r.zw, d = (px - piv) * (1. + dz);
    float a = ang * (1. - smoothstep(p.z * .72, p.z, length(d) / r.w));
    float c = cos(a), s = sin(a); d = mat2(c, s, -s, c) * d;
    vec2 uv = (piv + d - r.xy) / r.zw;
    if (p.z < .57) { float o = (px.y - r.y) / r.w; if (o > .898) uv = (px - r.xy) / r.zw; else if (abs(a) > .001 && uv.y > .89) return uCor; }
    uv.y -= (p.w + dy) * (1. - smoothstep(.84, .9, uv.y));
    if (vento > 0.) {
      vec2 e = (uv - vec2(.452, .37)) * vec2(r.z / r.w, 1.); float l = length(e * vec2(1., .82)), m = smoothstep(.25, .52, l) * vento;
      vec2 dir = e / max(l, .001), lado = vec2(-dir.y, dir.x);
      float o = sin(l * 15. - uT * 3.1 + n(uv * 5.) * 5.) * .6 + (n(uv * 7. + vec2(uT * .7, -uT * .5)) - .5) * 1.5;
      uv += (lado * o * .0125 + dir * sin(uT * 2.1 + n(uv * 4.) * 6.) * .006) * m;
    }
    if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return uCor;
    return AMOSTRA(t, uv, max(0., log2(1395. / r.w))).rgb;
  }
  vec3 camada(sampler2D t, vec2 px, vec4 r, vec4 g, vec4 p, float vento){
    if (g.y + abs(g.z) + g.w < .002) return foto(t, px, r, p, g.x, 0., 0., vento);
    vec3 s = vec3(0.); float j = h(px) ;
    for (int i = 0; i < 14; i++) { float k = (float(i) + j) / 14. - .5; s += foto(t, px, r, p, g.x + g.y * k, g.z * k, g.w * k, vento); }
    return s / 14.;
  }
  void main(){
    vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
    float m = uMix;
    if (uModo > .5) {                // tosa: varre da garupa para a cabeça
      vec2 uv = (px - uRB.xy) / uRB.zw;
      float b = uv.x + (n(uv * vec2(26., 16.)) - .5) * .09 + (n(uv * vec2(95., 60.)) - .5) * .05;
      m = smoothstep(-.035, .035, b - mix(1.1, -.1, uCorte));
    }
    vec3 c;
    if (m < .002) c = camada(uA, px, uRA, uGA, uPA, uVento);
    else if (m > .998) c = camada(uB, px, uRB, uGB, uPB, 0.);
    else c = mix(camada(uA, px, uRA, uGA, uPA, uVento), camada(uB, px, uRB, uGB, uPB, 0.), m);
    vec2 q = px / uRes - vec2(.62, .42);
    c *= 1.035 - dot(q, q) * .22;
    c += (h(px + fract(uT) * 61.) - .5) * .022;
    c = mix(c, vec3(1., .95, .87), uClarao);
    SAIDA = vec4(c, 1.);
  }`;

  window.criarAbertura = function (canvas, extras) {
    const F = window.FOTOS, gl = ['webgl2', 'webgl'].reduce((g, t) => g || canvas.getContext(t, { antialias: false, alpha: false, powerPreference: 'high-performance' }), null);
    if (!gl) throw new Error('sem WebGL');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    // detalhe explícito: sem isso a borda da foto vira um tracinho
    const v2 = !!gl.texStorage2D, topoV = v2 ? '#version 300 es\nin vec2 p;' : 'attribute vec2 p;';
    const topoF = v2 ? '#version 300 es\nprecision highp float;out vec4 saida;\n#define SAIDA saida\n#define AMOSTRA(t,u,l) textureLod(t,u,l)\n' : '#define SAIDA gl_FragColor\n#define AMOSTRA(t,u,l) texture2D(t,u)\n';
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, topoV + 'void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, topoF + FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const loc = {}, u = (k) => (loc[k] ??= gl.getUniformLocation(pr, k));
    gl.uniform1i(u('uA'), 0); gl.uniform1i(u('uB'), 1); gl.uniform3fv(u('uCor'), F.cor);

    const tex = {}; let prontas = 0, cheio = Math.min(devicePixelRatio || 1, 2), leve = Math.min(cheio, 1), dpr = cheio, W = 1, H = 1;
    for (let i = 1; i <= 6; i++) {
      const t = (tex[i] = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(F.cor.map((c) => c * 255)));
      const im = new Image(); im.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.generateMipmap && gl.texStorage2D ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        if (gl.texStorage2D) gl.generateMipmap(gl.TEXTURE_2D);
        prontas++; quadro(performance.now());
      }; im.src = F[i].d;
    }
    const cx = extras.getContext('2d');
    const tam = () => { W = canvas.clientWidth; H = canvas.clientHeight; for (const c of [canvas, extras]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } gl.viewport(0, 0, canvas.width, canvas.height); };
    addEventListener('resize', () => { tam(); quadro(performance.now()); }); tam();

    // tufos de pelo e confete
    const tufo = F.tufos.map((d) => { const i = new Image(); i.src = d; return i; });
    const TF = [...Array(34)].map((_, i) => ({ k: i % tufo.length, a: Math.random(), x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 0.8, r: Math.random() * 6.28, v: 2 + Math.random() * 4, d: 0.5 + Math.random() }));
    const CF = [...Array(110)].map((_, i) => ({ x: Math.random() * 1.1 - 0.05, v: 0.75 + Math.random() * 0.75, r: Math.random() * 6, s: 3 + Math.random() * 7, w: 6 + Math.random() * 7, c: ['#fff3df', '#d3200f', '#ffd9a0', '#1a1310'][i % 4], o: Math.random() * 0.25 }));

    let alvo = 0, p = 0, T0 = 0, ult = 0, ptr = [0, 0], borrado = false, festa = -9, armada = true, faixaH = 0;
    addEventListener('pointermove', (e) => { ptr = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; }, { passive: true });
    let mx = 0, my = 0;

    function quadro(ms) {
      const dt = Math.min(0.05, (ms - ult) / 1000 || 0.016); ult = ms; T0 += dt;
      p += (alvo - p) * (calmo ? 1 : 1 - Math.exp(-dt * 7)); mx += (ptr[0] - mx) * 0.06; my += (ptr[1] - my) * 0.06;
      const t = calmo ? 0 : T0, ret = W / H < 0.85;
      // enquadra a foto i deixando o ponto (u,v) dela em (x,y) da tela
      const foco = (i, h, uu, v, x, y) => { const w = (h * F[i].w) / F[i].h; return [x * W - uu * w + mx * -10, y * H - v * h + my * -6, w, h]; };
      // em pé: encostada no chão e na borda direita (as mãos entram por ali)
      const faixa = ss(0.41, 0.45, p) * (1 - ss(0.775, 0.81, p));
      const base = H - faixaH * faixa + (ret ? 0 : H * 0.01);
      const pe = (i) => { const h = ret ? Math.min((W * 1.1 * F[1].h) / F[1].w, H * 0.61) : Math.min(base * 0.985, (W * 0.72 * F[1].h) / F[1].w), w = (h * F[i].w) / F[i].h; return [W - w + 2, base - h * 0.988, w, h]; };
      const nx = ret ? 0.5 : 0.67, hRosto = ret ? (W * 1.75) / 1.173 : Math.max(H * 1.36, W * 0.72), yR = ret ? 0.62 : 0.46;

      let a, b, m = 0, modo = 0, corte = 0, vento = 0, clarao = 0, ra, rb, ga = [0, 0, 0, 0], gb = [0, 0, 0, 0], pa = [0.45, 0.42, 0.62, 0], pb = [0.45, 0.42, 0.62, 0];
      const boia = Math.sin(t * 1.7) * 0.008;
      if (p < 0.235) {                                   // rosto ao vento → gira → salto
        a = 2; b = 3; const k = clamp((p - 0.055) / 0.15), g = calmo ? 0 : k * k * (3 - 2 * k), pico = calmo ? 0 : Math.sin(k * Math.PI);
        const s = mix(1, 0.52, ss(0, 0.62, k)) * (1 + Math.sin(t * 0.5) * 0.008 + p * 0.5);
        ra = foco(2, hRosto * s, 0.452, 0.36, nx, mix(yR, ret ? 0.6 : 0.42, k)); vento = calmo ? 0 : 1 + pico;
        rb = salto(1 + 0.22 * (1 - ss(0.4, 1, k)));
        const ang = g * Math.PI * 2; ga = [ang, pico * 0.5, 0, pico * 0.05]; gb = [ang - Math.PI * 2, pico * 0.5, 0, pico * 0.05];
        pa = [0.452, 0.4, 0.95, 0]; pb = [0.45, 0.42, mix(0.49, 0.56, ss(0.75, 1, k)), boia]; m = ss(0.4, 0.62, k);
      } else if (p < 0.42) {                              // cai em pé na mesa
        a = 3; b = 1; const k = clamp((p - 0.235) / 0.055), q = k * k; ra = salto(1); rb = pe(1);
        const v = calmo ? 0 : Math.sin(k * Math.PI);
        pa = [0.45, 0.42, 0.56, mix(boia, 0.11, q)]; ga = [0, 0, v * 0.12, 0]; gb = [0, 0, v * 0.05, 0]; m = ss(0.62, 1, k);
        const am = calmo ? 0 : Math.sin(clamp((p - 0.285) / 0.045) * Math.PI) * 0.03; rb[1] += rb[3] * am; rb[3] *= 1 - am;
      } else if (p < 0.615) { a = 1; b = 4; ra = pe(1); rb = pe(4); modo = 1; corte = clamp((p - 0.45) / 0.13); treme(rb, 1); }
      else if (p < 0.79) { a = 4; b = 5; ra = pe(4); rb = pe(5); modo = 1; corte = clamp((p - 0.63) / 0.075); treme(ra, 1); treme(rb, 1); }
      else {                                             // suspense no rosto → pronto
        a = 5; b = 6; const z = ss(0.79, 0.835, p), k = clamp((p - 0.882) / 0.036), r1 = pe(5), r2 = foco(5, ret ? (W * 2.3) / 1.22 : Math.max(H * 1.5, W * 0.85), 0.292, 0.225, nx, ret ? 0.6 : 0.46);
        ra = r1.map((v, i) => mix(v, r2[i], z)); const zz = 1 + (calmo ? 0 : k * 0.35); ra = [ra[0] - (nx * W - ra[0]) * (zz - 1), ra[1] - (H * 0.46 - ra[1]) * (zz - 1), ra[2] * zz, ra[3] * zz];
        const h6 = ret ? (W * 1.05 * F[6].h) / F[6].w : Math.min(H * 0.95, (W * 0.62 * F[6].h) / F[6].w), w6 = (h6 * F[6].w) / F[6].h, e = calmo ? 1 : 1 + 0.12 * (1 - ss(0.4, 1, k));
        rb = [(ret ? 0.5 : 0.6) * W - 0.47 * w6 * e, H + 3 - h6 * e, w6 * e, h6 * e];
        const v = calmo ? 0 : Math.sin(k * Math.PI); ga = [0, 0, 0, v * 0.3]; gb = [0, 0, 0, v * 0.2]; pa = [0.292, 0.225, 0.6, 0]; m = ss(0.35, 0.7, k); clarao = v * v * 0.55;
        if (k > 0.5 && armada) { festa = T0; armada = false; } if (k <= 0) armada = true;
      }
      function salto(e) { const h = (ret ? (W * 1.12) / 1.173 : Math.min(H * 0.97, (W * 0.68) / 1.173)) * e, w = h * 1.173; return [(ret ? 0.5 : 0.67) * W - 0.45 * w, H + 2 - h - (h / e) * (e - 1) * 0.1, w, h]; }
      function treme(r, f) { if (!calmo) { r[0] += Math.sin(t * 23) * 0.35 * f; } }

      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[a]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[b]);
      // quadros borrados pelo movimento podem ser leves; parado, resolução cheia
      borrado = ga[1] + Math.abs(ga[2]) + ga[3] + gb[1] + Math.abs(gb[2]) + gb[3] > 0.002;
      const quer = borrado ? leve : cheio; if (quer !== dpr) { dpr = quer; tam(); }
      const D = (r) => r.map((v) => v * dpr);
      gl.uniform2f(u('uRes'), canvas.width, canvas.height); gl.uniform1f(u('uT'), t % 1000); gl.uniform4fv(u('uRA'), D(ra)); gl.uniform4fv(u('uRB'), D(rb)); gl.uniform4fv(u('uGA'), ga); gl.uniform4fv(u('uGB'), gb); gl.uniform4fv(u('uPA'), pa); gl.uniform4fv(u('uPB'), pb);
      gl.uniform1f(u('uVento'), vento); gl.uniform1f(u('uMix'), m); gl.uniform1f(u('uCorte'), corte); gl.uniform1f(u('uModo'), modo); gl.uniform1f(u('uClarao'), clarao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // camada de tufos e confete
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, extras.width, extras.height); if (calmo) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const U = Math.min(W, H * 1.4) / 900;
      if (p > 0.08 && p < 0.27) { const k = clamp((p - 0.1) / 0.15), e = 1 - (1 - k) ** 2, c = [nx * W, (ret ? 0.6 : 0.42) * H];
        for (const f of TF) desenhaTufo(f, c[0] + Math.cos(f.r) * (0.12 + e * f.d * 0.62) * Math.max(W * 0.7, H), c[1] + Math.sin(f.r) * (0.12 + e * f.d * 0.5) * H + e * e * H * 0.15, f.r + e * f.v, U * f.s * 0.8, ss(0, 0.12, k) * (1 - ss(0.72, 1, k))); }
      if (modo && p < 0.76) { const r = pe(1), fr = p < 0.615 ? corte : 1 - corte, x0 = r[0] + r[2] * mix(1.05, -0.05, corte);
        if (corte > 0.02 && corte < 0.99) TF.forEach((f, i) => { if (i > 22) return; const c = (T0 * 0.42 * (0.7 + f.d * 0.4) + f.a) % 1; const x = clamp(x0 + (f.x - 0.5) * r[2] * 0.3, r[0] + r[2] * 0.12, r[0] + r[2]); desenhaTufo(f, x + Math.sin(c * 7 + f.r) * 14 * U, r[1] + r[3] * mix(0.28 + f.y * 0.3, 0.96, c * c), f.r + c * f.v, U * f.s * 0.62, ss(0, 0.1, c) * (1 - ss(0.85, 1, c)) * ss(0, 0.06, corte) * ss(1, 0.93, corte)); }); }
      const ft = T0 - festa; if (ft > 0 && ft < 4) for (const c of CF) { const q = ft - c.o; if (q < 0) continue; const y = H * (1.05 - c.v * q * 1.5 + 0.62 * q * q); if (y > H + 20) continue; cx.save(); cx.translate(c.x * W + Math.sin(q * 3 + c.r) * 16, y); cx.rotate(c.r + q * c.s * 0.5); cx.scale(1, Math.cos(q * c.s)); cx.fillStyle = c.c; cx.fillRect(-c.w / 2, -c.w * 0.75, c.w, c.w * 1.5); cx.restore(); }
    }
    function desenhaTufo(f, x, y, r, s, al) { if (al <= 0.01) return; cx.save(); cx.globalAlpha = al; cx.translate(x, y); cx.rotate(r); cx.scale(s, s); const g = tufo[f.k]; if (g.width) cx.drawImage(g, -g.width / 2, -g.height / 2); cx.restore(); }

    let on = false, id = 0, ant = 0, n = 0, soma = 0;
    const laco = (ms) => { if (!on) return; id = requestAnimationFrame(laco);
      if (ant && ms - ant < 200) { soma += ms - ant; if (++n === 24) { if (soma / n > 30) { if (borrado) leve = Math.max(0.75, leve * 0.8); else cheio = Math.max(Math.min(1.25, devicePixelRatio || 1), cheio * 0.88); } n = soma = 0; } } ant = ms; quadro(ms); };
    return { ligar(v) { if (v === on) return; on = v; ant = 0; v ? (id = requestAnimationFrame(laco)) : cancelAnimationFrame(id); }, progresso(v, fh) { alvo = v; faixaH = fh; }, desenhar: () => quadro(performance.now()), get prontas() { return prontas; } };
  };
})();
