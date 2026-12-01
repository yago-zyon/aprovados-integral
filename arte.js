// Arte "aprovado" do Integral no navegador — porta do gerar.py + braco.py.
// Fluxo: foto → recorte (ISNet) + pose (cotovelo/punho) → escrita no braço → FEED 1080x1350 e STORY 1080x1920.

const AZUL = '#022a93', AMARELO = '#fdbf07', CREME = '#fdfbe7', AZUL_NOME = '#04347f';
const K = -0.0993, X0 = 108.5;
const FORMATOS = {
  FEED: { base: 'assets/base_feed.png', W: 1080, H: 1350, dy_faixa: 0, foto_top: 185, foto_cx: 550, nome_c: [952.5, 675] },
  STORY: { base: 'assets/base_story.png', W: 1080, H: 1920, dy_faixa: 202, foto_top: 387, foto_cx: 573, nome_c: [953, 881] },
};
const CAIXA = [108.5, 978.0, 886.4, 1069.8];
const ROTULO_TOPO = 807.8, ROTULO_BASE = 887.2;
const CURSO_X0 = 139, CURSO_X1 = 950, CURSO_CAP = 158, CURSO_BASE = 1058;
const FACUL_PAD_E = 26, FACUL_PAD_D = 25, FACUL_CAP = 59, FACUL_BASE = 877.5;
const ESTRELAS_ALEM = 123, ESTRELAS_TOPO = 811.70975;
const SS = 2;
const ESCALA = 0.85;
const TRAB_MAX = 2000;            // maior lado da foto de trabalho
const TINTA = [25, 28, 45];

const SEGUROS = new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz012356789,.:;? ');
const FONTE_ACENTO = { '́': 'Á', '̀': 'À', '̂': 'Â', '̃': 'Ã', '̈': 'Ä', '̧': 'Ç' };

const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const tick = () => new Promise(r => setTimeout(r, 0));

// ---------- fontes e imagens ----------
let prontos = null;
export function carregarAssets() {
  if (prontos) return prontos;
  const fontes = [
    ['RocComp', 'assets/Fontspring-DEMO-rocgroteskcomp-heavy.otf'],
    ['RocCond', 'assets/Fontspring-DEMO-rocgroteskcond-heavy.otf'],
    ['RocMed', 'assets/Fontspring-DEMO-rocgroteskcond-medium.otf'],
    ['AntonX', 'assets/Anton-Regular.ttf'],
    ['MarkerX', 'assets/PermanentMarker-Regular.ttf'],
  ];
  const img = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
  prontos = Promise.all([
    ...fontes.map(async ([n, u]) => { const f = new FontFace(n, `url("${u}")`); await f.load(); document.fonts.add(f); }),
    img(FORMATOS.FEED.base), img(FORMATOS.STORY.base), img('assets/stars_flat.png'),
  ]).then(r => ({ feed: r[5], story: r[6], estrelas: r[7] }));
  return prontos;
}

// ---------- texto com cap-height exata (texto_img) ----------
function capHeight(fam, size) {
  const c = tela(4, 4).getContext('2d');
  c.font = `${size}px ${fam}`;
  return c.measureText('H').actualBoundingBoxAscent;
}
function tamanhoPraCap(fam, cap) { return Math.max(1, Math.round(100 * cap / capHeight(fam, 100))); }

function recorteAcento(mark, cap, cor) {
  const fs = tamanhoPraCap('AntonX', cap);
  const capa = capHeight('AntonX', fs);
  const g = FONTE_ACENTO[mark];
  const m = tela(1, 1).getContext('2d'); m.font = `${fs}px AntonX`;
  const w = Math.ceil(m.measureText(g).width) + 20, h = Math.ceil(capa * 2.2), base = Math.round(capa * 1.5);
  const c = tela(w, h), x = c.getContext('2d');
  x.font = `${fs}px AntonX`; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  x.fillText(g, 10, base);
  const y0 = mark === '̧' ? base + 2 : 0, y1 = mark === '̧' ? h : Math.round(base - capa - 2);
  if (y1 <= y0) return [null, 0];
  const d = x.getImageData(0, y0, w, y1 - y0).data;
  let bx0 = w, by0 = 1e9, bx1 = -1, by1 = -1;
  for (let yy = 0; yy < y1 - y0; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 0) {
    if (xx < bx0) bx0 = xx; if (xx > bx1) bx1 = xx; if (yy < by0) by0 = yy; if (yy > by1) by1 = yy;
  }
  if (bx1 < 0) return [null, 0];
  const pw = bx1 - bx0 + 1, ph = by1 - by0 + 1;
  const out = tela(pw, ph), o = out.getContext('2d');
  o.drawImage(c, bx0, y0 + by0, pw, ph, 0, 0, pw, ph);
  o.globalCompositeOperation = 'source-in'; o.fillStyle = cor; o.fillRect(0, 0, pw, ph);
  if (mark === '̧') return [out, y0 + by0 - base];
  return [out, (y0 + by1 + 1) - (base - capa)];
}

