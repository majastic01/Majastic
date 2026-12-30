uniform float uOpacity;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 centered = gl_PointCoord - vec2(0.5);
  float dist = length(centered);

  // Soft circular glow sprite with hot core
  if (dist > 0.5) discard;
  float glow = pow(1.0 - dist * 2.0, 2.2);

  gl_FragColor = vec4(vColor, glow * vAlpha * uOpacity);
  #include <colorspace_fragment>
}
