/* Shader Flow
   Uso (dentro de um elemento com position relative; o conteúdo vem depois, com z-index 1):
   <div data-cx="shader-flow"></div>
   Três linhas de luz em onda senoidal com aberração cromática: cada canal se curva um pouco
   diferente conforme se afasta do centro. Cores, escala, distorção e velocidade por data-*.
   Opções: data-preset (roxo, original, gelo, brasa), data-cor1/2/3, data-fundo, data-x (1), data-y (.5),
   data-distorcao (.05), data-velocidade (1), data-brilho (1), data-fase (0), data-espessura (.05),
   data-mouse (1 = o mouse entorta as ondas), data-qualidade (1).
   Cores aceitam "#hex" ou "var(--token)". Com prefers-reduced-motion, mostra um quadro parado. */
(function () {
  var ID = "shader-flow";
  var PRESETS = {
    original: { cor1: "#ff0000", cor2: "#00ff00", cor3: "#0000ff", fundo: "#000000" },
    roxo: { cor1: "#9527C8", cor2: "#BEA1D6", cor3: "#5B3CF0", fundo: "#050407" },
    gelo: { cor1: "#6fd3ff", cor2: "#e9f6ff", cor3: "#7b8cff", fundo: "#04070b" },
    brasa: { cor1: "#ff5a1f", cor2: "#ffd29a", cor3: "#c2185b", fundo: "#080404" }
  };
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision highp float;",
    "uniform vec2 u_res;uniform float u_t,u_x,u_y,u_dist,u_brilho,u_esp;uniform vec3 u_c1,u_c2,u_c3,u_fundo;uniform vec3 u_mouse;",
    "float linha(vec2 p,float x){return u_esp/abs(p.y+sin((x+u_t)*u_x)*u_y+u_mouse.z*.35*exp(-pow((p.x-u_mouse.x)*1.6,2.))*(p.y-u_mouse.y));}",
    "void main(){",
    "  vec2 p=(gl_FragCoord.xy*2.-u_res)/min(u_res.x,u_res.y);",
    "  float d=length(p)*u_dist;",
    "  float a=linha(p,p.x*(1.+d)),b=linha(p,p.x),c=linha(p,p.x*(1.-d));",
    "  a=pow(a,1.6);b=pow(b,1.6);c=pow(c,1.6);",
    "  vec3 luz=(a*u_c1+b*u_c2+c*u_c3)*u_brilho;",
    "  luz=1.-exp(-luz*1.35);", // tonemap suave: o miolo fica claro sem estourar em bloco
    "  gl_FragColor=vec4(u_fundo+luz*(1.-u_fundo),1.);",
    "}"
  ].join("\n");

  function rgb(el, cor) {
    var v = /^var\((--[\w-]+)\)$/.exec(String(cor).trim());
    if (v) cor = getComputedStyle(el).getPropertyValue(v[1]).trim() || "#000";
    var c = document.createElement("canvas").getContext("2d"); c.fillStyle = cor; var f = c.fillStyle;
    if (f[0] === "#") return [parseInt(f.substr(1, 2), 16) / 255, parseInt(f.substr(3, 2), 16) / 255, parseInt(f.substr(5, 2), 16) / 255];
    var m = f.match(/[\d.]+/g) || [0, 0, 0]; return [m[0] / 255, m[1] / 255, m[2] / 255];
  }

  function preparar(el) {
    if (el.__cxShaderFlow) return; el.__cxShaderFlow = true;
    var area = el.parentElement;
    if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-" + ID);
    el.setAttribute("aria-hidden", "true");
    var o = el.dataset, pr = PRESETS[o.preset] || PRESETS.roxo;
    function op(n, padrao) { return o[n] !== undefined ? o[n] : (pr[n] !== undefined ? pr[n] : padrao); }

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

    function cores() {
      gl.uniform3fv(u("u_c1"), rgb(el, op("cor1"))); gl.uniform3fv(u("u_c2"), rgb(el, op("cor2")));
      gl.uniform3fv(u("u_c3"), rgb(el, op("cor3"))); gl.uniform3fv(u("u_fundo"), rgb(el, op("fundo")));
      gl.uniform1f(u("u_x"), parseFloat(op("x", 1))); gl.uniform1f(u("u_y"), parseFloat(op("y", .5)));
      gl.uniform1f(u("u_dist"), parseFloat(op("distorcao", .05))); gl.uniform1f(u("u_brilho"), parseFloat(op("brilho", 1)));
      gl.uniform1f(u("u_esp"), parseFloat(op("espessura", .05)));
    }
    var vel = parseFloat(op("velocidade", 1)) * .6, fase = parseFloat(op("fase", 0)), qual = parseFloat(op("qualidade", 1));
    var usaMouse = op("mouse", "1") !== "0";
    var mouse = [0, 0, 0], alvo = [0, 0, 0];
    var visivel = false, rodando = false, ultimo = performance.now(), t = fase;

    function medir() {
      var dpr = Math.min(1.5, devicePixelRatio || 1) * qual;
      tela.width = Math.max(1, el.clientWidth * dpr | 0); tela.height = Math.max(1, el.clientHeight * dpr | 0);
      gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(u("u_res"), tela.width, tela.height);
      desenhar();
    }
    function desenhar() {
      for (var i = 0; i < 3; i++) mouse[i] += (alvo[i] - mouse[i]) * .07;
      gl.uniform1f(u("u_t"), t); gl.uniform3fv(u("u_mouse"), mouse);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function laco(agora) {
      if (!visivel || document.hidden) { rodando = false; return; }
      t += Math.min(.05, (agora - ultimo) / 1000) * vel; ultimo = agora;
      desenhar(); requestAnimationFrame(laco);
    }
    function ligar() { if (!rodando && visivel && !poucoMovimento) { rodando = true; ultimo = performance.now(); requestAnimationFrame(laco); } }

    if (usaMouse) {
      area.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), m = Math.min(r.width, r.height);
        alvo = [((e.clientX - r.left) * 2 - r.width) / m, (r.height - (e.clientY - r.top) * 2) / m, 1];
      });
      area.addEventListener("pointerleave", function () { alvo[2] = 0; });
    }
    cores(); medir();
    var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(medir, 100); }).observe(el);
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }

  function iniciar() { document.querySelectorAll('[data-cx="' + ID + '"]').forEach(preparar); }
  window.cxShaderFlow = iniciar; // para elementos criados depois
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
