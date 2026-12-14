/* Fluid Image
   Uso com imagem:  <div data-cx="fluid-image"><img src="foto.webp" alt="..."></div>
   Uso com texto:   <h1 data-cx="fluid-image" data-modo="texto">Nome</h1>
   O ponteiro deixa um rastro de fluido: a imagem (ou o texto, desenhado exatamente como está na página)
   escorre ao longo do rastro, com redemoinho, e ganha um degradê de cores que anda.
   O texto real continua no HTML (leitores de tela, seleção, SEO); só fica transparente quando o efeito liga.
   Opções: data-modo (imagem | texto), data-preset (roxo, escuro, original), data-cor1..4,
   data-raio (.22), data-forca (.85), data-distorcao (.38), data-persistencia (.955), data-velocidade (1),
   data-margem (px de folga em volta do texto, 60), data-manual (só liga ao receber o evento "cx:ativar").
   Com prefers-reduced-motion, não liga. */
(function () {
  var ID = "fluid-image", N = 24;
  var PRESETS = {
    roxo: ["#BEA1D6", "#9527C8", "#efeaf4", "#5B3CF0"],
    escuro: ["#2a0f45", "#9527C8", "#efeaf4", "#120a1c"],
    original: ["#0D9488", "#A78BFA", "#F472B6", "#FBBF24"]
  };
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision highp float;",
    "uniform vec2 u_res;uniform float u_t,u_raio,u_forca,u_dist;uniform sampler2D u_tex;",
    "uniform vec3 u_c1,u_c2,u_c3,u_c4;uniform vec3 u_rastro[" + N + "];uniform vec2 u_vel[" + N + "];",
    "float h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+19.19);return fract(p.x*p.y);}",
    "float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}",
    "vec3 paleta(float x){x=fract(x)*4.;vec3 a=x<1.?u_c1:x<2.?u_c2:x<3.?u_c3:u_c4;vec3 b=x<1.?u_c2:x<2.?u_c3:x<3.?u_c4:u_c1;return mix(a,b,smoothstep(0.,1.,fract(x)));}",
    "void main(){",
    "  vec2 uv=gl_FragCoord.xy/u_res;vec2 asp=vec2(u_res.x/u_res.y,1.);",
    "  vec2 des=vec2(0.);float inf=0.;",
    "  for(int i=0;i<" + N + ";i++){",
    "    vec3 r=u_rastro[i];if(r.z<.002)continue;",
    "    vec2 d=(uv-r.xy)*asp;float f=exp(-dot(d,d)/(u_raio*u_raio))*r.z;",
    "    vec2 giro=vec2(-d.y,d.x)/asp*(.9+.6*sin(u_t*1.3+float(i)));",
    "    des+=f*(u_vel[i]*.9+giro*1.4);inf+=f;",
    "  }",
    "  vec2 n=vec2(ru(uv*7.+u_t*.6),ru(uv*7.-u_t*.5+9.))-.5;",
    "  inf=clamp(inf,0.,1.);",
    "  vec2 q=uv-(des+n*.05*inf)*u_dist;",
    "  vec4 c=texture2D(u_tex,vec2(q.x,1.-q.y));",
    "  vec2 sep=des*.035*u_dist;",
    "  float ar=texture2D(u_tex,vec2(q.x+sep.x,1.-q.y-sep.y)).a,ab=texture2D(u_tex,vec2(q.x-sep.x,1.-q.y+sep.y)).a;",
    "  vec3 cor=c.a>.001?c.rgb/c.a:vec3(0.);",
    "  vec3 g=paleta(dot(uv,vec2(.8,.45))*1.3+u_t*.07+ru(uv*3.+u_t*.2)*.6);",
    "  cor=mix(cor,g,clamp(inf*1.6,0.,1.)*u_forca);",
    "  float a=max(c.a,max(ar,ab)*inf);",
    "  gl_FragColor=vec4(cor*a,a);",
    "}"
  ].join("\n");

  function rgb(el, cor) {
    var v = /^var\((--[\w-]+)\)$/.exec(String(cor).trim());
    if (v) cor = getComputedStyle(el).getPropertyValue(v[1]).trim() || "#000";
    var c = document.createElement("canvas").getContext("2d"); c.fillStyle = cor; var f = c.fillStyle;
    if (f[0] === "#") return [parseInt(f.substr(1, 2), 16) / 255, parseInt(f.substr(3, 2), 16) / 255, parseInt(f.substr(5, 2), 16) / 255];
    var m = f.match(/[\d.]+/g) || [0, 0, 0]; return [m[0] / 255, m[1] / 255, m[2] / 255];
  }

  // desenha o texto do elemento letra a letra, na posição exata em que o navegador o colocou
  function rasterizarTexto(el, ctx, ox, oy, dpr) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), no, rg = document.createRange();
    while ((no = w.nextNode())) {
      var pai = no.parentElement; if (!pai || pai.closest("canvas")) continue;
      var cs = getComputedStyle(pai), up = cs.textTransform === "uppercase", lo = cs.textTransform === "lowercase";
      var cor = cs.color;
      ctx.font = cs.fontStyle + " " + cs.fontWeight + " " + parseFloat(cs.fontSize) * dpr + "px " + cs.fontFamily;
      ctx.fillStyle = cor; ctx.textBaseline = "alphabetic";
      var asc = ctx.measureText("Hg").fontBoundingBoxAscent || parseFloat(cs.fontSize) * dpr * .9;
      var txt = no.textContent;
      for (var i = 0; i < txt.length; i++) {
        var ch = txt[i]; if (/\s/.test(ch)) continue;
        rg.setStart(no, i); rg.setEnd(no, i + 1);
        var r = rg.getClientRects()[0]; if (!r) continue;
        if (up) ch = ch.toUpperCase(); else if (lo) ch = ch.toLowerCase();
        ctx.fillText(ch, (r.left - ox) * dpr, (r.top - oy) * dpr + asc);
      }
    }
  }

  function preparar(el) {
    if (el.__cxFluid) return; el.__cxFluid = true;
    if (poucoMovimento) return;
    var o = el.dataset, modo = o.modo || (el.querySelector("img") ? "imagem" : "texto");
    el.dataset.modo = modo;
    var pal = PRESETS[o.preset] || PRESETS.roxo;
    var margem = modo === "texto" ? parseFloat(o.margem || 60) : 0;
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.classList.add("cx-" + ID);

    var tela = document.createElement("canvas"); tela.className = "cx-" + ID + "-tela"; tela.setAttribute("aria-hidden", "true");
    tela.style.left = tela.style.top = -margem + "px";
    var gl = tela.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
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
    [1, 2, 3, 4].forEach(function (k) { gl.uniform3fv(u("u_c" + k), rgb(el, o["cor" + k] || pal[k - 1])); });
    gl.uniform1f(u("u_raio"), parseFloat(o.raio || .22)); gl.uniform1f(u("u_forca"), parseFloat(o.forca || .85));
    gl.uniform1f(u("u_dist"), parseFloat(o.distorcao || .38));
    var pers = parseFloat(o.persistencia || .955), vel = parseFloat(o.velocidade || 1);

    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    ["TEXTURE_WRAP_S", "TEXTURE_WRAP_T"].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE); });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    var fonte = document.createElement("canvas"), fctx = fonte.getContext("2d");
    var img = el.querySelector("img");

    function montarFonte() {
      var r = el.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      var W = r.width + margem * 2, H = r.height + margem * 2;
      tela.width = fonte.width = Math.max(1, W * dpr | 0); tela.height = fonte.height = Math.max(1, H * dpr | 0);
      if (modo === "texto") { tela.style.width = W + "px"; tela.style.height = H + "px"; }
      gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(u("u_res"), tela.width, tela.height);
      fctx.clearRect(0, 0, fonte.width, fonte.height);
      if (modo === "texto") {
        var tinha = el.classList.contains("cx-" + ID + "-ativo");
        el.classList.remove("cx-" + ID + "-ativo");      // lê as cores reais, sem o "transparent"
        rasterizarTexto(el, fctx, r.left - margem, r.top - margem, dpr);
        if (tinha) el.classList.add("cx-" + ID + "-ativo");
      }
      else if (img && img.complete && img.naturalWidth) {
        var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(fonte.width / iw, fonte.height / ih);
        fctx.drawImage(img, (fonte.width - iw * s) / 2, (fonte.height - ih * s) / 2, iw * s, ih * s);
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
      desenhar();
    }

    var rastro = new Float32Array(N * 3), velo = new Float32Array(N * 2), cab = 0;
    var ult = null, t = 0, visivel = false, rodando = false, ativo = false, antes = performance.now(), parado = 0;
    function desenhar() {
      gl.uniform1f(u("u_t"), t);
      gl.uniform3fv(u("u_rastro[0]"), rastro); gl.uniform2fv(u("u_vel[0]"), velo);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function laco(agora) {
      var dt = Math.min(.05, (agora - antes) / 1000); antes = agora; t += dt * vel;
      var soma = 0, k = Math.pow(pers, dt * 60);
      for (var i = 0; i < N; i++) { rastro[i * 3 + 2] *= k; soma += rastro[i * 3 + 2]; }
      desenhar();
      parado = soma < .01 ? parado + 1 : 0;
      if (!visivel || document.hidden || parado > 30) { rodando = false; return; }
      requestAnimationFrame(laco);
    }
    function ligar() { if (!rodando && visivel && ativo) { rodando = true; antes = performance.now(); requestAnimationFrame(laco); } }

    function mover(e) {
      if (!ativo || !visivel) return;
      var r = tela.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      if (x < -.15 || x > 1.15 || y < -.15 || y > 1.15) { ult = null; return; }
      if (ult) {
        var dx = x - ult[0], dy = y - ult[1];
        if (dx * dx + dy * dy < 1e-5) return;
        rastro[cab * 3] = x; rastro[cab * 3 + 1] = y; rastro[cab * 3 + 2] = 1;
        velo[cab * 2] = Math.max(-.25, Math.min(.25, dx * 4)); velo[cab * 2 + 1] = Math.max(-.25, Math.min(.25, dy * 4));
        cab = (cab + 1) % N;
      }
      ult = [x, y]; parado = 0; ligar();
    }
    addEventListener("pointermove", mover, { passive: true });

    function ativar() {
      if (ativo) return; ativo = true;
      montarFonte();
      el.classList.add("cx-" + ID + "-ativo");
    }
    el.addEventListener("cx:ativar", ativar);
    if (o.manual === undefined) {
      if (modo === "imagem" && img && !img.complete) img.addEventListener("load", ativar); else ativar();
    }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { if (ativo) montarFonte(); });
    var tt; addEventListener("resize", function () { clearTimeout(tt); tt = setTimeout(function () { if (ativo) montarFonte(); }, 150); });
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; }).observe(el);
    el.cxFluidRedesenhar = function () { if (ativo) montarFonte(); };
  }

  function iniciar() { document.querySelectorAll('[data-cx="' + ID + '"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