function textoImg(texto, fam, cap, cor, tracking = 0) {
  texto = texto.toUpperCase();
  const capss = cap * SS;
  const fs = tamanhoPraCap(fam, capss), fsb = tamanhoPraCap('AntonX', capss);
  const med = tela(1, 1).getContext('2d');
  const fonte = b => SEGUROS.has(b) ? `${fs}px ${fam}` : `${fsb}px AntonX`;
  const larg = (s, f) => { med.font = f; return med.measureText(s).width; };
  const letras = [...texto].map(ch => { const d = [...ch.normalize('NFD')]; return [d[0], d.slice(1).filter(m => m in FONTE_ACENTO)]; });
  const temAcima = letras.some(([, ms]) => ms.some(m => m !== '̧'));
  const temAbaixo = letras.some(([, ms]) => ms.includes('̧'));
  const topPad = Math.floor(capss * (temAcima ? 0.34 : 0.04)), botPad = Math.floor(capss * (temAbaixo ? 0.26 : 0.04));
  const trk = tracking * fs;
  const xs = []; let x = 0;
  letras.forEach(([b], i) => {
    xs.push(x);
    x += larg(b, fonte(b)) + trk;
    const prox = letras[i + 1];
    if (prox && SEGUROS.has(b) && SEGUROS.has(prox[0]) && b !== ' ') {
      const f = `${fs}px ${fam}`;
      x += larg(b + prox[0], f) - larg(b, f) - larg(prox[0], f);
    }
  });
  const w = Math.floor(x - trk + 4 * SS), h = topPad + Math.floor(capss) + botPad;
  const c = tela(w, h), g = c.getContext('2d');
  g.fillStyle = cor; g.textBaseline = 'alphabetic';
  const baseY = topPad + capss;
  letras.forEach(([b, ms], i) => {
    g.font = fonte(b);
    g.fillText(b, xs[i], baseY);
    const lw = g.measureText(b).width;
    for (const m of ms) {
      const [ac, off] = recorteAcento(m, capss, cor);
      if (!ac) continue;
      const ax = Math.round(xs[i] + lw / 2 - ac.width / 2);
      const ay = m === '̧' ? Math.round(baseY + off) : Math.round(topPad + off - ac.height);
      g.drawImage(ac, ax, Math.max(ay, 0));
    }
  });
  return { c, base: baseY, top: topPad };
}

// ---------- faixa inclinada (curso + faculdade + estrelas) ----------
function geometriaRotulo(faculdade) {
  const f = textoImg(faculdade, 'RocCond', FACUL_CAP, AZUL);
  const fw = Math.min(f.c.width / SS, 560);
  return { f, fw, rotX1: X0 + FACUL_PAD_E + fw + FACUL_PAD_D };
}

function desenharFaixa(ctx, curso, faculdade, dy, estrelas) {
  ctx.save();
  ctx.setTransform(1, K, 0, 1, 0, -K * X0);   // y' = y + K*(x - X0)
  const { f, fw, rotX1 } = geometriaRotulo(faculdade);
  let ex = rotX1 + ESTRELAS_ALEM - estrelas.width / SS, sx = 0;
  if (ex < X0 + 20) { sx = (X0 + 20 - ex) * SS; ex = X0 + 20; }
  ctx.drawImage(estrelas, sx, 0, estrelas.width - sx, estrelas.height, ex, ESTRELAS_TOPO + dy, (estrelas.width - sx) / SS, estrelas.height / SS);
  ctx.fillStyle = AMARELO;
  ctx.fillRect(X0, ROTULO_TOPO + dy, rotX1 - X0 + 0.5, ROTULO_BASE - ROTULO_TOPO + 0.5);
  ctx.drawImage(f.c, X0 + FACUL_PAD_E, FACUL_BASE + dy - f.base / SS, fw, f.c.height / SS);
  const [x0, x1, t, b] = CAIXA;
  ctx.fillStyle = CREME;
  ctx.fillRect(x0, t + dy, x1 - x0 + 0.5, b - t + 0.5);
  const acento = [...curso.toUpperCase()].some(ch => ch.normalize('NFD') !== ch);
  let cap = CURSO_CAP * (acento ? 0.84 : 1);
  let ci = textoImg(curso, 'RocComp', cap, AZUL);
  const alvo = CURSO_X1 - CURSO_X0;
  let esc = alvo * SS / ci.c.width, reduziu = false;
  if (esc < 0.55) { ci = textoImg(curso, 'RocComp', cap * esc / 0.55, AZUL); esc = alvo * SS / ci.c.width; reduziu = true; }
  let baseAlvo = acento ? CURSO_BASE - 4 : CURSO_BASE;
  if (acento || reduziu) baseAlvo = (t + b) / 2 + (ci.base - ci.top) / SS / 2;
  ctx.drawImage(ci.c, CURSO_X0, baseAlvo + dy - ci.base / SS, alvo, ci.c.height / SS);
  ctx.restore();
}

