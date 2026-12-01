export function usesDirect3D(gl) {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const names = [
        gl.getParameter(gl.RENDERER),
        info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
    ];
    return names.some((n)=>typeof n === 'string' && n.includes('Direct3D'));
}
const TWO = 'layout(location = 0) out vec4 oColor;\nlayout(location = 1) out vec4 oId;';
const MAIN = 'void main(){';
const PACK = `
void main(){
  lcMain();
  oPacked = (uvec4(floor(clamp(oColor, 0.0, 1.0) * 255.0 + 0.5)) << 8u) | uvec4(floor(clamp(oId, 0.0, 1.0) * 255.0 + 0.5));
}
`;
export function packOutputs(fragment) {
    if (fragment.split(TWO).length !== 2 || fragment.split(MAIN).length !== 2) throw new Error('packOutputs: not a shader with the two outputs and one main');
    return fragment.replace(TWO, 'vec4 oColor;\nvec4 oId;\nlayout(location = 0) out highp uvec4 oPacked;').replace(MAIN, 'void lcMain(){') + PACK;
}
export const unpackFragment = `
precision highp float;
uniform highp usampler2D tPacked;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
void main(){
  uvec4 p = texelFetch(tPacked, ivec2(gl_FragCoord.xy), 0);
  oColor = vec4(p >> 8u) / 255.0;
  oId = vec4(p & 255u) / 255.0;
}
`;
