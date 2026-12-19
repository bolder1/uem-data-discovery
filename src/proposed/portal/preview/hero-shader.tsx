import { useEffect, useRef } from 'react'

/**
 * A slow, flowing colour field for the store banner, drawn by a small WebGL shader.
 * Colours come from one tint: a deep shade under the words, the tint itself across the middle,
 * and a light shade glowing at the logo's spot. When the tint changes (next slide), the colours
 * glide to the new ones instead of cutting, so the banner morphs from app to app.
 * If WebGL isn't available the canvas stays empty and the CSS gradient behind it shows.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_t;
uniform vec3 u_deep;
uniform vec3 u_mid;
uniform vec3 u_light;
uniform vec2 u_spot;
uniform float u_vertical;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}

void main(){
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = vec2(uv.x, 1.0 - uv.y);
  float aspect = u_res.x / u_res.y;
  vec2 ap = vec2(p.x * aspect, p.y);
  float t = u_t;

  // Domain-warped noise: soft folds of colour that drift
  vec2 q = vec2(fbm(ap * 1.6 + vec2(0.0, t * 0.06)), fbm(ap * 1.6 + vec2(5.2, 1.3) - t * 0.05));
  vec2 r = vec2(fbm(ap * 1.6 + 2.2 * q + vec2(1.7, 9.2) + t * 0.04), fbm(ap * 1.6 + 2.2 * q + vec2(8.3, 2.8) - t * 0.03));
  float n = fbm(ap * 1.4 + 2.0 * r);

  // Ramp: dark where the words sit, brighter towards the logo
  float k = mix(smoothstep(0.0, 1.0, p.x), smoothstep(1.0, 0.0, p.y), u_vertical);
  vec3 col = mix(u_deep, u_mid, clamp(k * 0.9 + (n - 0.5) * 0.9, 0.0, 1.0));

  // Glow at the logo, breathing slightly
  vec2 s = vec2(u_spot.x * aspect, u_spot.y);
  float d = length(ap - s);
  float g = exp(-d * d * (5.0 + sin(t * 0.6) * 0.8));
  col = mix(col, u_light, g * 0.6 + pow(n, 3.0) * 0.35 * k);

  // Ribbons of light that slide through the folds
  float band = smoothstep(0.45, 0.5, fract(n * 3.0 + t * 0.05)) * smoothstep(0.55, 0.5, fract(n * 3.0 + t * 0.05));
  col += u_light * band * 0.06 * k;

  // Keep the text side calm and readable
  col = mix(col, u_deep, (1.0 - k) * 0.35);
  gl_FragColor = vec4(col, 1.0);
}`

type RGB = [number, number, number]
const hex = (h: string): RGB => {
  let x = h.replace('#', '')
  if (x.length === 3) x = x.split('').map((c) => c + c).join('')
  const n = parseInt(x.slice(0, 6), 16)
  return Number.isNaN(n) ? [0.2, 0.4, 0.8] : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const NIGHT: RGB = [0.043, 0.071, 0.125]
const WHITE: RGB = [1, 1, 1]
const palette = (tint: string) => {
  const c = hex(tint)
  return { deep: blend(c, NIGHT, 0.74), mid: blend(c, NIGHT, 0.22), light: blend(c, WHITE, 0.38) }
}

export function HeroShader({ tint, spot, vertical, className }: { tint: string; spot: { x: number; y: number }; vertical?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const target = useRef(palette(tint))
  const live = useRef({ spot, vertical })
  target.current = palette(tint)
  live.current = { spot, vertical }

  useEffect(() => {
    const cv = ref.current
    const gl = cv?.getContext('webgl', { antialias: false, premultipliedAlpha: false })
    if (!cv || !gl) return
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const u = (n: string) => gl.getUniformLocation(prog, n)
    const U = { res: u('u_res'), t: u('u_t'), deep: u('u_deep'), mid: u('u_mid'), light: u('u_light'), spot: u('u_spot'), vertical: u('u_vertical') }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let cur = { ...target.current }
    let raf = 0
    const start = performance.now()
    const frame = (now: number) => {
      // Resolution: half the CSS pixels is plenty for soft colour, and cheap
      const w = Math.max(1, Math.round(cv.clientWidth * 0.5)), h = Math.max(1, Math.round(cv.clientHeight * 0.5))
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
      gl.viewport(0, 0, w, h)
      const tg = target.current
      cur = { deep: blend(cur.deep, tg.deep, 0.05), mid: blend(cur.mid, tg.mid, 0.05), light: blend(cur.light, tg.light, 0.05) }
      gl.uniform2f(U.res, w, h)
      gl.uniform1f(U.t, still ? 4 : (now - start) / 1000)
      gl.uniform3fv(U.deep, cur.deep)
      gl.uniform3fv(U.mid, cur.mid)
      gl.uniform3fv(U.light, cur.light)
      gl.uniform2f(U.spot, live.current.spot.x, live.current.spot.y)
      gl.uniform1f(U.vertical, live.current.vertical ? 1 : 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} aria-hidden className={className} />
}