// ---------- blur gaussiano (3 caixas) em Float32Array ----------
function caixas(sigma) {
  const n = 3, wIdeal = Math.sqrt(12 * sigma * sigma / n + 1);
  let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--;
  const wu = wl + 2, m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
  return Array.from({ length: n }, (_, i) => ((i < m ? wl : wu) - 1) / 2);
}
function caixaH(src, dst, w, h, r) {
  const iarr = 1 / (r + r + 1);
  for (let y = 0; y < h; y++) {
    let ti = y * w, li = ti, ri = ti + r;
    const fv = src[ti], lv = src[ti + w - 1];
    let val = (r + 1) * fv;
    for (let j = 0; j < r; j++) val += src[ti + Math.min(j, w - 1)];
    for (let j = 0; j <= r; j++) { val += (ri < y * w + w ? src[ri] : lv) - fv; dst[ti++] = val * iarr; ri++; }
    for (let j = r + 1; j < w - r; j++) { val += src[ri++] - src[li++]; dst[ti++] = val * iarr; }
    for (let j = Math.max(w - r, r + 1); j < w; j++) { val += lv - src[li++]; dst[ti++] = val * iarr; }
  }
}
function caixaV(src, dst, w, h, r) {
  const iarr = 1 / (r + r + 1);
  for (let x = 0; x < w; x++) {
    let ti = x, li = ti, ri = ti + r * w;
    const fv = src[ti], lv = src[ti + w * (h - 1)];
    let val = (r + 1) * fv;
    for (let j = 0; j < r; j++) val += src[ti + Math.min(j, h - 1) * w];
    for (let j = 0; j <= r; j++) { val += (ri < w * h ? src[ri] : lv) - fv; dst[ti] = val * iarr; ri += w; ti += w; }
    for (let j = r + 1; j < h - r; j++) { val += src[ri] - src[li]; ri += w; li += w; dst[ti] = val * iarr; ti += w; }
    for (let j = Math.max(h - r, r + 1); j < h; j++) { val += lv - src[li]; li += w; dst[ti] = val * iarr; ti += w; }
  }
}
function borra(src, w, h, sigma) {
  if (sigma < 0.3) return Float32Array.from(src);
  const a = Float32Array.from(src), b = new Float32Array(src.length);
  for (const r0 of caixas(sigma)) {
    const r = Math.max(0, Math.min(Math.round(r0), Math.floor((Math.min(w, h) - 1) / 2)));
    if (r === 0) continue;
    caixaH(a, b, w, h, r); caixaV(b, a, w, h, r);
  }
  return a;
}

