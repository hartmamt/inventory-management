// WebGL CRT post-processing for the command palette.
//
// The terminal text is drawn with Canvas2D onto an offscreen "phosphor" canvas,
// uploaded as a texture, then pushed through a single fragment shader that fakes a
// curved CRT tube: barrel distortion, scanlines, aperture-grille mask, bloom/glow,
// vignette, rolling flicker and an animated noise background.
//
// createCrtRenderer() returns null when WebGL is unavailable so callers can fall
// back to a plain DOM terminal.

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_res;
uniform float u_time;
uniform float u_motion; // 1.0 = animated, 0.0 = prefers-reduced-motion

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// Barrel distortion: push UVs outward the further they are from centre.
vec2 curve(vec2 uv) {
  uv = uv * 2.0 - 1.0;
  vec2 off = abs(uv.yx) / vec2(5.5, 4.5);
  uv = uv + uv * off * off;
  return uv * 0.5 + 0.5;
}

void main() {
  vec2 uv = curve(v_uv);
  // Outside the glass: dark bezel.
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.02, 0.025, 0.02, 1.0);
    return;
  }
  // Texture is drawn top-down by Canvas2D, GL samples bottom-up.
  vec2 tuv = vec2(uv.x, 1.0 - uv.y);
  float t = u_time * u_motion;

  // Tiny horizontal jitter on a rolling band (only when motion is allowed).
  float band = smoothstep(0.0, 0.02, abs(fract(uv.y - t * 0.08) - 0.5) - 0.48);
  tuv.x += (1.0 - band) * 0.0025 * u_motion;

  // Chromatic split + glow: sample neighbours and add a soft bloom.
  vec2 px = 1.0 / u_res;
  float r = texture2D(u_tex, tuv + vec2(px.x * 1.2, 0.0)).g;
  float g = texture2D(u_tex, tuv).g;
  float b = texture2D(u_tex, tuv - vec2(px.x * 1.2, 0.0)).g;
  float glow = 0.0;
  for (int i = -3; i <= 3; i++) {
    for (int j = -3; j <= 3; j++) {
      glow += texture2D(u_tex, tuv + vec2(float(i), float(j)) * px * 2.2).g;
    }
  }
  glow /= 49.0;

  vec3 phosphor = vec3(0.35, 1.0, 0.55);
  vec3 col = phosphor * (vec3(r, g, b) * 0.95 + glow * 1.6);

  // Animated background: slow green noise + faint moving gradient so the tube feels alive.
  float n = hash(floor(uv * u_res * 0.5) + floor(t * 24.0));
  float wave = 0.5 + 0.5 * sin(uv.y * 6.0 + t * 0.7);
  col += phosphor * (0.025 + 0.02 * wave) + vec3(n * 0.035 * (0.4 + 0.6 * u_motion));

  // Scanlines and aperture grille.
  col *= 0.78 + 0.22 * sin(uv.y * u_res.y * 3.14159);
  col *= 0.92 + 0.08 * sin(uv.x * u_res.x * 2.0);

  // Rolling bright bar + global flicker.
  col += phosphor * 0.04 * (1.0 - band);
  col *= 1.0 - 0.035 * u_motion * hash(vec2(floor(t * 30.0), 1.0));

  // Vignette towards the curved edges.
  vec2 vv = uv * (1.0 - uv.yx);
  col *= pow(vv.x * vv.y * 18.0, 0.28);

  gl_FragColor = vec4(col, 1.0);
}
`

function compile(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s)
    gl.deleteShader(s)
    throw new Error(log)
  }
  return s
}

export function isWebGLAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl') || c.getContext('experimental-webgl'))
  } catch {
    return false
  }
}

/**
 * @param {HTMLCanvasElement} canvas  visible canvas the CRT is drawn to
 * @param {HTMLCanvasElement} source  offscreen 2D canvas holding the terminal text
 * @returns {{ render(timeSeconds:number, motion:boolean):void, destroy():void } | null}
 */
export function createCrtRenderer(canvas, source) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false })
  if (!gl) return null

  let program
  try {
    program = gl.createProgram()
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT))
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  } catch (err) {
    console.warn('[crt] shader failed, falling back to plain terminal', err)
    return null
  }
  gl.useProgram(program)

  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(program, 'a_pos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  // NPOT-safe settings so any canvas size works in WebGL1.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  const uRes = gl.getUniformLocation(program, 'u_res')
  const uTime = gl.getUniformLocation(program, 'u_time')
  const uMotion = gl.getUniformLocation(program, 'u_motion')

  return {
    render(time, motion) {
      if (canvas.width !== source.width || canvas.height !== source.height) {
        canvas.width = source.width
        canvas.height = source.height
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, time)
      gl.uniform1f(uMotion, motion ? 1 : 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    destroy() {
      gl.deleteTexture(tex)
      gl.deleteBuffer(buf)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}
