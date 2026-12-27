/* cube3d.js: the still picture in #cube becomes a cube that can be turned.

     <div id="cube"><img src="cube_1400.webp" alt="..."></div>
     <script src="cube3d.js" data-src="cube.bin" defer></script>

   The still is cube_2200, cube_1400 or cube_800, at any size; object-fit and object-position are followed.
   It paints as cover/draw.py does: 270,000 strokes stand on the scanned surface, coloured by how far the clay was pressed in (blue)
   or out (red), laid down from back to front around a white body that hides the far side. Surface, random numbers and pose are those
   of the still, so the first drawing is the still again, stroke for stroke. Only then does it take the still's place.
   If anything is missing, or too slow, the still simply stays.

   A mouse, a pen or a finger turns it, and so do the arrow keys. It bows a little to a passing pointer, never turns by itself, and
   draws nothing while it rests.
   data-fps (40) is the frame rate below which it uses fewer strokes and then gives up; 0 never gives up (for tests).
   The data file is written by pack.py. No library is used. */
(() => {
  'use strict';
  const script = document.currentScript, box = document.getElementById('cube'), still = box && box.querySelector('img');
  if (!still || !window.WebGL2RenderingContext || !window.IntersectionObserver || !window.ResizeObserver) return;

  // What draw.py was given, in units of half the cube's width, and where cube_2200.webp was cut out of its drawing.
  const GRID = 150, STROKES = 270000, LENGTH = .047, WIDTH = 1.6/720.09, LEAN = .5, EYE = 6.5, TURN = 142, TILT = 24;
  const HORIZON = -.15;                                                                 // strokes on a surface that faces further away than this are left out
  const UNIT = [720.09/2228, 720.09/2267], CENTRE = [1244.8/2228, 936/2267];            // as parts of the still's width and height
  const EDGE = [1244.8, 983.2, 1331, 936].map(d => (d - 26)/720.09);                    // from there to the still's left, right, bottom and top, less a margin
  const HALF = [.99295061, 1.0190926, .9879568], ROUND = 8.2995014;                     // the undeformed cube: half widths, roundness

  // How it behaves.
  const SLOWEST = 1000/(script.dataset.fps || 40), PARTS = [1, .6, .35];                // ms for a frame; parts of the strokes to try while it moves
  const HAND = 25, GLIDE = 4, KEY = 8, BREATH = 2.5;                                    // how firmly it follows the hand, a push, a key, a passing pointer
  const NOD = [3.5, 2.5], STEEPEST = 80;                                                // degrees: its bow to a passing pointer, and the limit of the tilt
  const DENSEST = 2;                                                                    // pixels drawn per CSS pixel at most
  const calm = matchMedia('(prefers-reduced-motion: reduce)');


  // ---- The random numbers of numpy (PCG64 with seed 3, and its ziggurat for normal ones): every stroke falls where it fell in the still

  const floor = Math.floor, K = 1/65536, TWO52 = 2**52, TAIL = 3.6541528853610088, STRIP = .00492867323399;
  let s0, s1, s2, s3, hi, lo;                                   // the 128-bit state, low word first, and the 64 bits last drawn
  const seed = () => { s0 = 0xef605897; s1 = 0xa7f7267a; s2 = 0xd16b0f8d; s3 = 0xf38b68fd; };

  function next() {
    const a = s0, b = s1, c = s2, d = s3;                       // state = state*constant + constant, in columns of 16 bits
    let t = a*0xf645 + 0xbe1f, u = floor(t*K) + a*0x9fcc + 0xc66a;
    s0 = (t & 65535 | u << 16) >>> 0;
    t = floor(u*K) + a*0xdf64 + b*0xf645 + 0x8b8b; u = floor(t*K) + a*0x4385 + b*0x9fcc + 0x2ed8;
    s1 = (t & 65535 | u << 16) >>> 0;
    t = floor(u*K) + a*0x5da4 + b*0xdf64 + c*0xf645 + 0x735a; u = floor(t*K) + a*0x1fc6 + b*0x4385 + c*0x9fcc + 0x0277;
    s2 = (t & 65535 | u << 16) >>> 0;
    t = floor(u*K) + a*0xed05 + b*0x5da4 + c*0xdf64 + d*0xf645 + 0x3c16; u = floor(t*K) + a*0x2360 + b*0x1fc6 + c*0x4385 + d*0x9fcc + 0xa704;
    s3 = (t & 65535 | u << 16) >>> 0;
    let h = s3 ^ s1, l = s2 ^ s0, r = s3 >>> 26;                // both halves over each other, turned by the top six bits
    if (r & 32) { t = h; h = l; l = t; }
    if (r &= 31) { t = h; h = h >>> r | l << 32 - r; l = l >>> r | t << 32 - r; }
    hi = h >>> 0; lo = l >>> 0;
  }
  const random = () => { next(); return (hi*2097152 + (lo >>> 11))/9007199254740992; };

  const ki = new Float64Array(257), wi = new Float64Array(256), fi = new Float64Array(257);
  for (let i = 255, x = TAIL, y; i; i--) {
    if (i < 255) { y = x; x = Math.sqrt(-2*Math.log(STRIP/y + fi[i + 1])); ki[i + 1] = floor(x/y*TWO52); }
    wi[i] = x/TWO52; fi[i] = Math.exp(-x*x/2);
  }
  ki[0] = floor(TAIL*fi[255]/STRIP*TWO52); wi[0] = STRIP/fi[255]/TWO52; fi[0] = 1; ki[1] = 0;

  function normal() {
    for (;;) {
      next();
      const i = lo & 255, m = (hi & 0x1fffffff)*8388608 + (lo >>> 9), x = lo & 256 ? -m*wi[i] : m*wi[i];
      if (m < ki[i]) return x;
      if (i) { if ((fi[i - 1] - fi[i])*random() + fi[i] < Math.exp(-x*x/2)) return x; continue; }
      for (;;) {
        const a = -Math.log1p(-random())/TAIL, b = -Math.log1p(-random());
        if (b + b > a*a) return m/256 & 1 ? -TAIL - a : TAIL + a;
      }
    }
  }


  // ---- The surface and its strokes. A generator that pauses often, so that the work fits into idle moments

  const CELLS = 6*GRID*GRID, SIDE = 520;                        // SIDE*SIDE texels hold one value for every stroke

  function rotation(turn, tilt) {                               // that of draw.py, row by row
    const a = Math.cos(turn*Math.PI/180), b = Math.sin(turn*Math.PI/180), c = Math.cos(tilt*Math.PI/180), d = Math.sin(tilt*Math.PI/180);
    return [a, 0, b,  d*b, c, -d*a,  -c*b, d, c*a];
  }

  function reader(bytes) {                                      // whole numbers as Rice codes, whose length follows the running mean
    let at = 0, mean = 64;
    const bit = () => bytes[at >> 3] >> (at++ & 7) & 1;
    return () => {
      let u = 0, k = 31 - Math.clz32(mean + 4 >> 3 | 1);
      while (!bit()) if (++u > 1e5) throw Error('cube3d: the data file is damaged');
      while (k--) u = 2*u + bit();
      mean += u - (mean >> 3);
      return u & 1 ? -(u + 1)/2 : u/2;
    };
  }

  function* grow(bytes) {
    if (String.fromCharCode(...bytes.subarray(0, 4)) !== 'cube') throw Error('cube3d: this is not the data file');
    const read = reader(bytes.subarray(4)), home = rotation(TURN, TILT), put = (to, i, x, y, z) => { to[i] = x; to[i + 1] = y; to[i + 2] = z; };
    const angle = Float64Array.from({length: GRID}, (_, i) => Math.tan((i/(GRID - 1) - .5)*Math.PI/2));

    // Points: a radius for each of 150 x 150 directions on each of six faces, stored as differences from the neighbours before it.
    // The displacement is the distance from the undeformed cube along its normal; where the fit was mended, the file corrects it.
    const radius = new Int32Array(CELLS), P = new Float64Array(3*CELLS), D = new Float64Array(CELLS), grid = new Float32Array(4*CELLS), e = [0, 0, 0];
    for (let f = 0, k = 0; f < 6; f++) for (let i = 0; i < GRID; i++) {
      yield;
      for (let j = 0; j < GRID; j++, k++) {
        radius[k] = read() + (j && radius[k - 1]) + (i && radius[k - GRID]) - (i && j && radius[k - GRID - 1]);
        const r = radius[k]/1e4, a = f >> 1, l = Math.sqrt(1 + angle[i]*angle[i] + angle[j]*angle[j]);
        e[a] = (f & 1 ? 1 : -1)/l; e[a ? 0 : 1] = angle[i]/l; e[a < 2 ? 2 : 1] = angle[j]/l;
        let s = 0, q = 0;
        for (let c = 0; c < 3; c++) { const u = Math.abs(e[c]), n = (u/HALF[c])**(ROUND - 1)/HALF[c]; s += u*n; q += n*n; }
        put(P, 3*k, r*e[0], r*e[1], r*e[2]); put(grid, 4*k, r*e[0], r*e[1], r*e[2]);
        D[k] = (r - s**(-1/ROUND))*s/Math.sqrt(q);
      }
    }
    for (let k = read(); k < CELLS; k += 1 + read()) D[k] += read()/4e3;

    // At each point: the steps U and V to the next ones, the normal N, the direction G in which the displacement grows, the area so far.
    const U = new Float32Array(3*CELLS), V = U.slice(), N = U.slice(), G = U.slice(), area = new Float64Array(CELLS), front = new Uint8Array(CELLS);
    for (let k = 0, sum = 0; k < CELLS; k++) {
      const i = floor(k/GRID)%GRID, j = k%GRID;
      if (!j) yield;
      const a = i ? k - GRID : k, b = i < GRID - 1 ? k + GRID : k, c = j ? k - 1 : k, d = j < GRID - 1 ? k + 1 : k, p = b - a > GRID ? .5 : 1, q = d - c > 1 ? .5 : 1;
      const ux = (P[3*b] - P[3*a])*p, uy = (P[3*b + 1] - P[3*a + 1])*p, uz = (P[3*b + 2] - P[3*a + 2])*p;
      const vx = (P[3*d] - P[3*c])*q, vy = (P[3*d + 1] - P[3*c + 1])*q, vz = (P[3*d + 2] - P[3*c + 2])*q;
      const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx, size = Math.sqrt(nx*nx + ny*ny + nz*nz);
      const out = (nx*P[3*k] + ny*P[3*k + 1] + nz*P[3*k + 2] < 0 ? -1 : 1)/size;
      const du = (D[b] - D[a])*p/(ux*ux + uy*uy + uz*uz), dv = (D[d] - D[c])*q/(vx*vx + vy*vy + vz*vz);
      put(U, 3*k, ux, uy, uz); put(V, 3*k, vx, vy, vz); put(N, 3*k, out*nx, out*ny, out*nz); put(G, 3*k, ux*du + vx*dv, uy*du + vy*dv, uz*du + vz*dv);
      front[k] = (home[6]*nx + home[7]*ny + home[8]*nz)*out > HORIZON;
      area[k] = sum += size;
    }

    // Strokes fall evenly on the surface: each into a cell, by its area, and anywhere within it. The file names those which the
    // rounded radius would put into the next cell, or on the wrong side of the horizon.
    const cell = new Uint32Array(STROKES), facing = new Uint8Array(STROKES), foot = new Float32Array(4*SIDE*SIDE), tip = foot.slice(), face = foot.slice();
    seed();
    for (let i = 0; i < STROKES; i++) {
      if (!(i & 1023)) yield;
      const u = random()*area[CELLS - 1]; let a = 0, b = CELLS - 1;
      while (a < b) { const c = a + b >> 1; if (area[c] > u) b = c; else a = c + 1; }
      cell[i] = a;
    }
    for (let i = -1, v; (v = read()); ) cell[i += Math.abs(v)] += Math.sign(v);
    for (let i = 0; i < STROKES; i++) facing[i] = front[cell[i]];
    for (let i = -1, v; (v = read()); ) facing[i += v] ^= 1;
    for (const S of [U, V]) for (let i = 0; i < STROKES; i++) {
      if (!(i & 1023)) yield;
      const t = random() - .5, k = 3*cell[i], o = 4*i;
      if (S === U) { put(foot, o, P[k], P[k + 1], P[k + 2]); foot[o + 3] = D[cell[i]]; }
      foot[o] += t*S[k]; foot[o + 1] += t*S[k + 1]; foot[o + 2] += t*S[k + 2];
    }

    // They stand on the normal, lean the way the displacement grows, and vary a little in direction and in length.
    // The still drew only those that face it, so they come first; the others go on with the same row of random numbers.
    for (const side of [1, 0]) {
      for (let i = 0; i < STROKES; i++) {
        if (!(i & 511)) yield;
        if (facing[i] !== side) continue;
        const k = 3*cell[i], o = 4*i, a = .09*normal(), b = .09*normal(), c = .09*normal();
        const x = N[k] + LEAN*G[k] + a*home[0] + b*home[3] + c*home[6], y = N[k + 1] + LEAN*G[k + 1] + a*home[1] + b*home[4] + c*home[7],
          z = N[k + 2] + LEAN*G[k + 2] + a*home[2] + b*home[5] + c*home[8], l = LENGTH/Math.sqrt(x*x + y*y + z*z);
        put(tip, o, x*l, y*l, z*l); put(face, o, N[k], N[k + 1], N[k + 2]);
      }
      for (let i = 0; i < STROKES; i++) {
        if (!(i & 1023)) yield;
        if (facing[i] !== side) continue;
        const l = 1 + .22*normal(), o = 4*i;
        tip[o] *= l; tip[o + 1] *= l; tip[o + 2] *= l;
      }
    }

    // The points that reach furthest in 400 directions, at the height of the tips: enough to know how much room the turned cube takes.
    const hull = new Float32Array(3*400);
    for (let i = 0; i < 400; i++) {
      if (!(i & 7)) yield;
      const y = 1 - (i + .5)/200, x = Math.sqrt(1 - y*y)*Math.cos(2.4*i), z = Math.sqrt(1 - y*y)*Math.sin(2.4*i);
      let far = -9, b = 0;
      for (let k = 0; k < 3*CELLS; k += 9) { const d = x*P[k] + y*P[k + 1] + z*P[k + 2]; if (d > far) { far = d; b = k; } }
      put(hull, 3*i, P[b] + .055*N[b], P[b + 1] + .055*N[b + 1], P[b + 2] + .055*N[b + 2]);
    }
    return {grid, foot, tip, face, hull};
  }


  // ---- Painting

  const PLACE = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    uniform mat3 turn;                  // the rotation
    uniform vec4 frame;                 // in pixels: the middle of the cube, and the length of one unit
    uniform vec2 size;                  // the canvas
    vec2 place(vec3 p) { return frame.xy + p.xy*frame.zw*${EYE}/(${EYE} - p.z); }
    vec4 at(vec2 p, float z) { return vec4(p/size*2. - 1., -z/4., 1.); }`;

  // The white body: flat quads, two points wide, that only hide what lies well behind them. A rim that hangs down inside each face
  // closes the cracks where two faces of the scan do not quite meet.
  const BODY = [`${PLACE}
    uniform sampler2D grid;
    const int N = ${GRID}, M = N/2 + 2;
    bool rim(ivec2 n) { return min(n.x, n.y) == 0 || max(n.x, n.y) == M; }
    vec3 point(ivec2 n, int face) { return turn*texelFetch(grid, clamp(2*n - 2, 0, N - 1) + ivec2(0, face*N), 0).xyz*(rim(n) ? .85 : 1.); }
    void main() {
      int face = gl_InstanceID/(M*M), c = gl_InstanceID % (M*M);
      ivec2 n = ivec2(c % M, c/M);
      float z = (point(n, face).z + point(n + 1, face).z)/2. - (rim(n) || rim(n + 1) ? .18 : .035);
      gl_Position = at(place(point(n + ivec2(gl_VertexID & 1, gl_VertexID >> 1), face)), z);
    }`, `#version 300 es
    precision mediump float;
    void main() {}`];

  // A stroke: a line with a thin margin for its soft edge. All of it lies as deep as its foot, as in the still.
  const INK = [`${PLACE}
    uniform sampler2D foot, tip, face;  // the foot and the displacement there; from foot to tip; the normal
    uniform float width;
    in uint stroke;
    flat out vec3 ink; flat out vec4 line; out vec2 here;
    const float STOPS[7] = float[](0., .22, .42, .5, .6, .8, 1.);
    const vec3 INKS[7] = vec3[](vec3(10, 42, 94), vec3(31, 108, 176), vec3(169, 207, 230), vec3(236, 233, 228), vec3(242, 196, 171), vec3(212, 80, 58), vec3(122, 16, 34));
    void main() {
      ivec2 s = ivec2(stroke % ${SIDE}u, stroke/${SIDE}u);
      vec4 f = texelFetch(foot, s, 0);
      vec3 p = turn*f.xyz, q = p + turn*texelFetch(tip, s, 0).xyz, n = turn*texelFetch(face, s, 0).xyz;
      float t = (f.w/.2 + 1.)/2., light = max(dot(n, normalize(vec3(-.45, .75, .6))), 0.);
      ink = INKS[0];
      for (int i = 0; i < 6; i++) ink = mix(ink, INKS[i + 1], clamp((t - STOPS[i])/(STOPS[i + 1] - STOPS[i]), 0., 1.));
      ink = clamp(1. - (1. - ink/255.)*(1.45 - .7*light), 0., 1.);
      vec2 a = place(p), d = place(q) - a;
      float l = max(length(d), 1e-4), r = .5*width*(1. + .3*p.z);
      d /= l;
      float cap = .7854*r, soft = (abs(d.x) + abs(d.y))/2.;   // a round end adds a quarter of pi times its radius; the edge fades over one pixel
      here = vec2(gl_VertexID < 2 ? -cap - soft : l + cap + soft, (gl_VertexID & 1) == 0 ? -r - soft : r + soft);
      line = vec4(l, r, abs(d));
      gl_Position = at(a + here.x*d + here.y*vec2(-d.y, d.x), p.z);
    }`, `#version 300 es
    precision highp float;
    flat in vec3 ink; flat in vec4 line; in vec2 here;
    out vec4 colour;
    float covered(float x) {            // how much of a pixel lies between its middle and an edge at distance x, for an edge that slants like the stroke
      float a = max(line.z, line.w), b = min(line.z, line.w), y = abs(x), z = max((a + b)/2. - y, 0.);
      return sign(x)*(y < (a - b)/2. ? y/a : .5 - z*z/(2.*a*max(b, 1e-4)));
    }
    void main() {
      float cap = .7854*line.y, c = (covered(here.y + line.y) - covered(here.y - line.y))*(covered(here.x + cap) - covered(here.x - line.x - cap));
      colour = vec4(ink*c, c);
    }`];

  function painter(gl, {grid, foot, tip, face, hull}) {
    let body, ink;
    const set = (p, name, type, ...value) => gl['uniform' + type](gl.getUniformLocation(p, name), ...value);

    function link(sources) {
      const p = gl.createProgram();
      sources.forEach((text, i) => {
        const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      });
      gl.linkProgram(p);
      return p;
    }

    function texture(p, name, unit, data, w, h) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
      gl.useProgram(p); set(p, name, '1i', unit);
    }

    // The strokes that face the visitor, from back to front: a counting sort by the depth of their feet.
    const depth = new Uint16Array(STROKES), which = new Uint32Array(STROKES), order = new Uint32Array(STROKES), heap = new Uint32Array(65536);
    function sort(a, b, c, count) {
      let n = 0, sum = 0;
      heap.fill(0);
      for (let i = 0, k = 0; i < count; i++, k += 4) {          // without an if, which would cost twice the time
        const seen = +(a*face[k] + b*face[k + 1] + c*face[k + 2] > HORIZON), z = (a*foot[k] + b*foot[k + 1] + c*foot[k + 2] + 2)*16384 | 0;
        which[n] = i; depth[n] = z; heap[z] += seen; n += seen;
      }
      for (let z = 0; z < 65536; z++) { const h = heap[z]; heap[z] = sum; sum += h; }
      for (let i = 0; i < n; i++) order[heap[depth[i]]++] = which[i];
      return n;
    }

    // How far the turned cube reaches to the left, right, bottom and top, and where its middle lies. The middle is weighed softly, so that it glides.
    function room(m) {
      const far = [-9, -9, -9, -9], sum = [0, 0, 0, 0];
      for (let k = 0; k < hull.length; k += 3) {
        const x = hull[k], y = hull[k + 1], z = hull[k + 2], s = EYE/(EYE - m[6]*x - m[7]*y - m[8]*z);
        const u = (m[0]*x + m[1]*y + m[2]*z)*s, v = (m[3]*x + m[4]*y + m[5]*z)*s;
        [-u, u, -v, v].forEach((d, i) => { far[i] = Math.max(far[i], d); sum[i] += Math.exp(12*d); });
      }
      return {far, middle: [Math.log(sum[1]/sum[0])/24, Math.log(sum[3]/sum[2])/24]};
    }
    const rest = room(rotation(TURN, TILT)).middle;

    return {
      async prepare() {                                         // at the start, and again after a lost context
        body = link(BODY); ink = link(INK);
        const later = gl.getExtension('KHR_parallel_shader_compile');
        for (const p of [body, ink]) {
          while (later && !gl.isContextLost() && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await pause();
          if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('cube3d: ' + gl.getProgramInfoLog(p));
        }
        texture(body, 'grid', 0, grid, GRID, 6*GRID);
        texture(ink, 'foot', 1, foot, SIDE, SIDE); texture(ink, 'tip', 2, tip, SIDE, SIDE); texture(ink, 'face', 3, face, SIDE, SIDE);
        const stroke = gl.getAttribLocation(ink, 'stroke');
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.enableVertexAttribArray(stroke); gl.vertexAttribIPointer(stroke, 1, gl.UNSIGNED_INT, 0, 0); gl.vertexAttribDivisor(stroke, 1);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(1, 1, 1, 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      },
      paint([x, y, w, h], [turn, tilt], part) {                 // where the picture lies on the canvas, the pose, the part of the strokes to use
        const m = rotation(turn, tilt), {far, middle: [a, b]} = room(m), [p, q] = rest, {width, height} = gl.canvas, n = sort(m[6], m[7], m[8], STROKES*part | 0);
        // The cube turns on the spot: the middle of its outline stays. A pose that needs more room than the still has is drawn a little smaller.
        const fits = Math.min((EDGE[0] + p)/(far[0] + a), (EDGE[1] - p)/(far[1] - a), (EDGE[2] + q)/(far[2] + b), (EDGE[3] - q)/(far[3] - b));
        const less = Math.max(0, 1.012 - fits), s = 1 - (less < .024 ? less*less/.048 : less - .012), sx = w*UNIT[0], sy = h*UNIT[1];
        const frame = [x + w*CENTRE[0] + sx*(p - s*a), height - y - h*CENTRE[1] + sy*(q - s*b), s*sx, s*sy];
        for (const program of [body, ink]) {
          gl.useProgram(program);
          set(program, 'turn', 'Matrix3fv', true, m); set(program, 'frame', '4fv', frame); set(program, 'size', '2f', width, height);
        }
        set(ink, 'width', '1f', WIDTH*s*sx/part);               // fewer strokes are drawn wider, so that the picture keeps its tone
        gl.bufferData(gl.ARRAY_BUFFER, order.subarray(0, n), gl.STREAM_DRAW);
        gl.viewport(0, 0, width, height);
        gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(body); gl.disable(gl.BLEND); gl.colorMask(false, false, false, false);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 6*(GRID/2 + 2)**2);
        gl.useProgram(ink); gl.enable(gl.BLEND); gl.colorMask(true, true, true, true); gl.depthMask(false);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      }
    };
  }


  // ---- Moving. The pose follows its aim on a spring that never swings over (critically damped, solved exactly): that gives it weight

  const pose = [TURN, TILT], speed = [0, 0], aim = [TURN, TILT], nod = [0, 0];          // degrees; degrees per second
  let picture = null, place, started = false, seen = false, ticking = 0, last = 0, level = 0, pace = 0, limit = SLOWEST, pull = GLIDE, held = null;
  const canvas = document.createElement('canvas'), within = (t, most) => Math.max(-most, Math.min(most, t));

  function follow(dt) {                                         // true while it still moves
    let moving = false;
    for (const i of [0, 1]) {
      const to = aim[i] + nod[i], d = pose[i] - to, c = speed[i] + pull*d, e = calm.matches ? 0 : Math.exp(-pull*dt);
      pose[i] = to + (d + c*dt)*e; speed[i] = (speed[i] - pull*c*dt)*e;
      if (Math.abs(pose[i] - to) > .02 || Math.abs(speed[i]) > .15) moving = true;
      else { pose[i] = to; speed[i] = 0; }
    }
    return moving;
  }

  function wake() { if (picture && seen && !ticking) ticking = requestAnimationFrame(tick); }

  function tick(time) {
    ticking = 0;
    if (!picture || !seen) { last = 0; return; }
    const gap = last ? time - last : 0;
    if (gap) pace += (Math.min(gap, 3*limit) - pace)/10;        // the time from frame to frame, on average
    if (pace > limit) { pace = 0; if (++level === PARTS.length) return leave(); }
    const moving = follow(gap ? Math.min(gap, 100)/1000 : 1/60);
    picture.paint(place, pose, moving ? PARTS[level] : 1);
    last = moving ? time : 0;
    if (moving) wake();
  }

  const show = () => { canvas.style.transition = 'none'; canvas.style.opacity = 1; };   // at once: a moving cube must not fade over the still

  function grab(e) {
    show();
    Object.assign(held, {free: true, x: e.clientX, y: e.clientY, from: [pose[0] - nod[0], pose[1] - nod[1]]});
    [aim[0], aim[1]] = held.from; pull = HAND;
  }

  function listen() {
    const on = (types, act) => types.split(' ').forEach(type => canvas.addEventListener(type, act));
    on('pointerdown', e => {
      if (held || e.button) return;
      held = {id: e.pointerId, x: e.clientX, free: false};
      if (e.pointerType !== 'touch') { canvas.setPointerCapture(e.pointerId); grab(e); wake(); }
    });
    on('pointermove', e => {
      if (held && held.id === e.pointerId) {
        if (!held.free && Math.abs(e.clientX - held.x) < 6) return;                     // a finger that moves up or down scrolls the page
        if (!held.free) grab(e);
        const k = 52/(canvas.clientWidth*UNIT[0]);                                      // degrees per pixel: the clay stays under the hand
        const tilt = held.from[1] + (e.clientY - held.y)*k, over = Math.max(0, Math.abs(tilt) - STEEPEST);
        aim[0] = held.from[0] + (e.clientX - held.x)*k;
        aim[1] = within(tilt, STEEPEST + (calm.matches ? 0 : 10*(1 - Math.exp(-over/20))));    // beyond the limit it gives way less and less
      } else if (e.pointerType !== 'touch' && !calm.matches && !canvas.getAnimations().length) {
        show();
        nod[0] = NOD[0]*(2*e.offsetX/canvas.clientWidth - 1); nod[1] = NOD[1]*(2*e.offsetY/canvas.clientHeight - 1);
        if (!ticking) pull = BREATH;
      }
      wake();
    });
    on('pointerup pointercancel lostpointercapture', e => {
      if (!held || held.id !== e.pointerId) return;
      if (held.free) {
        if (!calm.matches) for (const i of [0, 1]) aim[i] = pose[i] - nod[i] + within(speed[i]/GLIDE, 90);
        aim[1] = within(aim[1], STEEPEST); pull = GLIDE;
      }
      held = null;
      wake();
    });
    on('pointerleave', () => { if (!held) { nod[0] = nod[1] = 0; wake(); } });
    on('keydown', e => {
      const way = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key], step = e.repeat ? 5 : 15;
      if (!way || held || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      show();
      aim[0] += step*way[0]; aim[1] = within(aim[1] + step*way[1], STEEPEST); pull = KEY;
      wake();
    });
    on('focus', show);
  }


  // ---- Taking the still's place, and giving it back

  function fit() {                                              // lays the canvas over the still, one of its pixels on each of the screen's
    const a = still.getBoundingClientRect(), dpr = window.devicePixelRatio, dense = Math.min(1, DENSEST/dpr);
    const pixels = (from, to) => Math.max(1, Math.round((Math.round(to*dpr) - Math.round(from*dpr))*dense));
    const w = pixels(a.left, a.right), h = pixels(a.top, a.bottom);
    Object.assign(canvas.style, {left: 0, top: 0, width: a.width + 'px', height: a.height + 'px'});
    const b = canvas.getBoundingClientRect();                   // measured, for the page decides what left and top are counted from
    Object.assign(canvas.style, {left: a.left - b.left + 'px', top: a.top - b.top + 'px'});
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const css = getComputedStyle(still), s = Math[css.objectFit === 'cover' ? 'max' : 'min'](w/2228, h/2267);
    const pw = css.objectFit === 'fill' ? w : 2228*s, ph = css.objectFit === 'fill' ? h : 2267*s;
    place = css.objectPosition.split(' ').map((v, i) => /%$/.test(v) ? parseFloat(v)/100*(i ? h - ph : w - pw) : parseFloat(v)*dpr*dense).concat(pw, ph);
  }

  function refit() {
    const before = `${canvas.width} ${canvas.height} ${place}`;
    if (picture) fit();
    if (picture && before !== `${canvas.width} ${canvas.height} ${place}`) picture.paint(place, pose, 1);
  }

  const pause = () => new Promise(go => setTimeout(go));
  const frame = () => new Promise(requestAnimationFrame);
  const once = (target, type) => new Promise(go => target.addEventListener(type, go, {once: true}));
  const idle = () => new Promise(go => {
    if (window.requestIdleCallback) requestIdleCallback(go, {timeout: 1000}); else setTimeout(go, 4, {timeRemaining: () => 0});
  });

  async function start() {
    if (document.readyState !== 'complete') await once(window, 'load');
    if (!still.complete) await once(still, 'load');
    let time = await idle(), step = {};
    const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, failIfMajorPerformanceCaveat: SLOWEST < 1e3});
    const file = gl && await fetch(script.dataset.src || 'cube.bin', {priority: 'low'});
    if (!file || !file.ok) return;
    const work = grow(new Uint8Array(await file.arrayBuffer()));
    while (!step.done) {                                        // a few milliseconds at a time, so that clicks and scrolling go first
      if (time.timeRemaining() < 4) time = await idle(); else await pause();
      const end = performance.now() + 8;
      do step = work.next(); while (!step.done && performance.now() < end);
    }
    const art = painter(gl, step.value);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.style.visibility = 'hidden'; });
    canvas.addEventListener('webglcontextrestored', () => {
      art.prepare().then(() => { if (picture) art.paint(place, pose, 1); canvas.style.visibility = ''; }).catch(leave);
    });
    await art.prepare();
    fit();

    // How long does a frame take? Paint some out of sight, and wait each time until the graphics card has finished.
    const cost = async part => {
      while (document.hidden) await once(document, 'visibilitychange');
      const from = performance.now();
      art.paint(place, [TURN + 1, TILT], part);
      const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      do await pause(); while (gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED);
      return performance.now() - from;
    };
    await cost(1);                                              // the first one is always slow
    for (let i = 1, ms; (ms = await cost(PARTS[level])) > SLOWEST; i++) {
      if (ms > 8*SLOWEST || i === 3*PARTS.length) return leave();
      level = floor(i/3);                                       // three tries each, for a sleeping graphics card wakes slowly
    }
    let beat = 1e3, a = await frame();                          // the rhythm of the screen itself: 30 a second when a phone saves power
    for (let i = 0; i < 4; i++) { const b = await frame(); beat = Math.min(beat, b - a); a = b; }
    limit = Math.max(SLOWEST, 1.5*beat);

    const style = document.createElement('style');
    style.textContent = `
      :where(#cube) { position: relative }
      .cube3d { position: absolute; opacity: 0; transition: opacity .4s; cursor: grab; touch-action: pan-y pinch-zoom; outline: 0;
        -webkit-user-select: none; user-select: none }
      .cube3d:active { cursor: grabbing }
      .cube3d:focus-visible { outline: 3px solid var(--link, #1a5fb4); outline-offset: -3px }
      @media (prefers-reduced-motion: reduce) { .cube3d { transition: none } }
      @media print { .cube3d { display: none } }`;
    document.head.append(style);
    canvas.className = 'cube3d'; canvas.tabIndex = 0;
    for (const [name, value] of [['role', 'img'], ['aria-label', still.alt], ['aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown']]) canvas.setAttribute(name, value);
    box.append(canvas);
    still.setAttribute('aria-hidden', 'true');
    await frame();
    fit(); art.paint(place, pose, 1);
    picture = art;
    listen();
    const watch = new ResizeObserver(refit), zoomed = () => {
      refit();
      matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', zoomed, {once: true});
    };
    for (const part of [still, box, document.body]) watch.observe(part);
    zoomed();
    // It fades in over its double. With reduced motion, or on a screen so dense that the still is sharper, the still stays until the visitor turns it.
    if (!calm.matches && window.devicePixelRatio <= DENSEST) canvas.style.opacity = 1;
  }

  function leave() {                                            // back to the still, for good
    picture = null;
    Object.assign(canvas.style, {transition: '', opacity: 0, pointerEvents: 'none'});
    still.removeAttribute('aria-hidden');
    setTimeout(() => {
      const gl = canvas.getContext('webgl2'), x = gl && gl.getExtension('WEBGL_lose_context');
      canvas.remove();
      if (x) x.loseContext();                                   // hands the memory back
    }, 600);
  }

  new IntersectionObserver(entries => {
    seen = entries[entries.length - 1].isIntersecting;
    if (seen && !started) { started = true; start().catch(leave); } else wake();
  }).observe(box);
})();