// ---------- limpar_bordas (halo do fundo no cabelo) ----------
function limparBordas(rgba, w, h, choke = 0.18) {
  const n = w * h, raio = Math.max(4, Math.floor(w / 300));
  const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), a = new Float32Array(n);
  for (let i = 0; i < n; i++) { R[i] = rgba[i * 4]; G[i] = rgba[i * 4 + 1]; B[i] = rgba[i * 4 + 2]; a[i] = rgba[i * 4 + 3] / 255; }
  const solido = new Float32Array(n); for (let i = 0; i < n; i++) solido[i] = a[i] > 0.97 ? 1 : 0;
  const cR = Float32Array.from(R), cG = Float32Array.from(G), cB = Float32Array.from(B);
  const falta = new Uint8Array(n); for (let i = 0; i < n; i++) falta[i] = a[i] <= 0.97 ? 1 : 0;
  const mul = (x, y) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = x[i] * y[i]; return o; };
  for (const r of [raio, raio * 3, raio * 9]) {
    const pesos = borra(solido, w, h, r);
    const sR = borra(mul(R, solido), w, h, r), sG = borra(mul(G, solido), w, h, r), sB = borra(mul(B, solido), w, h, r);
    for (let i = 0; i < n; i++) if (falta[i] && pesos[i] > 0.02) { cR[i] = sR[i] / pesos[i]; cG[i] = sG[i] / pesos[i]; cB[i] = sB[i] / pesos[i]; falta[i] = 0; }
  }
  const L = new Float32Array(n), transp = new Float32Array(n), escuro = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = (0.299 * R[i] + 0.587 * G[i] + 0.114 * B[i]) / 255;
    transp[i] = a[i] < 0.05 ? 1 : 0;
    escuro[i] = solido[i] * (L[i] < 0.42 ? 1 : 0);
  }
  const wt = borra(transp, w, h, raio * 12), bgS = borra(mul(L, transp), w, h, raio * 12);
  const we = borra(escuro, w, h, raio * 10), fgS = borra(mul(L, escuro), w, h, raio * 10);
  const perto = borra(transp, w, h, raio * 3);
  // parede ENTRE cachos (longe da borda, às vezes na sombra): claro, sem cor, perto de fio escuro e não cercado de pele
  const sat = new Float32Array(n), fgLa = new Float32Array(n), nc = new Float32Array(n), pele = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const mx = Math.max(R[i], G[i], B[i]), mn = Math.min(R[i], G[i], B[i]);
    sat[i] = (mx - mn) / Math.max(mx, 1);
    fgLa[i] = fgS[i] / Math.max(we[i], 1e-3);
    nc[i] = sat[i] < 0.13 && L[i] > fgLa[i] + 0.2 ? 1 : 0;
    pele[i] = solido[i] * (sat[i] > 0.2 && L[i] > 0.2 ? 1 : 0);
  }
  const peleViz = borra(pele, w, h, raio * 3), ncB = borra(nc, w, h, raio * 4), LncB = borra(mul(L, nc), w, h, raio * 4);
  let cabR = null, cabG = null, cabB = null;
  const mexe = new Uint8Array(n); let algum = false;
  for (let i = 0; i < n; i++) {
    const bgL = bgS[i] / Math.max(wt[i], 1e-3), fgL = fgLa[i];
    if (wt[i] > 0.03 && we[i] > 0.05 && fgL < 0.40 && bgL > fgL + 0.25 && perto[i] > 0.01) {
      const aEst = Math.min(1, Math.max(0, (bgL - L[i]) / Math.max(bgL - fgL, 1e-3)));
      const k = Math.min(1, Math.max(0, (0.13 - sat[i]) / 0.05)) * (L[i] > fgL + 0.08 ? 1 : 0);
      if (aEst < a[i] && k > 0) { a[i] = a[i] * (1 - k) + aEst * k; mexe[i] = 1; algum = true; }
    }
    if (nc[i] && we[i] > 0.05 && wt[i] > 0.03 && fgL < 0.40 && peleViz[i] < 0.3) {
      const Lref = LncB[i] / Math.max(ncB[i], 1e-3) - 0.05;
      const aLoc = Math.min(1, Math.max(0, (Lref - L[i]) / Math.max(Lref - fgL, 1e-3)));
      if (aLoc < a[i]) { a[i] = aLoc; mexe[i] = 1; algum = true; }
    }
  }
  if (algum) {
    const Rn = new Float32Array(n), Gn = new Float32Array(n), Bn = new Float32Array(n);
    for (let i = 0; i < n; i++) { Rn[i] = R[i] / 255 * escuro[i]; Gn[i] = G[i] / 255 * escuro[i]; Bn[i] = B[i] / 255 * escuro[i]; }
    cabR = borra(Rn, w, h, raio * 10); cabG = borra(Gn, w, h, raio * 10); cabB = borra(Bn, w, h, raio * 10);
    for (let i = 0; i < n; i++) if (mexe[i]) { const d = Math.max(we[i], 1e-3); cR[i] = cabR[i] / d * 255; cG[i] = cabG[i] / d * 255; cB[i] = cabB[i] / d * 255; }
  }
  const a2 = new Float32Array(n);
  for (let i = 0; i < n; i++) a2[i] = Math.min(1, Math.max(0, (a[i] - choke) / (1 - choke)));
  const out = new Uint8ClampedArray(n * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let mn = 1;
    for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++)
      for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) { const v = a2[yy * w + xx]; if (v < mn) mn = v; }
    const i = y * w + x;
    out[i * 4] = cR[i]; out[i * 4 + 1] = cG[i]; out[i * 4 + 2] = cB[i];
    out[i * 4 + 3] = Math.round((mn * 0.5 + a2[i] * 0.5) * 255);
  }
  return out;
}

// ---------- escrita de canetão (braco.py) ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

