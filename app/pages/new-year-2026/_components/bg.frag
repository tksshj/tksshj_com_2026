precision mediump float;

uniform sampler2D uTexture;
uniform float uPos;
varying vec2 vUv;

void main() {
  vec4 color = texture2D(uTexture, vUv);
  if (uPos < 0.5) {
    discard;
  }
  gl_FragColor = color;
}
