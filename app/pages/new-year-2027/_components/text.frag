uniform sampler2D uTextTexture;
uniform vec2 uTextCenter;
uniform vec2 uResolution;
uniform float uProjectionScale;

varying vec3 vLocalPosition;
varying vec3 vLocalNormal;

vec3 applyText(vec3 baseColor) {
  if (vLocalNormal.z >= -0.99) {
    return baseColor;
  }

  vec2 surfacePos = uTextCenter + vec2(
                                       -vLocalPosition.x,
                                           vLocalPosition.y
                                      );

  vec2 textUv = surfacePos * uProjectionScale / uResolution + 0.5;

  if (
      all(greaterThanEqual(textUv, vec2(0.0))) &&
      all(lessThanEqual(textUv, vec2(1.0)))
     ) {
    vec4 textColor = texture2D(uTextTexture, textUv);
    return mix(baseColor, textColor.rgb, textColor.a);
  }

  return baseColor;
}