function mascaraEscrita(texto, seed) {
  const rnd = rng(seed * 7919 + 17);
  const uni = (a, b) => a + (b - a) * rnd();
  const med = tela(1, 1).getContext('2d');
  med.font = '400px MarkerX';
  const pecas = []; let x = 0;
  for (const ch of texto) {
    if (ch === ' ') { x += med.measureText(' ').width * 0.8; continue; }
    const s = 400 * uni(0.95, 1.05);
    med.font = `${s}px MarkerX`;
    const m = med.measureText(ch);
    pecas.push({ ch, s, x, rot: uni(-2, 2) * Math.PI / 180, jy: uni(-7, 7), m });
    x += m.width * 0.97;
  }
  const W = Math.ceil(x + 200), H = 700;
  const c = tela(W, H), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  for (const p of pecas) {
    const asc = p.m.actualBoundingBoxAscent, desc = p.m.actualBoundingBoxDescent;
    const cx = p.x + 40 + p.m.width / 2, cy = 450 + p.jy + (desc - asc) / 2;
    g.save(); g.translate(cx, cy); g.rotate(-p.rot);
    g.font = `${p.s}px MarkerX`;
    g.fillText(p.ch, -p.m.width / 2, -(desc - asc) / 2);
    g.restore();
  }
  // corta na tinta e aplica a textura (tinta um pouco falhada)
  const d = g.getImageData(0, 0, W, H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (d.data[(yy * W + xx) * 4 + 3] > 0) {
    if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
  }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const ruido = new Float32Array(cw * ch); for (let i = 0; i < ruido.length; i++) ruido[i] = rnd();
  const rb = borra(ruido, cw, ch, 3);
  // traço de canetinha: afina a Permanent Marker (erosão 14 px na escala 400, como o braco.py)
  let al = new Float32Array(cw * ch);
  for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) al[yy * cw + xx] = d.data[((yy + y0) * W + xx + x0) * 4 + 3] / 255;
  const AF = 14, tmp = new Float32Array(cw * ch);
  for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) {
    let mn = 1; for (let k = Math.max(0, xx - AF); k <= Math.min(cw - 1, xx + AF); k++) { const v = al[yy * cw + k]; if (v < mn) mn = v; }
    tmp[yy * cw + xx] = mn;
  }
  for (let xx = 0; xx < cw; xx++) for (let yy = 0; yy < ch; yy++) {
    let mn = 1; for (let k = Math.max(0, yy - AF); k <= Math.min(ch - 1, yy + AF); k++) { const v = tmp[k * cw + xx]; if (v < mn) mn = v; }
    al[yy * cw + xx] = mn;
  }
  const out = tela(cw, ch), og = out.getContext('2d'), od = og.createImageData(cw, ch);
  for (let yy = 0; yy < ch; yy++) for (let xx = 0; xx < cw; xx++) {
    const a = al[yy * cw + xx];
    const v = Math.min(1, a * (0.80 + 0.35 * rb[yy * cw + xx]));
    const i = (yy * cw + xx) * 4; od.data[i] = od.data[i + 1] = od.data[i + 2] = 255; od.data[i + 3] = v * 255;
  }
  og.putImageData(od, 0, 0);
  return out;
}

function escreverNoBraco(foto, itens) {
  // foto: canvas de trabalho (RGB). itens: [{texto, cx, cy, largura, ang(rad)}]
  const w = foto.width, h = foto.height;
  const m = tela(w, h), mg = m.getContext('2d');
  let caixa = [w, h, 0, 0];
  itens.forEach((it, n) => {
    const mk = mascaraEscrita(it.texto, 11 + n);
    const esc = it.largura / mk.width, hh = mk.height * esc;
    mg.save(); mg.translate(it.cx, it.cy); mg.rotate(it.ang);
    mg.drawImage(mk, -it.largura / 2, -hh / 2, it.largura, hh);
    mg.restore();
    const r = Math.hypot(it.largura, hh) / 2 + 20;
    caixa = [Math.min(caixa[0], it.cx - r), Math.min(caixa[1], it.cy - r), Math.max(caixa[2], it.cx + r), Math.max(caixa[3], it.cy + r)];
    it.sigma = Math.max(0.9, 0.0085 * hh);   // nunca mais nítida que a foto
  });
  // borda macia: blur só na região da escrita
  const bx = Math.max(0, Math.floor(caixa[0])), by = Math.max(0, Math.floor(caixa[1]));
  const bw = Math.min(w, Math.ceil(caixa[2])) - bx, bh = Math.min(h, Math.ceil(caixa[3])) - by;
  if (bw <= 0 || bh <= 0) return;
  const d = mg.getImageData(bx, by, bw, bh);
  const al = new Float32Array(bw * bh); for (let i = 0; i < al.length; i++) al[i] = d.data[i * 4 + 3] / 255;
  const sig = Math.max(...itens.map(i => i.sigma));
  const ab = borra(al, bw, bh, sig);
  const t = tela(bw, bh), tg = t.getContext('2d'), td = tg.createImageData(bw, bh);
  for (let i = 0; i < al.length; i++) { td.data[i * 4] = TINTA[0]; td.data[i * 4 + 1] = TINTA[1]; td.data[i * 4 + 2] = TINTA[2]; td.data[i * 4 + 3] = Math.min(255, ab[i] * 0.82 * 255); }
  tg.putImageData(td, 0, 0);
  const fg = foto.getContext('2d');
  fg.save(); fg.globalCompositeOperation = 'multiply'; fg.drawImage(t, bx, by); fg.restore();
}

