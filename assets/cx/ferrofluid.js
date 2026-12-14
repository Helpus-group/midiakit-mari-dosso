/* Ferrofluid
   Uso (dentro de uma seção com position relative; conteúdo depois com z-index 1):
   <div data-cx="ferrofluid"></div>
   Piso de ferrofluido preto e espelhado visto em perspectiva: uma malha de espinhos sobe onde o
   ponteiro passa (e mais alto enquanto se segura o clique) e afunda devagar. Sem ponteiro, um
   "ímã" invisível passeia sozinho e deixa trilhas. Shader WebGL (raymarch de um campo de alturas).
   Opções: data-preset (roxo, cromo), data-brilho (cor dos reflexos), data-borda (cor do reflexo lateral),
   data-fundo, data-celula (.16, tamanho da malha), data-altura (1), data-persistencia (.975),
   data-auto (1 = passeia sozinho), data-qualidade (1).
   Com prefers-reduced-motion, mostra um quadro parado. */
(function () {
  var ID = "ferrofluid";
  var PRESETS = {
    roxo: { brilho: "#f4eefb", borda: "#9527C8", fundo: "#050407" },
    cromo: { brilho: "#ffffff", borda: "#8a8a8a", fundo: "#000000" }
  };
  // câmera (a mesma conta é usada no JS para achar onde o ponteiro toca o piso)
  var CAM = { o: [0, 1.9, -1.7], alvo: [0, 0, 1.1], foco: 1.3 };
  var AREA = [-4.6, -2.8, 9.2, 11]; // xmin, zmin, largura, profundidade do campo
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision highp float;",
    "uniform vec2 u_res;uniform float u_t,u_cel,u_alt;uniform sampler2D u_campo;uniform vec4 u_area;",
    "uniform vec3 u_brilho,u_borda,u_fundo,u_o,u_f,u_r,u_u;",
    "float A(vec2 p){vec2 q=(p-u_area.xy)/u_area.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return texture2D(u_campo,q).r;}",
    "float H(vec2 p){",
    "  float a=A(p);float amp=a;",
    "  vec2 s=vec2(1.,1.732)*u_cel;vec2 g1=mod(p,s)-s*.5;vec2 g2=mod(p-s*.5,s)-s*.5;",
    "  float d=min(length(g1),length(g2));",
    "  float r=u_cel*(.36+.2*clamp(a,0.,1.));",
    "  float e=max(0.,1.-d/r);",
    "  return u_alt*(amp*.42*pow(e,1.7)+a*.05*e);",
    "}",
    "vec3 ceu(vec3 r){",
    "  float k=max(dot(r,normalize(vec3(-.45,.8,.4))),0.);",
    "  float c=pow(k,14.)*.9+pow(k,160.)*3.;",
    "  float k2=max(dot(r,normalize(vec3(.15,.55,-1.))),0.);",
    "  c+=pow(k2,10.)*.8+pow(k2,90.)*2.2;",
    "  c+=smoothstep(.78,.97,dot(r,normalize(vec3(.55,.5,.67))))*.6;",
    "  c+=smoothstep(.2,.95,r.y)*.05;",
    "  vec3 col=u_brilho*c;",
    "  col+=u_borda*pow(max(dot(r,normalize(vec3(.9,.25,-.3))),0.),6.)*.55;",
    "  return col;",
    "}",
    "void main(){",
    "  vec2 uv=(gl_FragCoord.xy*2.-u_res)/u_res.y;",
    "  vec3 rd=normalize(u_f*u_" + "foco_ph" + "+uv.x*u_r+uv.y*u_u);",
    "  float hmax=u_alt*.5;",
    "  if(rd.y>=-.001){gl_FragColor=vec4(u_fundo,1.);return;}",
    "  float t0=(u_o.y-hmax)/-rd.y,t1=u_o.y/-rd.y;",
    "  float t=t0,dt=(t1-t0)/56.;vec3 p;bool bateu=false;",
    "  vec3 pa=u_o+rd*t0,pb=u_o+rd*t1,pm=(pa+pb)*.5;",
    "  bool vazio=A(pa.xz)+A(pb.xz)+A(pm.xz)+A(mix(pa,pb,.25).xz)+A(mix(pa,pb,.75).xz)<.004;", // sem campo no caminho: é só piso
    "  if(!vazio){for(int i=0;i<56;i++){p=u_o+rd*t;if(p.y<H(p.xz)){bateu=true;break;}t+=dt;}}",
    "  if(bateu){float a=t-dt,b=t;for(int i=0;i<6;i++){float m=(a+b)*.5;vec3 q=u_o+rd*m;if(q.y<H(q.xz))b=m;else a=m;}t=b;}else t=t1;",
    "  p=u_o+rd*t;",
    "  float e=.0025;",
    "  vec3 n=normalize(vec3(H(p.xz-vec2(e,0.))-H(p.xz+vec2(e,0.)),2.*e,H(p.xz-vec2(0.,e))-H(p.xz+vec2(0.,e))));",
    "  vec3 v=-rd;vec3 rf=reflect(rd,n);",
    "  float fr=.04+.96*pow(1.-max(dot(n,v),0.),5.);",
    "  float lado=smoothstep(.03,.4,1.-n.y);",
    "  vec3 L1=normalize(vec3(-.55,.65,-.55)),L2=normalize(vec3(.75,.45,-.25)),L3=normalize(vec3(.1,.9,.35));",
    "  float s1=pow(max(dot(n,normalize(L1+v)),0.),22.),s2=pow(max(dot(n,normalize(L2+v)),0.),14.),s3=pow(max(dot(n,normalize(L3+v)),0.),110.);",
    "  vec3 col=u_fundo+u_brilho*(s1*2.4+s3*1.6)*mix(.025,1.,lado)+u_borda*s2*1.5*lado;",
    "  col+=ceu(rf)*(.15+fr)*.9*lado+u_brilho*max(dot(n,L1),0.)*.035*lado;",
"  col*=exp(-max(t-2.2,0.)*.32);",
    "  col*=1.-.35*dot(uv*.6,uv*.6);",
    "  gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n").replace("u_f*u_foco_ph", "u_f*" + CAM.foco.toFixed(3));

  function rgb(el, cor) {
    var v = /^var\((--[\w-]+)\)$/.exec(String(cor).trim());
    if (v) cor = getComputedStyle(el).getPropertyValue(v[1]).trim() || "#000";
    var c = document.createElement("canvas").getContext("2d"); c.fillStyle = cor; var f = c.fillStyle;
    if (f[0] === "#") return [parseInt(f.substr(1, 2), 16) / 255, parseInt(f.substr(3, 2), 16) / 255, parseInt(f.substr(5, 2), 16) / 255];
    var m = f.match(/[\d.]+/g) || [0, 0, 0]; return [m[0] / 255, m[1] / 255, m[2] / 255];
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cruz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
  var F = norm(sub(CAM.alvo, CAM.o)), R = norm(cruz([0, 1, 0], F)), UP = cruz(F, R);
  function noPiso(ux, uy) { // ux,uy no mesmo espaço do shader → ponto x,z do piso
    var d = norm([F[0] * CAM.foco + ux * R[0] + uy * UP[0], F[1] * CAM.foco + ux * R[1] + uy * UP[1], F[2] * CAM.foco + ux * R[2] + uy * UP[2]]);
    if (d[1] >= -.01) return null;
    var t = CAM.o[1] / -d[1]; return [CAM.o[0] + d[0] * t, CAM.o[2] + d[2] * t, t];
  }

  function preparar(el) {
    if (el.__cxFerro) return; el.__cxFerro = true;
    var area = el.parentElement;
    if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-" + ID); el.setAttribute("aria-hidden", "true");
    var o = el.dataset, pr = PRESETS[o.preset] || PRESETS.roxo;
    function op(n, p) { return o[n] !== undefined ? o[n] : (pr[n] !== undefined ? pr[n] : p); }

    var tela = document.createElement("canvas");
    var gl = tela.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;
    el.appendChild(tela);
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(ID + ": " + gl.getShaderInfoLog(x)); return x; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { tela.remove(); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    var U = {}; function u(n) { return U[n] || (U[n] = gl.getUniformLocation(prog, n)); }
    gl.uniform3fv(u("u_brilho"), rgb(el, op("brilho"))); gl.uniform3fv(u("u_borda"), rgb(el, op("borda"))); gl.uniform3fv(u("u_fundo"), rgb(el, op("fundo")));
    gl.uniform1f(u("u_cel"), parseFloat(op("celula", .16))); gl.uniform1f(u("u_alt"), parseFloat(op("altura", 1)));
    gl.uniform3fv(u("u_o"), CAM.o); gl.uniform3fv(u("u_f"), F); gl.uniform3fv(u("u_r"), R); gl.uniform3fv(u("u_u"), UP);
    gl.uniform4fv(u("u_area"), AREA);

    // campo magnético: canvas 2D pequeno; cada quadro some um pouco e o ímã desenha por cima
    var campo = document.createElement("canvas"); campo.width = 192; campo.height = 216;
    var cx = campo.getContext("2d"); cx.fillStyle = "#000"; cx.fillRect(0, 0, campo.width, campo.height);
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    ["TEXTURE_WRAP_S", "TEXTURE_WRAP_T"].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    var pers = parseFloat(op("persistencia", .975)), auto = op("auto", "1") !== "0", qual = parseFloat(op("qualidade", 1));
    var ima = null, segurando = false, ultMov = -1e9, t = 0, antes = performance.now(), visivel = false, rodando = false;
    function pinta(x, z, forca, raio) {
      var px = (x - AREA[0]) / AREA[2] * campo.width, pz = (z - AREA[1]) / AREA[3] * campo.height, rr = raio / AREA[2] * campo.width;
      var g = cx.createRadialGradient(px, pz, 0, px, pz, rr);
      g.addColorStop(0, "rgba(255,255,255," + forca + ")"); g.addColorStop(.55, "rgba(255,255,255," + forca * .45 + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
      cx.fillStyle = g; cx.beginPath(); cx.arc(px, pz, rr, 0, 7); cx.fill();
    }
    function passo(dt) {
      cx.globalCompositeOperation = "source-over";
      cx.fillStyle = "rgba(0,0,0," + (1 - Math.pow(pers, dt * 60)).toFixed(4) + ")"; cx.fillRect(0, 0, campo.width, campo.height);
      cx.globalCompositeOperation = "lighter";
      var agora = performance.now();
      if (ima && agora - ultMov < 1800) pinta(ima[0], ima[1], segurando ? .16 : .085, segurando ? 1.25 : .8);
      else if (auto) { // ímã que passeia
        var a = t * .23, x = Math.sin(a * 1.3) * 2.1 + Math.sin(a * .53) * .9, z = .9 + Math.sin(a * .9 + 1.2) * 1.0 + Math.cos(a * .37) * .5;
        pinta(x, z, .09, .9);
        var b = t * .17 + 2.7; pinta(Math.cos(b * 1.1) * 2.2, 2.2 + Math.sin(b * .8) * 1.2, .06, .7);
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, campo);
    }
    function medir() {
      var dpr = Math.min(1, devicePixelRatio || 1) * qual * (innerWidth < 700 ? .75 : 1);
      tela.width = Math.max(1, el.clientWidth * dpr | 0); tela.height = Math.max(1, el.clientHeight * dpr | 0);
      gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(u("u_res"), tela.width, tela.height);
      desenhar();
    }
    function desenhar() { gl.uniform1f(u("u_t"), t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function laco(agora) {
      if (!visivel || document.hidden) { rodando = false; return; }
      var dt = Math.min(.05, (agora - antes) / 1000); antes = agora; t += dt;
      passo(dt); desenhar(); requestAnimationFrame(laco);
    }
    function ligar() { if (!rodando && visivel && !poucoMovimento) { rodando = true; antes = performance.now(); requestAnimationFrame(laco); } }

    function ponto(e) {
      var r = el.getBoundingClientRect();
      var ux = ((e.clientX - r.left) * 2 - r.width) / r.height, uy = (r.height - (e.clientY - r.top) * 2) / r.height;
      return noPiso(ux, uy);
    }
    area.addEventListener("pointermove", function (e) { var p = ponto(e); if (p) { ima = p; ultMov = performance.now(); } });
    area.addEventListener("pointerdown", function (e) { segurando = true; var p = ponto(e); if (p) { ima = p; ultMov = performance.now(); } });
    addEventListener("pointerup", function () { segurando = false; });
    area.addEventListener("pointerleave", function () { segurando = false; });

    if (poucoMovimento) { t = 6; for (var i = 0; i < 160; i++) { t += .05; passo(.05); } }
    else { for (var j = 0; j < 90; j++) { t += .05; passo(.05); } } // já começa com trilha
    medir();
    var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(medir, 120); }).observe(el);
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }

  function iniciar() { document.querySelectorAll('[data-cx="' + ID + '"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
