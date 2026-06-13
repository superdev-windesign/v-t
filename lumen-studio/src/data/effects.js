/* =====================================================================
   LUMEN STUDIO — Effect Registry
   Each effect: name, category, parameter schema, and GLSL fragment body.
   The HEADER (shared uniforms, luma, hash, noise, fbm) is prepended
   by the engine at compile time — these fragments only contain the
   effect-specific code.
===================================================================== */

export const EFFECTS = {
  ascii: {
    name: "ASCII Art",
    cat: "ASCII & Typography",
    params: {
      cells: { label: "Density", min: 20, max: 200, def: 90, step: 1 },
      keepColor: { label: "Keep color", min: 0, max: 1, def: 1, step: 1 },
      glow: { label: "Terminal glow", min: 0, max: 1, def: 0, step: 0.01 },
    },
    frag: `uniform float p_cells, p_keepColor, p_glow; uniform sampler2D u_atlas;
  void main(){
    float aspect = u_res.x/u_res.y;
    vec2 grid = vec2(p_cells, floor(p_cells/aspect));
    vec2 cell = floor(v_uv*grid)/grid + 0.5/grid;
    vec3 src = texture(u_tex, cell).rgb;
    float l = clamp(luma(src), 0.0, 0.999);
    float idx = floor(l*10.0);
    vec2 local = fract(v_uv*grid);
    vec2 auv = vec2((idx+local.x)/10.0, local.y);
    float g = texture(u_atlas, auv).r;
    vec3 termCol = mix(src, vec3(0.45,1.0,0.25)*max(l,0.25), p_glow);
    vec3 col = mix(vec3(g), termCol*g/max(l,0.05)*l, p_keepColor);
    fragColor = vec4(mix(vec3(g)* (p_glow>0.5? vec3(0.45,1.0,0.25):vec3(1.0)), col, p_keepColor), 1.0);
  }`,
  },

  dither: {
    name: "Bayer Dither",
    cat: "Dithering",
    params: {
      levels: { label: "Levels", min: 2, max: 8, def: 2, step: 1 },
      scale: { label: "Pixel size", min: 1, max: 8, def: 2, step: 1 },
      mono: { label: "Monochrome", min: 0, max: 1, def: 1, step: 1 },
    },
    frag: `uniform float p_levels, p_scale, p_mono;
  const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  void main(){
    vec2 px = floor(v_uv*u_res/p_scale);
    vec2 uv = (px*p_scale + p_scale*0.5)/u_res;
    vec3 c = texture(u_tex, uv).rgb;
    if(p_mono>0.5) c = vec3(luma(c));
    int bi = int(mod(px.x,4.0)) + int(mod(px.y,4.0))*4;
    float t = (B[bi]+0.5)/16.0 - 0.5;
    c += t/(p_levels-1.0);
    c = floor(c*(p_levels-1.0)+0.5)/(p_levels-1.0);
    fragColor = vec4(clamp(c,0.0,1.0), 1.0);
  }`,
  },

  halftone: {
    name: "Dot Halftone",
    cat: "Halftone",
    params: {
      scale: { label: "Dot size", min: 40, max: 240, def: 110, step: 1 },
      angle: { label: "Angle", min: 0, max: 90, def: 25, step: 1 },
      ink: { label: "Ink", min: 0, max: 1, def: 1, step: 0.01 },
    },
    frag: `uniform float p_scale, p_angle, p_ink;
  void main(){
    float a = radians(p_angle); mat2 R = mat2(cos(a),-sin(a),sin(a),cos(a));
    vec2 p = R * (v_uv - 0.5) * vec2(u_res.x/u_res.y, 1.0) * p_scale;
    vec2 cellId = floor(p); vec2 g = fract(p)-0.5;
    vec2 cuv = (inverse(R)*((cellId+0.5)/p_scale/vec2(u_res.x/u_res.y,1.0)))+0.5;
    vec3 src = texture(u_tex, clamp(cuv,0.0,1.0)).rgb;
    float l = luma(src);
    float r = sqrt(1.0-l)*0.68;
    float d = smoothstep(r, r-0.09, length(g));
    vec3 paper = vec3(0.96,0.95,0.92), dot3 = mix(vec3(0.06), src*0.4, 1.0-p_ink);
    fragColor = vec4(mix(paper, dot3, d), 1.0);
  }`,
  },

  pixelate: {
    name: "Pixelate",
    cat: "Pixel",
    params: {
      size: { label: "Block size", min: 2, max: 64, def: 12, step: 1 },
    },
    frag: `uniform float p_size;
  void main(){
    vec2 uv = (floor(v_uv*u_res/p_size)*p_size + p_size*0.5)/u_res;
    fragColor = vec4(texture(u_tex, uv).rgb, 1.0);
  }`,
  },

  melt: {
    name: "Pixel Melt",
    cat: "Pixel",
    params: {
      amount: { label: "Drip", min: 0, max: 0.6, def: 0.18, step: 0.005 },
      streaks: { label: "Streaks", min: 10, max: 300, def: 120, step: 1 },
    },
    frag: `uniform float p_amount, p_streaks;
  void main(){
    float col = floor(v_uv.x*p_streaks);
    float h = hash(vec2(col, 7.0));
    float drip = p_amount * h * h * smoothstep(0.0,1.0,v_uv.y);
    vec2 uv = vec2(v_uv.x, clamp(v_uv.y - drip, 0.0, 1.0));
    fragColor = vec4(texture(u_tex, uv).rgb, 1.0);
  }`,
  },

  vhs: {
    name: "VHS",
    cat: "Retro",
    params: {
      tracking: { label: "Tracking", min: 0, max: 1, def: 0.35, step: 0.01 },
      bleed: { label: "Color bleed", min: 0, max: 1, def: 0.5, step: 0.01 },
      noiseAmt: { label: "Noise", min: 0, max: 1, def: 0.35, step: 0.01 },
    },
    frag: `uniform float p_tracking, p_bleed, p_noiseAmt;
  void main(){
    vec2 uv = v_uv;
    float band = smoothstep(0.0,0.92,sin(uv.y*9.0 + u_time*2.4))*step(0.985, noise(vec2(u_time*3.0, uv.y*4.0)));
    uv.x += band * 0.06 * p_tracking;
    uv.x += (noise(vec2(uv.y*120.0, u_time*9.0))-0.5)*0.004*p_tracking;
    float off = 0.0035*p_bleed + band*0.01;
    vec3 c;
    c.r = texture(u_tex, uv+vec2(off,0)).r;
    c.g = texture(u_tex, uv).g;
    c.b = texture(u_tex, uv-vec2(off,0)).b;
    c = mix(c, c.brg*0.9+c*0.2, 0.12*p_bleed);
    float n = (hash(uv*u_res + fract(u_time)*373.0)-0.5)*0.22*p_noiseAmt;
    float scan = 0.94 + 0.06*sin(uv.y*u_res.y*3.14159);
    c = c*scan + n;
    c += band*0.25;
    fragColor = vec4(c, 1.0);
  }`,
  },

  crt: {
    name: "CRT Monitor",
    cat: "Retro",
    params: {
      curve: { label: "Curvature", min: 0, max: 0.35, def: 0.12, step: 0.005 },
      scan: { label: "Scanlines", min: 0, max: 1, def: 0.55, step: 0.01 },
      vig: { label: "Vignette", min: 0, max: 1, def: 0.6, step: 0.01 },
    },
    frag: `uniform float p_curve, p_scan, p_vig;
  void main(){
    vec2 uv = v_uv*2.0-1.0;
    uv *= 1.0 + p_curve*dot(uv,uv);
    uv = uv*0.5+0.5;
    if(any(lessThan(uv,vec2(0.0))) || any(greaterThan(uv,vec2(1.0)))){ fragColor=vec4(0,0,0,1); return; }
    vec3 c = texture(u_tex, uv).rgb;
    float s = 0.5+0.5*sin(uv.y*u_res.y*3.14159);
    c *= mix(1.0, 0.55+0.45*s, p_scan);
    float m = mod(floor(uv.x*u_res.x), 3.0);
    c *= mix(vec3(1.0), m<1.0?vec3(1.15,0.9,0.9):(m<2.0?vec3(0.9,1.15,0.9):vec3(0.9,0.9,1.15)), p_scan*0.5);
    vec2 d = uv-0.5;
    c *= mix(1.0, smoothstep(0.85, 0.35, length(d)*1.2), p_vig);
    fragColor = vec4(c, 1.0);
  }`,
  },

  grain: {
    name: "Film Grain",
    cat: "Retro",
    params: {
      amount: { label: "Amount", min: 0, max: 1, def: 0.3, step: 0.01 },
      size: { label: "Grain size", min: 1, max: 4, def: 1.5, step: 0.1 },
    },
    frag: `uniform float p_amount, p_size;
  void main(){
    vec3 c = texture(u_tex, v_uv).rgb;
    float g = hash(floor(v_uv*u_res/p_size) + fract(u_time*60.0)) - 0.5;
    c += g * p_amount * 0.35 * (0.4 + 0.6*(1.0-luma(c)));
    fragColor = vec4(c, 1.0);
  }`,
  },

  chrome: {
    name: "Liquid Chrome",
    cat: "Liquid",
    params: {
      flow: { label: "Flow speed", min: 0, max: 2, def: 0.5, step: 0.01 },
      warp: { label: "Warp", min: 0, max: 0.25, def: 0.08, step: 0.002 },
      metal: { label: "Metallic", min: 0, max: 1, def: 0.8, step: 0.01 },
    },
    frag: `uniform float p_flow, p_warp, p_metal;
  void main(){
    float t = u_time * p_flow;
    vec2 q = v_uv*3.0;
    float n1 = fbm(q + vec2(t*0.7, t*0.4));
    float n2 = fbm(q + vec2(-t*0.5, t*0.6) + 5.2);
    vec2 uv = v_uv + (vec2(n1,n2)-0.5)*p_warp;
    vec3 src = texture(u_tex, clamp(uv,0.0,1.0)).rgb;
    float l = luma(src);
    float band = l*7.0 + n1*4.0;
    float spec = pow(abs(sin(band)), 8.0);
    vec3 chrome = mix(vec3(0.04,0.05,0.07), vec3(0.85,0.9,1.0), smoothstep(0.2,0.9,l));
    chrome += spec * vec3(1.0,1.0,0.95);
    chrome += pow(abs(sin(band*0.5+1.7)),16.0)*vec3(0.5,0.7,1.0)*0.6;
    fragColor = vec4(mix(src, chrome, p_metal), 1.0);
  }`,
  },

  ripple: {
    name: "Ripple",
    cat: "Distortion",
    params: {
      freq: { label: "Frequency", min: 1, max: 60, def: 18, step: 0.5 },
      amp: { label: "Amplitude", min: 0, max: 0.08, def: 0.015, step: 0.001 },
      speed: { label: "Speed", min: 0, max: 4, def: 1.2, step: 0.05 },
    },
    frag: `uniform float p_freq, p_amp, p_speed;
  void main(){
    vec2 d = v_uv-0.5;
    float r = length(d);
    vec2 uv = v_uv + normalize(d+1e-6) * sin(r*p_freq*6.2831 - u_time*p_speed*3.0) * p_amp * smoothstep(0.0,0.15,r);
    fragColor = vec4(texture(u_tex, clamp(uv,0.0,1.0)).rgb, 1.0);
  }`,
  },

  rgbsplit: {
    name: "RGB Split",
    cat: "Glitch",
    params: {
      amount: { label: "Amount", min: 0, max: 0.05, def: 0.008, step: 0.0005 },
      angle: { label: "Angle", min: 0, max: 360, def: 0, step: 1 },
      jitter: { label: "Jitter", min: 0, max: 1, def: 0.2, step: 0.01 },
    },
    frag: `uniform float p_amount, p_angle, p_jitter;
  void main(){
    float a = radians(p_angle);
    float amt = p_amount * (1.0 + p_jitter*2.0*(hash(vec2(floor(u_time*14.0),1.0))-0.5));
    vec2 off = vec2(cos(a),sin(a)) * amt;
    vec3 c;
    c.r = texture(u_tex, v_uv+off).r;
    c.g = texture(u_tex, v_uv).g;
    c.b = texture(u_tex, v_uv-off).b;
    fragColor = vec4(c, 1.0);
  }`,
  },

  corrupt: {
    name: "Digital Corruption",
    cat: "Glitch",
    params: {
      intensity: { label: "Intensity", min: 0, max: 1, def: 0.3, step: 0.01 },
      blocks: { label: "Blocks", min: 4, max: 64, def: 18, step: 1 },
      rate: { label: "Rate", min: 0, max: 4, def: 1.5, step: 0.05 },
    },
    frag: `uniform float p_intensity, p_blocks, p_rate;
  void main(){
    float seed = floor(u_time*p_rate*4.0);
    float row = floor(v_uv.y*p_blocks);
    float h = hash(vec2(row, seed));
    vec2 uv = v_uv;
    if(h > 1.0-p_intensity*0.5){
      uv.x = fract(uv.x + (hash(vec2(row,seed+9.0))-0.5)*0.4*p_intensity);
      float ch = hash(vec2(row, seed+3.0));
      vec3 c;
      c.r = texture(u_tex, uv+vec2(0.02*p_intensity,0.0)).r;
      c.g = texture(u_tex, uv).g;
      c.b = texture(u_tex, fract(uv-vec2(0.02*p_intensity,0.0))).b;
      if(ch>0.7) c = c.gbr;
      fragColor = vec4(c,1.0); return;
    }
    fragColor = vec4(texture(u_tex, uv).rgb, 1.0);
  }`,
  },

  bloom: {
    name: "Bloom",
    cat: "Light",
    params: {
      threshold: { label: "Threshold", min: 0, max: 1, def: 0.55, step: 0.01 },
      radius: { label: "Radius", min: 1, max: 12, def: 5, step: 0.5 },
      intensity: { label: "Intensity", min: 0, max: 2.5, def: 1.0, step: 0.05 },
    },
    frag: `uniform float p_threshold, p_radius, p_intensity;
  void main(){
    vec3 base = texture(u_tex, v_uv).rgb;
    vec3 acc = vec3(0.0); float wsum = 0.0;
    for(int x=-3;x<=3;x++) for(int y=-3;y<=3;y++){
      vec2 o = vec2(float(x),float(y)) * p_radius / u_res;
      vec3 s = texture(u_tex, v_uv+o).rgb;
      float w = exp(-float(x*x+y*y)*0.18);
      acc += max(s - p_threshold, 0.0) * w; wsum += w;
    }
    fragColor = vec4(base + acc/wsum * p_intensity * 2.2, 1.0);
  }`,
  },

  coloradj: {
    name: "Color Adjust",
    cat: "Color",
    params: {
      hue: { label: "Hue shift", min: -180, max: 180, def: 0, step: 1 },
      sat: { label: "Saturation", min: 0, max: 2, def: 1, step: 0.01 },
      contrast: { label: "Contrast", min: 0.3, max: 2, def: 1, step: 0.01 },
      bright: { label: "Brightness", min: -0.4, max: 0.4, def: 0, step: 0.01 },
    },
    frag: `uniform float p_hue, p_sat, p_contrast, p_bright;
  vec3 hueShift(vec3 c, float a){
    const vec3 k = vec3(0.57735);
    float cs = cos(a), sn = sin(a);
    return c*cs + cross(k,c)*sn + k*dot(k,c)*(1.0-cs);
  }
  void main(){
    vec3 c = texture(u_tex, v_uv).rgb;
    c = hueShift(c, radians(p_hue));
    c = mix(vec3(luma(c)), c, p_sat);
    c = (c-0.5)*p_contrast + 0.5 + p_bright;
    fragColor = vec4(clamp(c,0.0,1.0), 1.0);
  }`,
  },
};

/** Get default parameter values for an effect */
export function getDefaults(id) {
  const p = {};
  for (const [k, s] of Object.entries(EFFECTS[id].params)) {
    p[k] = s.def;
  }
  return p;
}