// ---------- pose → onde escrever ----------
function planejarBraco(lm, w, h, curso, faculdade, d, alpha) {
  // lm: landmarks normalizados da MediaPipe. 13/15 = cotovelo/punho esquerdo, 14/16 = direito.
  const P = i => ({ x: lm[i].x * w, y: lm[i].y * h, v: lm[i].visibility ?? 1 });
  const antebracos = [[P(13), P(15)], [P(14), P(16)]].map(([e, p]) => {
    let a = e, b = p;
    if (b.x < a.x) [a, b] = [b, a];                    // lê da esquerda pra direita
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    return { a, b, L, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, ang: Math.atan2(b.y - a.y, b.x - a.x), vis: Math.min(e.v, p.v) };
  });
  if (antebracos.some(f => f.L < w * 0.05)) return null;
  const fs = antebracos.map(f => refinarAntebraco(f, d, alpha, w, h));
  fs.sort((u, v) => u.cy - v.cy);                        // de cima = curso, de baixo = faculdade
  const largura = (texto, f) => {
    const n = [...texto].reduce((s, c) => s + (c === ' ' ? 0.6 : 1), 0);
    let l = f.L * Math.min(0.8, 0.088 * n);
    if (f.espessura) l = Math.min(l, f.espessura * 0.62 * n / 1.17);   // altura da letra ≤ 62% da espessura do braço
    return l;
  };
  return [
    { texto: curso.toUpperCase(), ...fs[0], largura: largura(curso, fs[0]), t: 0 },
    { texto: faculdade.toUpperCase(), ...fs[1], largura: largura(faculdade, fs[1]), t: 0 },
  ];
}

// ajusta ângulo/centro pela PELE do antebraço (a pose dá cotovelo/punho só aproximados)
function ehPele(d, alpha, w, h, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  const i = y * w + x;
  if (alpha[i] < 128) return false;
  const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
  const Y = 0.299 * r + 0.587 * g + 0.114 * b;
  return Y > 60 && r > b + 10 && r > g + 3;   // pele: clara e avermelhada (camiseta escura, estampa azul/verde não passa)
}
function refinarAntebraco(f, d, alpha, w, h) {
  for (let volta = 0; volta < 2; volta++) {
    const ux = Math.cos(f.ang), uy = Math.sin(f.ang), nx = -uy, ny = ux;
    const pts = [], esp = [];
    const alcance = Math.round(f.L * 0.35);
    for (let k = 0; k <= 24; k++) {
      const s = -0.32 + 0.64 * k / 24;                 // parte central do antebraço (longe da mão)
      const px = f.cx + ux * s * f.L, py = f.cy + uy * s * f.L;
      const pele = [];
      for (let t = -alcance; t <= alcance; t++) pele.push(ehPele(d, alpha, w, h, px + nx * t, py + ny * t));
      // trechos de pele (tolerando falhas de 3 px, ex.: pulseira)
      const trechos = []; let ini = -1, falha = 0;
      for (let j = 0; j <= pele.length; j++) {
        if (j < pele.length && pele[j]) { if (ini < 0) ini = j; falha = 0; }
        else if (ini >= 0) { falha++; if (falha > 6 || j === pele.length) { trechos.push([ini, j - falha]); ini = -1; falha = 0; } }
      }
      const bons = trechos.map(([a, b]) => ({ a: a - alcance, b: b - alcance, e: b - a + 1 })).filter(t => t.e > f.L * 0.07 && t.e < f.L * 0.5);
      if (!bons.length) continue;
      bons.sort((p, q) => Math.min(Math.abs(p.a), Math.abs(p.b), p.a <= 0 && p.b >= 0 ? 0 : 1e9) - Math.min(Math.abs(q.a), Math.abs(q.b), q.a <= 0 && q.b >= 0 ? 0 : 1e9));
      const t0 = (bons[0].a + bons[0].b) / 2;
      pts.push([px + nx * t0, py + ny * t0]); esp.push(bons[0].e);
    }
    if (pts.length < 8) return f;
    // reta pelos pontos do meio do braço (componente principal), descartando os mais fora
    let mx = 0, my = 0; pts.forEach(([x, y]) => { mx += x; my += y; }); mx /= pts.length; my /= pts.length;
    let sxx = 0, sxy = 0, syy = 0; pts.forEach(([x, y]) => { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; });
    let ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    if (Math.abs(ang - f.ang) > Math.PI / 2) ang += ang < f.ang ? Math.PI : -Math.PI;
    if (Math.abs(ang - f.ang) > 0.45) return f;      // não confia em mudança grande demais
    esp.sort((a, b) => a - b);
    const sMeio = (f.cx - mx) * Math.cos(ang) + (f.cy - my) * Math.sin(ang);
    f = { ...f, ang, cx: mx + Math.cos(ang) * sMeio, cy: my + Math.sin(ang) * sMeio, espessura: esp[Math.floor(esp.length / 2)] };
  }
  return f;
}

