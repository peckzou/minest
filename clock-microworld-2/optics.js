(function (root) {
  'use strict';
  const T = root.THREE;
  const vertexShader = `varying vec2 uv0; void main() { uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
  const readRadiance = `
    vec3 radiance(sampler2D tex, vec2 at) {
      vec3 c = texture2D(tex, at).rgb;
      return all(greaterThanEqual(c, vec3(0.))) && all(lessThanEqual(c, vec3(128.))) ? c : vec3(0.);
    }
  `;
  const gaussian = `
    float gaussian(float offset, float sigma) {
      float x = offset / sigma;
      return exp(-.5 * x * x);
    }
  `;

  root.ClockOptics = function (renderer, camera) {
    const buffer = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
    buffer.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
    const hdrTarget = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false });
    const glowSeed = hdrTarget(), glowHorizontal = hdrTarget(), glow = hdrTarget();
    const bokehHorizontal = hdrTarget(), bokeh = hdrTarget();
    const size = new T.Vector2();
    const halfTexel = new T.Vector2(), quarterTexel = new T.Vector2();
    const screen = new T.Scene(), passCamera = new T.Camera();
    const quad = new T.Mesh(new T.PlaneGeometry(2,2));
    quad.frustumCulled = false;
    screen.add(quad);

    const pass = (uniforms, fragmentShader, toneMapped = false) => new T.ShaderMaterial({
      vertexShader, fragmentShader: readRadiance + fragmentShader, uniforms, toneMapped, depthTest: false, depthWrite: false
    });
    const bloomSeed = pass({ image: { value: buffer.texture }, texel: { value: quarterTexel } }, `
      varying vec2 uv0;
      uniform sampler2D image;
      uniform vec2 texel;
      vec3 bright(vec2 at) {
        vec3 c = radiance(image, at);
        return c * smoothstep(.85, 2.6, max(c.r,max(c.g,c.b)));
      }
      void main() {
        vec3 sum = vec3(0.);
        for (int y = -1; y <= 1; y += 2) {
          for (int x = -1; x <= 1; x += 2) {
            sum += bright(uv0 + vec2(float(x),float(y)) * texel * .25);
          }
        }
        gl_FragColor = vec4(sum * .25,1.);
      }
    `);
    const direction = (x,y) => ({ value: new T.Vector2(x,y) });
    const bloom = (image, x, y) => pass({
      image: { value: image }, texel: { value: quarterTexel }, axis: direction(x,y)
    }, `
      varying vec2 uv0;
      uniform sampler2D image;
      uniform vec2 texel, axis;
      void main() {
        vec2 stepSize = axis * texel;
        vec3 sum = texture2D(image, uv0).rgb * .227027;
        sum += (texture2D(image, uv0 + stepSize * 1.384615).rgb
          + texture2D(image, uv0 - stepSize * 1.384615).rgb) * .316216;
        sum += (texture2D(image, uv0 + stepSize * 3.230769).rgb
          + texture2D(image, uv0 - stepSize * 3.230769).rgb) * .070270;
        gl_FragColor = vec4(sum,1.);
      }
    `);
    const bloomX = bloom(glowSeed.texture, 1, 0);
    const bloomY = bloom(glowHorizontal.texture, 0, 1);
    const optics = {
      depth: { value: buffer.depthTexture },
      nearFar: { value: new T.Vector2(camera.near, camera.far) }, focus: { value: 16 }
    };
    const depthOfField = `
      varying vec2 uv0;
      uniform sampler2D image, depth;
      uniform vec2 nearFar;
      uniform float focus;
      float reciprocalDepth(vec2 at) {
        float z = texture2D(depth, at).r;
        return mix(1. / nearFar.x, 1. / nearFar.y, z);
      }
      float circleOfConfusion(float inverseDistance) {
        float distance = 1. / inverseDistance;
        return min(4.6, max(0., distance - focus - .24) * 8.);
      }
    `;
    const blur = (image, x, y) => pass({
      ...optics, image: { value: image }, axis: direction(x,y), texel: { value: halfTexel }
    }, depthOfField + gaussian + `
      uniform vec2 axis, texel;
      void main() {
        float origin = reciprocalDepth(uv0);
        float radius = circleOfConfusion(origin) / (900. * texel.y);
        vec3 center = radiance(image, uv0);
        if (radius < .65) { gl_FragColor = vec4(center,1.); return; }
        float sigma = clamp(radius * .49, .52, 4.);
        vec3 sum = center;
        float weight = 1.;
        for (int i = -12; i <= 12; i++) {
          if (i == 0) continue;
          float offset = float(i);
          vec2 at = uv0 + axis * texel * offset;
          float delta = reciprocalDepth(at) - origin;
          float w = gaussian(offset, sigma) * mix(.30, 1., smoothstep(-.045,.0,delta));
          sum += radiance(image, at) * w;
          weight += w;
        }
        gl_FragColor = vec4(sum / weight, 1.);
      }
    `);
    const blurX = blur(buffer.texture, 1, 0);
    const blurY = blur(bokehHorizontal.texture, 0, 1);
    const lens = pass({
      ...optics, image: { value: buffer.texture }, glow: { value: glow.texture }, bokeh: { value: bokeh.texture },
      bloomStrength: { value: .10 }
    }, depthOfField + `
      uniform sampler2D glow, bokeh;
      uniform float bloomStrength;
      void main() {
        float softness = smoothstep(1.3, 4., circleOfConfusion(reciprocalDepth(uv0)));
        vec3 sharp = radiance(image, uv0);
        vec3 defocused = texture2D(bokeh, uv0).rgb;
        vec2 offAxis = (uv0 - .5) * vec2(1.08,.82);
        vec3 color = (mix(sharp, defocused, softness) + texture2D(glow, uv0).rgb * bloomStrength)
          * (1. - .58 * dot(offAxis,offAxis));
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }
    `, true);
    function renderPass(material, target) {
      quad.material = material;
      renderer.setRenderTarget(target);
      renderer.render(screen,passCamera);
    }
    return {
      resize() {
        renderer.getDrawingBufferSize(size);
        buffer.setSize(size.x,size.y);
        const w = Math.ceil(size.x / 2), h = Math.ceil(size.y / 2);
        for (const target of [bokehHorizontal, bokeh]) target.setSize(w,h);
        halfTexel.set(1 / w, 1 / h);
        const qw = Math.ceil(size.x / 4), qh = Math.ceil(size.y / 4);
        for (const target of [glowSeed, glowHorizontal, glow]) target.setSize(qw,qh);
        quarterTexel.set(1 / qw, 1 / qh);
      },
      render(scene, focus) {
        renderer.toneMapping = T.NoToneMapping;
        renderer.setRenderTarget(buffer);
        renderer.render(scene,camera);
        renderPass(bloomSeed, glowSeed);
        renderPass(bloomX, glowHorizontal);
        renderPass(bloomY, glow);
        optics.focus.value = focus;
        renderPass(blurX, bokehHorizontal);
        renderPass(blurY, bokeh);
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderPass(lens, null);
      }
    };
  };
})(window);
