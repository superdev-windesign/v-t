/* =====================================================================
   LUMEN ENGINE — Self-contained WebGL2 effect pipeline
   Architecture: source texture → ordered effect passes (ping-pong FBOs)
   → present to screen. Controlled imperatively from React via refs.
===================================================================== */

import { EFFECTS } from "../data/effects";

/* ---------- Shared GLSL ---------- */
const VERT = `#version 300 es
precision highp float;
out vec2 v_uv;
void main(){
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  v_uv = p; gl_Position = vec4(p*2.0-1.0, 0.0, 1.0);
}`;

const HEADER = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 fragColor;
uniform sampler2D u_tex; uniform vec2 u_res; uniform float u_time;
float luma(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
}
float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.07; a*=0.5; } return v; }
`;

export default class LumenEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
    });
    if (!this.gl) throw new Error("WebGL2 is required");

    const gl = this.gl;

    // Compile shared vertex shader
    this.vertShader = this._compile(gl.VERTEX_SHADER, VERT);

    // Present (passthrough) program
    this.presentProg = this._makeProgram(
      `void main(){ fragColor = vec4(texture(u_tex, v_uv).rgb, 1.0); }`
    );

    // Lazy-compiled effect programs
    this.programs = {};

    // Source texture
    this.srcTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // ASCII glyph atlas
    this.atlasTex = this._buildAtlas();

    // State
    this.media = { kind: "demo", el: null, w: 960, h: 600 };
    this.fbos = null;
    this.time = 0;
    this.lastT = performance.now();
    this.playing = true;
    this.compare = false;
    this.stack = [];
    this.animId = null;

    // Boot with demo
    this.setSource(this._makeDemo(), 960, 600, "demo");
  }

  /* ---------- GL helpers ---------- */
  _compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s), src);
      throw new Error("shader compile failed");
    }
    return s;
  }

  _makeProgram(fragBody) {
    const gl = this.gl;
    const p = gl.createProgram();
    gl.attachShader(p, this.vertShader);
    gl.attachShader(p, this._compile(gl.FRAGMENT_SHADER, HEADER + fragBody));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  _makeTex(w, h) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null
    );
    return t;
  }

  _getProgram(id) {
    if (!this.programs[id]) {
      this.programs[id] = this._makeProgram(EFFECTS[id].frag);
    }
    return this.programs[id];
  }

  /* ---------- ASCII glyph atlas ---------- */
  _buildAtlas() {
    const gl = this.gl;
    const chars = " .:-=+*#%@";
    const cell = 48;
    const c = document.createElement("canvas");
    c.width = cell * 10;
    c.height = cell;
    const x = c.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#fff";
    x.font = `bold ${cell * 0.85}px "JetBrains Mono", monospace`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    for (let i = 0; i < 10; i++)
      x.fillText(chars[i], i * cell + cell / 2, cell / 2 + 2);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /* ---------- Demo procedural image ---------- */
  _makeDemo() {
    const w = 960, h = 600;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    const bg = x.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#101018");
    bg.addColorStop(0.55, "#1c1430");
    bg.addColorStop(1, "#06141a");
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    const orb = x.createRadialGradient(w * 0.62, h * 0.42, 20, w * 0.62, h * 0.42, 300);
    orb.addColorStop(0, "#ffffff");
    orb.addColorStop(0.18, "#C8FF00");
    orb.addColorStop(0.45, "#13a3c4");
    orb.addColorStop(0.8, "rgba(20,30,80,0.25)");
    orb.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = orb;
    x.beginPath();
    x.arc(w * 0.62, h * 0.42, 300, 0, 7);
    x.fill();
    x.strokeStyle = "rgba(255,255,255,0.55)";
    x.lineWidth = 3;
    x.beginPath();
    x.ellipse(w * 0.62, h * 0.42, 250, 86, -0.45, 0, 7);
    x.stroke();
    x.strokeStyle = "rgba(200,255,0,0.35)";
    x.lineWidth = 1.5;
    x.beginPath();
    x.ellipse(w * 0.62, h * 0.42, 290, 104, -0.45, 0, 7);
    x.stroke();
    x.fillStyle = "#F4F4F5";
    x.font = "800 110px Inter, sans-serif";
    x.fillText("LUMEN", 70, h - 110);
    x.font = "500 26px Inter, sans-serif";
    x.fillStyle = "rgba(244,244,245,0.7)";
    x.fillText("drop your own media to begin", 74, h - 62);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(255,255,255,${Math.random() * 0.7})`;
      x.fillRect(Math.random() * w, Math.random() * h * 0.7, 1.6, 1.6);
    }
    return c;
  }

  /* ---------- Source media management ---------- */
  setSource(el, w, h, kind) {
    this.media = { kind, el, w, h };
    this._resizeTargets(w, h);
    if (kind !== "video") this._uploadSourceFrame();
  }

  _resizeTargets(w, h) {
    const gl = this.gl;
    const MAX = 1600;
    const s = Math.min(1, MAX / Math.max(w, h));
    const W = Math.max(2, Math.round(w * s));
    const H = Math.max(2, Math.round(h * s));
    this.canvas.width = W;
    this.canvas.height = H;
    if (this.fbos) {
      this.fbos.forEach((f) => {
        gl.deleteFramebuffer(f.fb);
        gl.deleteTexture(f.tex);
      });
    }
    this.fbos = [0, 1].map(() => {
      const tex = this._makeTex(W, H);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0
      );
      return { fb, tex };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  _uploadSourceFrame() {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try {
      gl.texImage2D(
        gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.media.el
      );
    } catch (e) {
      /* frame not ready yet */
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  /* ---------- Render pipeline ---------- */
  _drawPass(prog, inputTex, targetFb, fx) {
    const gl = this.gl;
    gl.useProgram(prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, targetFb);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, inputTex);
    gl.uniform1i(gl.getUniformLocation(prog, "u_tex"), 0);
    gl.uniform2f(
      gl.getUniformLocation(prog, "u_res"),
      this.canvas.width,
      this.canvas.height
    );
    gl.uniform1f(gl.getUniformLocation(prog, "u_time"), this.time);
    if (fx) {
      for (const [k, v] of Object.entries(fx.params)) {
        const loc = gl.getUniformLocation(prog, "p_" + k);
        if (loc) gl.uniform1f(loc, v);
      }
      if (fx.id === "ascii") {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
        gl.uniform1i(gl.getUniformLocation(prog, "u_atlas"), 1);
        gl.activeTexture(gl.TEXTURE0);
      }
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Called externally to sync the stack from React state */
  setStack(stack) {
    this.stack = stack;
  }

  /** Called externally to set compare mode */
  setCompare(v) {
    this.compare = v;
  }

  /** Called externally to set playing state */
  setPlaying(v) {
    this.playing = v;
  }

  /** Start the render loop. Returns the current time each frame via callback. */
  start(onTimecode) {
    this.onTimecode = onTimecode;
    this.lastT = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - this.lastT) / 1000);
      this.lastT = now;
      if (this.playing) this.time += dt;

      if (this.media.kind === "video" && this.media.el.readyState >= 2) {
        this._uploadSourceFrame();
      }

      const active = this.compare ? [] : this.stack.filter((f) => f.on);
      let input = this.srcTex;
      let ping = 0;
      for (let i = 0; i < active.length; i++) {
        this._drawPass(
          this._getProgram(active[i].id),
          input,
          this.fbos[ping].fb,
          active[i]
        );
        input = this.fbos[ping].tex;
        ping ^= 1;
      }
      this._drawPass(this.presentProg, input, null, null);

      if (this.onTimecode) this.onTimecode(this.time);
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  /** Stop the render loop */
  stop() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.animId = null;
  }

  /* ---------- File loading ---------- */
  loadFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      if (file.type.startsWith("video")) {
        const v = document.createElement("video");
        v.src = url;
        v.loop = true;
        v.muted = true;
        v.playsInline = true;
        v.onloadeddata = () => {
          this.setSource(v, v.videoWidth, v.videoHeight, "video");
          v.play();
          resolve("Video loaded — every effect runs on it in real time");
        };
        v.onerror = () => reject("Could not decode that video. Try MP4 or WebM.");
      } else if (file.type.startsWith("image")) {
        const img = new Image();
        img.onload = () => {
          this.setSource(img, img.naturalWidth, img.naturalHeight, "image");
          resolve("Image loaded");
        };
        img.onerror = () => reject("Could not read that image file.");
        img.src = url;
      } else {
        reject("Unsupported file. Drop an image or a video.");
      }
    });
  }

  /* ---------- Export ---------- */
  exportPNG() {
    return new Promise((resolve, reject) => {
      requestAnimationFrame(() => {
        this.canvas.toBlob(
          (b) => {
            if (!b) {
              reject("Export failed");
              return;
            }
            const a = document.createElement("a");
            a.href = URL.createObjectURL(b);
            a.download = "lumen-export.png";
            a.click();
            resolve("PNG exported ✓");
          },
          "image/png"
        );
      });
    });
  }

  recordWebM(durationSec = 5) {
    return new Promise((resolve, reject) => {
      let rec;
      try {
        const stream = this.canvas.captureStream(30);
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : "video/webm";
        rec = new MediaRecorder(stream, {
          mimeType: mime,
          videoBitsPerSecond: 8_000_000,
        });
      } catch (e) {
        reject("Recording not supported in this browser");
        return;
      }
      const chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
        a.download = "lumen-export.webm";
        a.click();
        resolve("WebM exported ✓");
      };
      rec.start();
      let left = durationSec;
      const tick = setInterval(() => {
        left--;
        if (left <= 0) {
          clearInterval(tick);
          rec.stop();
        }
      }, 1000);
    });
  }

  /* ---------- Video playback control ---------- */
  toggleVideoPlayback(playing) {
    if (this.media.kind === "video" && this.media.el) {
      playing ? this.media.el.play() : this.media.el.pause();
    }
  }
}