// área que a faixa cobre (coords do formato, antes da inclinação) — a escrita não pode ficar ali
function colide(px, py, rotX1, dyFaixa) {
  const yu = py - K * (px - X0);                       // desfaz a inclinação
  const margem = 10;
  if (px >= X0 - margem && px <= rotX1 + ESTRELAS_ALEM + margem && yu > Math.min(ROTULO_TOPO, ESTRELAS_TOPO) + dyFaixa - margem) return true;
  if (px >= X0 - margem && px <= CAIXA[1] + margem && yu > CAIXA[2] + dyFaixa - margem) return true;
  return false;
}

function cantosTexto(it, alturaRel) {
  const ux = Math.cos(it.ang), uy = Math.sin(it.ang), nx = -uy, ny = ux;
  const cx = it.cx + ux * it.t, cy = it.cy + uy * it.t;
  const hw = it.largura / 2, hh = it.largura * alturaRel / 2;
  const pts = [];
  for (let s = -1; s <= 1.0001; s += 0.1) for (const q of [-1, 0, 1]) pts.push([cx + ux * hw * s + nx * hh * q, cy + uy * hw * s + ny * hh * q]);
  return pts;
}

// ---------- recorte: bbox sólida e centro da cabeça ----------
function medirSilhueta(alpha, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha[y * w + x] > 128) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const ate = y0 + Math.floor((y1 - y0) * 0.15);
  let hx0 = w, hx1 = -1;
  for (let y = y0; y <= ate; y++) for (let x = x0; x <= x1; x++) if (alpha[y * w + x] > 128) { if (x < hx0) hx0 = x; if (x > hx1) hx1 = x; }
  return { x0, y0, x1: x1 + 1, y1: y1 + 1, cabecaX: (hx0 + hx1 + 1) / 2 };
}

function posicao(fmt, sil, dx, dy) {
  const cfg = FORMATOS[fmt];
  const s = 640 * ESCALA / (sil.x1 - sil.x0);
  const cab = (sil.cabecaX - sil.x0) * s;
  return { s, px: Math.trunc(cfg.foto_cx - cab + dx), py: Math.trunc(cfg.foto_top + dy) };
}

// reduz em etapas (meia em meia) pra não serrilhar
function reduzir(src, sx, sy, sw, sh, dw, dh) {
  let c = tela(sw, sh); c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  while (c.width / 2 > dw * 1.05) {
    const n = tela(c.width / 2, c.height / 2), g = n.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); c = n;
  }
  const f = tela(dw, dh), g = f.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, dw, dh);
  return f;
}

function montar(fmt, assets, aluno, sil, nome, curso, faculdade, dx, dy) {
  const cfg = FORMATOS[fmt];
  const c = tela(cfg.W, cfg.H), g = c.getContext('2d');
  g.drawImage(fmt === 'FEED' ? assets.feed : assets.story, 0, 0);
  const { s, px, py } = posicao(fmt, sil, dx, dy);
  const sw = sil.x1 - sil.x0, sh = sil.y1 - sil.y0;
  const dw = Math.round(sw * s), dh = Math.round(sh * s);
  const foto = reduzir(aluno, sil.x0, sil.y0, sw, sh, dw, dh);
  // corta a foto abaixo da faixa, seguindo a inclinação
  const yb = CAIXA[3] + cfg.dy_faixa - 6;
  g.save();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(cfg.W, 0); g.lineTo(cfg.W, yb + K * (cfg.W - X0)); g.lineTo(0, yb - K * X0); g.closePath(); g.clip();
  g.drawImage(foto, px, py);
  g.restore();
  // nome na vertical
  const ni = textoImg(nome, 'RocMed', 12.2, AZUL_NOME, 0.04);
  const nw = ni.c.width / SS, nh = ni.c.height / SS;
  g.save(); g.translate(cfg.nome_c[0], cfg.nome_c[1]); g.rotate(-Math.PI / 2);
  g.imageSmoothingQuality = 'high'; g.drawImage(ni.c, -nw / 2, -nh / 2, nw, nh); g.restore();
  desenharFaixa(g, curso, faculdade, cfg.dy_faixa, assets.estrelas);
  return c;
}

// ---------- modelos (carregados uma vez) ----------
let pose = null;
async function detectorPose() {
  if (pose) return pose;
  const { PoseLandmarker, FilesetResolver } = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs');
  const fs = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm');
  pose = await PoseLandmarker.createFromOptions(fs, {
    baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task', delegate: 'CPU' },
    runningMode: 'IMAGE', numPoses: 1,
  });
  return pose;
}
let rb = null;
async function removedor() {
  if (!rb) rb = (await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm')).removeBackground;
  return rb;
}

function carregarFoto(arquivo) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo), i = new Image();
    i.onload = () => { URL.revokeObjectURL(url); ok(i); };
    i.onerror = () => erro(new Error('Não consegui abrir a foto.'));
    i.src = url;
  });
}

