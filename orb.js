(function () {
  "use strict";

  var canvas = document.querySelector("[data-core]");
  var holo = document.querySelector("[data-holo]");
  if (!canvas || !holo) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    holo.classList.add("is-static");
    return;
  }

  var gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    powerPreference: "low-power"
  });

  try {
    if (gl && startWebGL(gl)) {
      holo.dataset.orb = "webgl";
      return;
    }
  } catch (error) {
    holo.dataset.orb = "error";
  }
  if (start2D()) holo.dataset.orb = holo.dataset.orb || "2d";
  else {
    holo.dataset.orb = holo.dataset.orb || "css";
    holo.classList.add("is-static");
  }

  function liveAmount() {
    return holo.classList.contains("is-live") ? 1 : 0;
  }

  function startWebGL(gl) {
    var pointVs = [
      "precision mediump float;",
      "attribute vec3 aPos;",
      "attribute float aSeed;",
      "uniform float uTime;",
      "uniform float uLive;",
      "uniform float uScale;",
      "varying float vSeed;",
      "varying float vDepth;",
      "void main(){",
      "  float breathe = 1.0 + (0.028 + uLive * 0.04) * sin(uTime * (0.85 + uLive * 1.5));",
      "  vec3 p = aPos;",
      "  float wave = sin(p.y * 7.0 + uTime * (1.1 + uLive * 2.8) + aSeed * 6.2);",
      "  p *= breathe + wave * (0.018 + uLive * 0.07);",
      "  float ang = uTime * (0.22 + uLive * 0.62);",
      "  float c = cos(ang); float s = sin(ang);",
      "  p.xz = mat2(c, -s, s, c) * p.xz;",
      "  float tilt = 0.42;",
      "  float ct = cos(tilt); float st = sin(tilt);",
      "  p.yz = mat2(ct, -st, st, ct) * p.yz;",
      "  gl_Position = vec4(p.xy * 0.72, p.z * 0.25, 1.0);",
      "  gl_PointSize = (2.2 + aSeed * 3.1) * (1.0 + uLive * 0.8) * uScale * (0.8 + p.z * 0.5);",
      "  vSeed = aSeed;",
      "  vDepth = p.z;",
      "}"
    ].join("");

    var pointFs = [
      "precision mediump float;",
      "varying float vSeed;",
      "varying float vDepth;",
      "uniform float uLive;",
      "void main(){",
      "  vec2 uv = gl_PointCoord * 2.0 - 1.0;",
      "  float d = dot(uv, uv);",
      "  if (d > 1.0) discard;",
      "  float glow = exp(-d * 2.6);",
      "  vec3 cyan = vec3(0.0, 0.733, 0.816);",
      "  vec3 violet = vec3(0.486, 0.361, 1.0);",
      "  vec3 gold = vec3(0.941, 0.761, 0.478);",
      "  vec3 col = mix(cyan, violet, smoothstep(0.15, 0.85, vSeed));",
      "  col = mix(col, gold, smoothstep(0.78, 1.0, vSeed));",
      "  float alpha = glow * (0.62 + uLive * 0.35) * (0.65 + vDepth * 0.4);",
      "  gl_FragColor = vec4(col * glow, alpha);",
      "}"
    ].join("");

    var lineVs = [
      "precision mediump float;",
      "attribute vec3 aPos;",
      "uniform float uTime;",
      "uniform float uLive;",
      "void main(){",
      "  float breathe = 1.0 + 0.03 * sin(uTime * (0.9 + uLive));",
      "  vec3 p = aPos * breathe;",
      "  float ang = uTime * (0.18 + uLive * 0.5);",
      "  float c = cos(ang); float s = sin(ang);",
      "  p.xz = mat2(c, -s, s, c) * p.xz;",
      "  float tilt = 0.42;",
      "  p.yz = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p.yz;",
      "  gl_Position = vec4(p.xy * 0.78, p.z * 0.2, 1.0);",
      "}"
    ].join("");

    var lineFs = [
      "precision mediump float;",
      "uniform vec3 uColor;",
      "uniform float uLive;",
      "void main(){ gl_FragColor = vec4(uColor, 0.72 + uLive * 0.25); }"
    ].join("");

    function compile(type, source) {
      var shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    function program(vsSource, fsSource) {
      var vs = compile(gl.VERTEX_SHADER, vsSource);
      var fs = compile(gl.FRAGMENT_SHADER, fsSource);
      if (!vs || !fs) return null;
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        holo.dataset.link = gl.getProgramInfoLog(prog) || "link-failed";
        return null;
      }
      return prog;
    }

    var points = program(pointVs, pointFs);
    var lines = program(lineVs, lineFs);
    if (!points || !lines) {
      var lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
      return false;
    }

    var count = 520;
    var positions = new Float32Array(count * 3);
    var seeds = new Float32Array(count);
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < count; i += 1) {
      var y = 1 - (i / (count - 1)) * 2;
      var radius = Math.sqrt(Math.max(0, 1 - y * y));
      var theta = golden * i;
      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * radius;
      seeds[i] = i / count;
    }

    var rings = [];
    var ringColors = [
      [0.0, 0.73, 0.82],
      [0.49, 0.36, 1.0],
      [0.94, 0.76, 0.48]
    ];
    var steps = 90;
    for (var ring = 0; ring < 3; ring += 1) {
      var data = new Float32Array(steps * 3);
      var tilt = ring * 0.9 + 0.4;
      var roll = ring * 1.2;
      for (var s = 0; s < steps; s += 1) {
        var a = (s / steps) * Math.PI * 2;
        var x = Math.cos(a);
        var z = Math.sin(a);
        var y2 = 0;
        var cy = Math.cos(tilt);
        var sy = Math.sin(tilt);
        var yy = y2 * cy - z * sy;
        var zz = y2 * sy + z * cy;
        var cr = Math.cos(roll);
        var sr = Math.sin(roll);
        data[s * 3] = x * cr - yy * sr;
        data[s * 3 + 1] = x * sr + yy * cr;
        data[s * 3 + 2] = zz;
      }
      var buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      rings.push({ buffer: buffer, color: ringColors[ring], count: steps });
    }

    var posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    var seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    var running = true;
    var raf = 0;

    function resize() {
      var cssW = canvas.clientWidth;
      var cssH = canvas.clientHeight;
      if (cssW < 2 || cssH < 2) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      var width = Math.max(2, Math.round(cssW * dpr));
      var height = Math.max(2, Math.round(cssH * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = "100%";
        canvas.style.height = "100%";
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function frame(now) {
      if (!running) return;
      resize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      var time = now * 0.001;
      var live = liveAmount();
      var scale = canvas.height / 280;

      gl.useProgram(lines);
      var lTime = gl.getUniformLocation(lines, "uTime");
      var lLive = gl.getUniformLocation(lines, "uLive");
      var lColor = gl.getUniformLocation(lines, "uColor");
      var lPos = gl.getAttribLocation(lines, "aPos");
      gl.uniform1f(lTime, time);
      gl.uniform1f(lLive, live);
      gl.enableVertexAttribArray(lPos);
      for (var r = 0; r < rings.length; r += 1) {
        gl.bindBuffer(gl.ARRAY_BUFFER, rings[r].buffer);
        gl.vertexAttribPointer(lPos, 3, gl.FLOAT, false, 0, 0);
        gl.uniform3fv(lColor, rings[r].color);
        gl.drawArrays(gl.LINE_LOOP, 0, rings[r].count);
      }

      gl.useProgram(points);
      gl.uniform1f(gl.getUniformLocation(points, "uTime"), time);
      gl.uniform1f(gl.getUniformLocation(points, "uLive"), live);
      gl.uniform1f(gl.getUniformLocation(points, "uScale"), scale);
      var pPos = gl.getAttribLocation(points, "aPos");
      var pSeed = gl.getAttribLocation(points, "aSeed");
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(pPos);
      gl.vertexAttribPointer(pPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
      gl.enableVertexAttribArray(pSeed);
      gl.vertexAttribPointer(pSeed, 1, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, count);

      raf = window.requestAnimationFrame(frame);
    }

    document.addEventListener("visibilitychange", function () {
      var was = running;
      running = !document.hidden;
      if (running && !was) raf = window.requestAnimationFrame(frame);
    });
    window.addEventListener("resize", resize);
    resize();
    raf = window.requestAnimationFrame(frame);
    return true;
  }

  function start2D() {
    var ctx = canvas.getContext("2d");
    if (!ctx) return false;
    var running = true;

    function resize() {
      var cssW = canvas.clientWidth;
      var cssH = canvas.clientHeight;
      if (cssW < 2 || cssH < 2) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(2, Math.round(cssW * dpr));
      canvas.height = Math.max(2, Math.round(cssH * dpr));
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    }

    function frame(now) {
      if (!running) return;
      resize();
      var w = canvas.width;
      var h = canvas.height;
      var live = liveAmount();
      ctx.clearRect(0, 0, w, h);
      var cx = w / 2;
      var cy = h / 2;
      var radius = Math.min(w, h) * (0.34 + 0.015 * Math.sin(now * 0.001 * (1 + live)));
      var spin = now * 0.00025 * (1 + live * 2.2);
      var colors = ["rgba(0,187,208,0.85)", "rgba(124,92,255,0.8)", "rgba(240,194,122,0.75)"];
      ctx.lineWidth = Math.max(1.2, w * 0.004);
      for (var ring = 0; ring < 3; ring += 1) {
        ctx.beginPath();
        ctx.strokeStyle = colors[ring];
        for (var s = 0; s <= 80; s += 1) {
          var a = spin + ring + (s / 80) * Math.PI * 2;
          var wave = Math.sin(a * 3 + now * 0.002 * (1 + live)) * (0.04 + live * 0.08);
          var x = cx + Math.cos(a) * radius * (1.15 + wave);
          var y = cy + Math.sin(a) * radius * (0.42 + ring * 0.12);
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      var glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
      glow.addColorStop(0, "rgba(0,187,208," + (0.35 + live * 0.25) + ")");
      glow.addColorStop(0.55, "rgba(124,92,255,0.18)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      window.requestAnimationFrame(frame);
    }

    document.addEventListener("visibilitychange", function () {
      var was = running;
      running = !document.hidden;
      if (running && !was) window.requestAnimationFrame(frame);
    });
    window.requestAnimationFrame(frame);
    return true;
  }
})();