// ---------- tudo junto ----------
export async function gerarArte({ arquivo, nome, curso, faculdade, jaTemEscrita = false, aviso = () => {} }) {
  aviso('Preparando…');
  const assets = await carregarAssets();
  const img = await carregarFoto(arquivo);
  const k = Math.min(1, TRAB_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
  const foto = tela(w, h), fg = foto.getContext('2d');
  fg.imageSmoothingQuality = 'high'; fg.drawImage(img, 0, 0, w, h);

  aviso('Recortando a foto… (a primeira vez baixa o modelo, demora um pouco)');
  const remove = await removedor();
  const pngBlob = await new Promise(r => foto.toBlob(r, 'image/png'));
  const recorte = await remove(pngBlob, {
    model: 'isnet_fp16', output: { format: 'image/png' },
    progress: (key, atual, total) => { if (key.startsWith('fetch')) aviso(`Baixando o modelo de recorte… ${Math.round(100 * atual / total)}%`); },
  });
  const ri = await createImageBitmap(recorte);
  const rc = tela(w, h); rc.getContext('2d').drawImage(ri, 0, 0, w, h);
  const rgbaRecorte = rc.getContext('2d').getImageData(0, 0, w, h).data;
  const alpha = new Uint8ClampedArray(w * h); for (let i = 0; i < w * h; i++) alpha[i] = rgbaRecorte[i * 4 + 3];
  const sil = medirSilhueta(alpha, w, h);
  if (sil.x1 <= sil.x0) throw new Error('Não encontrei a pessoa na foto.');

  let dy = 0, avisoBraco = '';
  if (!jaTemEscrita) {
    aviso('Achando os braços…');
    let plano = null;
    try {
      const det = await detectorPose();
      const res = det.detect(foto);
      if (res.landmarks && res.landmarks[0]) plano = planejarBraco(res.landmarks[0], w, h, curso, faculdade, fg.getImageData(0, 0, w, h).data, alpha);
    } catch (e) { console.error(e); }
    if (!plano) avisoBraco = 'Não consegui achar os braços: a arte saiu sem a escrita no braço.';
    else {
      // afasta a escrita das estrelas/rótulo: desliza no antebraço; se não der, sobe a foto
      const alturaRel = 0.2;
      const { rotX1 } = geometriaRotulo(faculdade);
      const livre = it => ['FEED', 'STORY'].every(fmt => {
        const { s, px, py } = posicao(fmt, sil, 0, dy);
        const dyf = FORMATOS[fmt].dy_faixa;
        return cantosTexto(it, alturaRel).every(([x, y]) => !colide(px + (x - sil.x0) * s, py + (y - sil.y0) * s, rotX1, dyf));
      });
      const passos = [0];
      for (let i = 1; i <= 12; i++) passos.push(i * 0.02, -i * 0.02);
      let ok = false;
      for (dy = 0; dy >= -90 && !ok; dy -= 10) {
        ok = plano.every(it => {
          const folga = Math.max(0, it.L / 2 - it.largura / 2);
          for (const p of passos) { const t = p * it.L; if (Math.abs(t) > folga + 1) continue; it.t = t; if (livre(it)) return true; }
          it.t = 0; return false;
        });
        if (ok) break;
      }
      if (!ok) { dy = -50; plano.forEach(it => { it.t = 0; }); }
      escreverNoBraco(foto, plano.map(it => ({ texto: it.texto, cx: it.cx + Math.cos(it.ang) * it.t, cy: it.cy + Math.sin(it.ang) * it.t, largura: it.largura, ang: it.ang })));
    }
  }

  aviso('Limpando as bordas do recorte…'); await tick();
  const comEscrita = fg.getImageData(0, 0, w, h);
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { rgba[i * 4] = comEscrita.data[i * 4]; rgba[i * 4 + 1] = comEscrita.data[i * 4 + 1]; rgba[i * 4 + 2] = comEscrita.data[i * 4 + 2]; rgba[i * 4 + 3] = alpha[i]; }
  const limpo = limparBordas(rgba, w, h);
  const aluno = tela(w, h); aluno.getContext('2d').putImageData(new ImageData(limpo, w, h), 0, 0);

  aviso('Montando a arte…'); await tick();
  const feed = montar('FEED', assets, aluno, sil, nome, curso, faculdade, 0, dy);
  const story = montar('STORY', assets, aluno, sil, nome, curso, faculdade, 0, dy);
  const jpg = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.95));
  return { feed: await jpg(feed), story: await jpg(story), avisoBraco, dy };
}
