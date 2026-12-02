import * as THREE from 'three';
import { allChunks, CELL_H, CHUNK, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z } from '../core/grid.js';
import { identity } from '../core/mat4.js';
import { allStyles, styleVersion } from '../core/style.js';
import { createLayout } from '../gen/layout.js';
import { MeshBuilder, parseColor } from '../gen/mesh.js';
import { seasonOf, weatherOf } from '../life/season.js';
import { coat } from '../style/coats.js';
import { GRADE, LOOK } from '../style/look.js';
import { PALETTE } from '../style/palette.js';
import { TERRAIN } from '../style/terrain.js';
import { SEASON_LOOK } from '../style/season.js';
import { CAMERA_FAR, CAMERA_NEAR, clampPose, easePose, frameOf, panPose, pixelsPerUnit, project, rayAt, samePose, zoomPose } from './camera.js';
import { gradeAt } from './grade.js';
import { qualityLevels } from './quality.js';
import { buildWithin, oldestFirst, REBUILD_BUDGET_MS, sameAnchors, sameKeys } from './rebuild-budget.js';
import { paperOf, seasonFrame, seasonGrade } from './season.js';
import { hazy } from './pool.js';
import { PoolMesh } from './poolmesh.js';
import { createPrecip } from './precip.js';
import { registriesFor } from './registries.js';
import { compositeFragment, paperFragment, screenVertex, skyFragment } from './shaders/composite.js';
import { packOutputs, unpackFragment, usesDirect3D } from './packed.js';
import { GROUND_MAP, heightFragment, heightVertex, shadeFragment } from './shaders/ground.js';
import { surfaceFragment, surfaceVertex } from './shaders/surface.js';
import { SLOT_AIR, SLOT_LIFTED, SLOT_WIDTH, SlotTable } from './slots.js';
import { buildTerrainColumns } from '../gen/terrain/terrain.gen.js';
import { createGroundMotion } from './ground-motion.js';
import { itemKind, meshInAir } from './item-kind.js';
import { eyeFrame } from './eyecam.js';
const GROUND_ITEMS = 4;
export { overrideRegistries, registriesFor } from './registries.js';
export const LIGHT = (()=>{
    const v = [
        0.35,
        1,
        0.6
    ];
    const len = Math.hypot(...v);
    return [
        v[0] / len,
        v[1] / len,
        v[2] / len
    ];
})();
const PAGE_STYLES = new Set([
    'look',
    'grade',
    'wind',
    'time',
    'season',
    'weather',
    'season-look'
]);
function geometryStyleKey() {
    return JSON.stringify(allStyles().filter((m)=>!PAGE_STYLES.has(m.name)).map((m)=>[
            m.name,
            m.values
        ]));
}
const Z_STEP = 1.5 * (2 / 2 ** 24);
const WIND_MARGIN = 8;
const WIND_TEXELS = 32;
const PAPER_Y = -3.2;
const srgbToLinear = (c)=>c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
function setSrgb(v, hex) {
    const [r, g, b] = parseColor(hex);
    v.set(r / 255, g / 255, b / 255);
}
function setLinear(v, hex) {
    const [r, g, b] = parseColor(hex);
    v.set(srgbToLinear(r / 255), srgbToLinear(g / 255), srgbToLinear(b / 255));
}
function looksLikePhone() {
    const g = globalThis;
    const coarse = g.matchMedia?.('(pointer: coarse)').matches ?? false;
    const small = Math.min(g.screen?.width ?? 4000, g.screen?.height ?? 4000) < 700;
    return coarse && small;
}
export function createTownView(canvas, opts = {}) {
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        depth: true,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: opts.preserveDrawingBuffer ?? false
    });
    const phone = looksLikePhone();
    const fixedQuality = opts.pixelRatio !== undefined || opts.ink === 'full' || opts.ink === 'half';
    const levels = fixedQuality ? (()=>{
        const pr = opts.pixelRatio ?? Math.min(globalThis.devicePixelRatio ?? 1, 2);
        const half = opts.ink === 'half';
        return [
            {
                pixelRatio: pr,
                superSample: half || pr >= 1.5 ? 1 : 2,
                halfInk: half
            }
        ];
    })() : qualityLevels(globalThis.devicePixelRatio ?? 1);
    let level = 0;
    let pixelRatio = levels[0].pixelRatio;
    let superSample = levels[0].superSample;
    let halfInk = levels[0].halfInk;
    renderer.setPixelRatio(pixelRatio);
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    renderer.info.autoReset = false;
    globalThis.__lcRenderer = renderer;
    let width = Math.max(1, canvas.clientWidth || canvas.width || 1);
    let height = Math.max(1, canvas.clientHeight || canvas.height || 1);
    const packed = opts.packed ?? usesDirect3D(renderer.getContext());
    const gpuName = (()=>{
        const gl = renderer.getContext();
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        return String((info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) ?? '');
    })();
    const townTarget = (w, h, depthType)=>{
        const out = new THREE.WebGLRenderTarget(w, h, {
            count: 2,
            type: THREE.UnsignedByteType,
            format: THREE.RGBAFormat,
            minFilter: THREE.NearestFilter,
            magFilter: THREE.NearestFilter,
            generateMipmaps: false,
            depthBuffer: !packed,
            stencilBuffer: false,
            colorSpace: THREE.NoColorSpace
        });
        const depth = new THREE.DepthTexture(w, h, depthType);
        out.textures[0].minFilter = out.textures[0].magFilter = THREE.LinearFilter;
        if (!packed) {
            out.depthTexture = depth;
            return {
                out,
                draw: out,
                depth
            };
        }
        const draw = new THREE.WebGLRenderTarget(w, h, {
            type: THREE.UnsignedShortType,
            format: THREE.RGBAIntegerFormat,
            internalFormat: 'RGBA16UI',
            minFilter: THREE.NearestFilter,
            magFilter: THREE.NearestFilter,
            generateMipmaps: false,
            depthBuffer: true,
            stencilBuffer: false,
            colorSpace: THREE.NoColorSpace
        });
        draw.depthTexture = depth;
        return {
            out,
            draw,
            depth
        };
    };
    const disposeTarget = (t)=>{
        t.depth.dispose();
        t.out.dispose();
        if (t.draw !== t.out) t.draw.dispose();
    };
    const town = townTarget(4, 4, THREE.UnsignedIntType);
    const sceneRT = town.out;
    const colorTex = sceneRT.textures[0];
    const idTex = sceneRT.textures[1];
    const townPass = (fragment)=>packed ? packOutputs(fragment) : fragment;
    const townFragment = townPass(surfaceFragment);
    let inkRT = null;
    const inkTarget = ()=>{
        if (inkRT) return inkRT;
        inkRT = new THREE.WebGLRenderTarget(4, 4, {
            type: THREE.UnsignedByteType,
            format: THREE.RGBAFormat,
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            depthBuffer: false,
            generateMipmaps: false,
            colorSpace: THREE.NoColorSpace
        });
        compositeUniforms.tInk.value = inkRT.texture;
        return inkRT;
    };
    const groundSize = phone || halfInk ? 512 : 1024;
    const heightRT = new THREE.WebGLRenderTarget(groundSize, groundSize, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: true,
        stencilBuffer: false,
        generateMipmaps: false
    });
    heightRT.depthTexture = new THREE.DepthTexture(groundSize, groundSize, THREE.UnsignedIntType);
    const shadeRT = new THREE.WebGLRenderTarget(groundSize / 2, groundSize / 2, {
        type: THREE.UnsignedByteType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        generateMipmaps: false,
        colorSpace: THREE.NoColorSpace
    });
    const slots = new SlotTable();
    let slotGeneration = -1;
    let slotTex = new THREE.DataTexture(slots.data, SLOT_WIDTH, slots.rows, THREE.RGBAFormat, THREE.FloatType);
    const windData = new Uint8Array(WIND_TEXELS * WIND_TEXELS * 4);
    const windTex = new THREE.DataTexture(windData, WIND_TEXELS, WIND_TEXELS, THREE.RGBAFormat, THREE.UnsignedByteType);
    windTex.minFilter = windTex.magFilter = THREE.LinearFilter;
    windTex.wrapS = windTex.wrapT = THREE.ClampToEdgeWrapping;
    const noiseData = new Uint8Array(32 * 32 * 32 * 4);
    for(let i = 0, h = 0x2545f491; i < noiseData.length; i++){
        h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d);
        h = Math.imul(h ^ h >>> 12, 0x297a2d39);
        noiseData[i] = (h ^ h >>> 15) & 255;
    }
    const noiseTex = new THREE.Data3DTexture(noiseData, 32, 32, 32);
    noiseTex.format = THREE.RGBAFormat;
    noiseTex.minFilter = noiseTex.magFilter = THREE.LinearFilter;
    noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = THREE.RepeatWrapping;
    noiseTex.unpackAlignment = 1;
    noiseTex.needsUpdate = true;
    const v3 = ()=>({
            value: new THREE.Vector3()
        });
    const surfaceUniforms = {
        uSlots: {
            value: slotTex
        },
        uWind: {
            value: windTex
        },
        uTime: {
            value: 0
        },
        uSway: {
            value: 0
        },
        uZStep: {
            value: Z_STEP
        },
        uZOrigin: v3(),
        uZAxis: v3(),
        uLight: {
            value: new THREE.Vector3(...LIGHT)
        },
        uPx: {
            value: 1
        },
        uCss: {
            value: 1
        },
        uCamRight: v3(),
        uCamUp: v3(),
        uPencil: {
            value: 1
        },
        uHatch: {
            value: 0
        },
        uHatchSpacing: {
            value: 5
        },
        uGlow: {
            value: 0
        },
        uInk: v3(),
        uSand: v3(),
        uDirt: v3(),
        uSea: v3(),
        uSeaDeep: v3(),
        uShallow: v3(),
        uFoam: v3(),
        uSeaKeep: {
            value: new THREE.Vector3(1, 1, 1)
        },
        uSeaY: {
            value: SEA_Y
        },
        uSlab: {
            value: TERRAIN.slabRadius
        },
        uWhite: v3(),
        uTimber: v3(),
        uLamp: v3(),
        uFlowerA: v3(),
        uFlowerB: v3(),
        uFlowerC: v3(),
        tHeight: {
            value: heightRT.depthTexture
        },
        tShade: {
            value: shadeRT.texture
        },
        uMap: {
            value: new THREE.Vector4(GROUND_MAP.x0, GROUND_MAP.z0, 1 / GROUND_MAP.size, GROUND_MAP.top)
        },
        uMapRange: {
            value: GROUND_MAP.range
        },
        uGround: {
            value: 0
        },
        uSlope: {
            value: 1.25
        },
        uCast: {
            value: 0.5
        },
        uSeasonOn: {
            value: 0
        },
        uBulbCss: {
            value: 1
        },
        uSeason: {
            value: new THREE.Vector4(0, 1, 0, 0)
        },
        uTrees: {
            value: new THREE.Vector4()
        },
        uSnow: {
            value: new THREE.Vector4()
        },
        uWet: {
            value: new THREE.Vector4()
        },
        uLeafRef: v3(),
        uGrassRef: v3(),
        uSpringGreen: v3(),
        uSpringMix: {
            value: 0
        },
        uAutumnGrass: v3(),
        uAutumnGrassMix: {
            value: 0
        },
        uLeafA: v3(),
        uLeafB: v3(),
        uLeafC: v3(),
        uLeafD: v3(),
        uFrost: v3(),
        uSnowCol: v3(),
        uSnowShade: v3(),
        uSnowEdge: {
            value: 0
        },
        uWetTint: v3(),
        uIce: v3(),
        uTwig: v3(),
        uBlossomA: v3(),
        uBlossomB: v3(),
        uFocal: {
            value: 1
        },
        uClip: {
            value: new THREE.Vector2(0.01, 100)
        },
        tDepth: {
            value: town.depth
        },
        uCanvas: {
            value: new THREE.Vector2(1, 1)
        },
        uTint: v3(),
        uLift: v3(),
        uStar: v3(),
        uMagic: v3(),
        uRed: v3()
    };
    const surfaceMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: surfaceVertex,
        fragmentShader: townFragment,
        uniforms: surfaceUniforms
    });
    const bareMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: {
            BARE: 1
        },
        vertexShader: surfaceVertex,
        fragmentShader: townFragment,
        uniforms: surfaceUniforms
    });
    const moverMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: {
            EDGECUT: 1
        },
        vertexShader: surfaceVertex,
        fragmentShader: townFragment,
        uniforms: surfaceUniforms
    });
    const capMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: {
            EDGECUT: 1,
            CAP: 1
        },
        vertexShader: surfaceVertex,
        fragmentShader: townFragment,
        uniforms: surfaceUniforms,
        side: THREE.BackSide
    });
    let bareOn = false;
    let groundBare = 0;
    const overlayMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: {
            OVERLAY: 1
        },
        vertexShader: surfaceVertex,
        fragmentShader: surfaceFragment,
        uniforms: surfaceUniforms,
        transparent: true,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
        depthTest: true,
        depthWrite: true
    });
    const heightMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: heightVertex,
        fragmentShader: heightFragment,
        uniforms: {
            uSlots: surfaceUniforms.uSlots,
            uMap: surfaceUniforms.uMap,
            uMapRange: surfaceUniforms.uMapRange,
            uBare: {
                value: 0
            }
        },
        side: THREE.DoubleSide,
        colorWrite: false
    });
    const toLight = Math.hypot(LIGHT[0], LIGHT[2]);
    const shadeMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: screenVertex,
        fragmentShader: shadeFragment,
        uniforms: {
            tHeight: surfaceUniforms.tHeight,
            uMap: surfaceUniforms.uMap,
            uMapRange: surfaceUniforms.uMapRange,
            uToLight: {
                value: new THREE.Vector2(LIGHT[0] / toLight, LIGHT[2] / toLight)
            }
        },
        depthTest: false,
        depthWrite: false
    });
    const ghostMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: {
            GHOST: 1
        },
        vertexShader: surfaceVertex,
        fragmentShader: surfaceFragment,
        uniforms: surfaceUniforms,
        blending: THREE.NoBlending
    });
    const paperUniforms = {
        uPaper: v3(),
        uInk: v3(),
        uEye: v3(),
        uRight: v3(),
        uUp: v3(),
        uForward: v3(),
        uSlab: {
            value: new THREE.Vector4(SIZE_X / 2, SIZE_Z / 2, SIZE_X / 2, SIZE_Z / 2)
        },
        uShadowY: {
            value: PAPER_Y
        },
        uShadow: {
            value: 0
        }
    };
    const paperMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: screenVertex,
        fragmentShader: townPass(paperFragment),
        uniforms: paperUniforms,
        depthTest: false,
        depthWrite: false
    });
    const compositeUniforms = {
        tColor: {
            value: colorTex
        },
        tId: {
            value: idTex
        },
        tDepth: {
            value: town.depth
        },
        tNoise: {
            value: noiseTex
        },
        tInk: {
            value: null
        },
        uOut: {
            value: new THREE.Vector2(1, 1)
        },
        uPR: {
            value: 1
        },
        uOrigin: {
            value: new THREE.Vector2()
        },
        uTime: {
            value: 0
        },
        uEye: v3(),
        uRight: v3(),
        uUp: v3(),
        uForward: v3(),
        uNear: {
            value: CAMERA_NEAR
        },
        uCss: {
            value: 1
        },
        uThick: {
            value: 1.5
        },
        uInner: {
            value: 1
        },
        uDepthRange: {
            value: CAMERA_FAR - CAMERA_NEAR
        },
        uDepthT: {
            value: 0.07
        },
        uWeights: v3(),
        uWobble: {
            value: 1
        },
        uBoil: {
            value: 0
        },
        uPaperAmt: {
            value: 1
        },
        uCoat: {
            value: new THREE.Vector4(0, 1, 1, 0)
        },
        uCoatTint: {
            value: new THREE.Vector3(1, 1, 1)
        },
        uCoatLow: {
            value: new THREE.Vector4(0, 0, 0, 0)
        },
        uCoatHigh: {
            value: new THREE.Vector4(1, 1, 1, 0)
        },
        uCoatInk: {
            value: new THREE.Vector4(0, 0, 0, 0)
        },
        uInk: v3(),
        uTint: v3(),
        uLift: v3(),
        uSat: {
            value: 1
        },
        uShadeTint: v3(),
        uLightView: v3(),
        uChroma: {
            value: 1
        },
        uContrast: {
            value: 1
        },
        uLampWarm: v3(),
        uStar: v3(),
        uGlow: {
            value: 0
        },
        uStars: {
            value: 0
        },
        uHalo: {
            value: 0
        },
        uFestive: {
            value: 0
        },
        uFog: {
            value: 0
        },
        uFogCol: v3(),
        uFogY: {
            value: SEA_Y
        },
        uFocal: {
            value: 1
        },
        uInkW: {
            value: new THREE.Vector4()
        },
        uInkPx: {
            value: new THREE.Vector2()
        },
        uMoon: {
            value: new THREE.Vector3(0.45, 0.42, -0.79).normalize()
        },
        uFlat: {
            value: 0
        }
    };
    const post = (defines)=>new THREE.RawShaderMaterial({
            glslVersion: THREE.GLSL3,
            defines,
            vertexShader: screenVertex,
            fragmentShader: compositeFragment,
            uniforms: compositeUniforms,
            depthTest: false,
            depthWrite: false
        });
    const compositeDefines = ()=>halfInk ? {
            INK_TEX: 1
        } : superSample > 1 ? {
            FINE_DEPTH: 1
        } : {};
    const compositeMaterial = post(compositeDefines());
    const inkUniforms = {
        ...compositeUniforms,
        uOut: {
            value: new THREE.Vector2(1, 1)
        },
        uPR: {
            value: 1
        }
    };
    const inkMaterial = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: {
            INK_ONLY: 1
        },
        vertexShader: screenVertex,
        fragmentShader: compositeFragment,
        uniforms: inkUniforms,
        depthTest: false,
        depthWrite: false
    });
    const precip = createPrecip({
        tHeight: surfaceUniforms.tHeight,
        tDepth: surfaceUniforms.tDepth,
        uMap: surfaceUniforms.uMap,
        uMapRange: surfaceUniforms.uMapRange,
        uZOrigin: surfaceUniforms.uZOrigin,
        uZAxis: surfaceUniforms.uZAxis,
        uCanvas: surfaceUniforms.uCanvas,
        uFocal: surfaceUniforms.uFocal,
        uClip: surfaceUniforms.uClip
    }, phone, pixelRatio);
    let ghostRT = null;
    const ghostUniforms = {
        ...compositeUniforms,
        tColor: {
            value: null
        },
        tId: {
            value: null
        },
        tDepth: {
            value: null
        }
    };
    const ghostComposite = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        defines: {
            GHOST: 1
        },
        vertexShader: screenVertex,
        fragmentShader: compositeFragment,
        uniforms: ghostUniforms,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor
    });
    const ghostTarget = ()=>{
        const w = Math.max(1, Math.round(width * pixelRatio)), h = Math.max(1, Math.round(height * pixelRatio));
        if (!ghostRT) {
            ghostRT = new THREE.WebGLRenderTarget(w, h, {
                count: 2,
                type: THREE.UnsignedByteType,
                format: THREE.RGBAFormat,
                minFilter: THREE.NearestFilter,
                magFilter: THREE.NearestFilter,
                generateMipmaps: false,
                depthBuffer: true,
                stencilBuffer: false,
                colorSpace: THREE.NoColorSpace
            });
            ghostRT.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
            ghostRT.textures[0].minFilter = ghostRT.textures[0].magFilter = THREE.LinearFilter;
            ghostUniforms.tColor.value = ghostRT.textures[0];
            ghostUniforms.tId.value = ghostRT.textures[1];
            ghostUniforms.tDepth.value = ghostRT.depthTexture;
        } else if (ghostRT.width !== w || ghostRT.height !== h) ghostRT.setSize(w, h);
        return ghostRT;
    };
    const skyUniforms = {
        uPaper: paperUniforms.uPaper,
        uInk: paperUniforms.uInk,
        uSeaWash: v3(),
        uEye: v3(),
        uRight: v3(),
        uUp: v3(),
        uForward: v3(),
        uSlab: paperUniforms.uSlab,
        uSeaY: {
            value: SEA_Y
        },
        uPxAngle: {
            value: 0.001
        },
        uFlat: {
            value: 0
        },
        uShadowY: paperUniforms.uShadowY,
        uShadow: paperUniforms.uShadow
    };
    let persp = null;
    const revz = renderer.extensions.has('EXT_clip_control');
    const EYE_Z_STEP = revz ? 3 * 2 ** -23 : Z_STEP;
    let eye = null;
    const eyeTarget = ()=>eye ??= townTarget(sceneRT.width, sceneRT.height, revz ? THREE.FloatType : THREE.UnsignedIntType);
    const perspMaterials = ()=>{
        if (persp) return persp;
        const twin = (m, uniforms, more = {})=>{
            const c = m.clone();
            c.uniforms = uniforms ?? m.uniforms;
            c.defines = {
                ...m.defines,
                PERSP: 1,
                ...revz ? {
                    REVZ: 1
                } : {},
                ...more
            };
            return c;
        };
        persp = {
            surface: twin(surfaceMaterial),
            bare: twin(bareMaterial),
            movers: twin(moverMaterial, undefined, {
                NEAR_FADE: 1
            }),
            cap: twin(capMaterial, undefined, {
                NEAR_FADE: 1
            }),
            overlay: twin(overlayMaterial),
            sky: new THREE.RawShaderMaterial({
                glslVersion: THREE.GLSL3,
                vertexShader: screenVertex,
                fragmentShader: townPass(skyFragment),
                uniforms: skyUniforms,
                depthTest: false,
                depthWrite: false
            }),
            composite: twin(compositeMaterial),
            ink: twin(inkMaterial, inkUniforms)
        };
        return persp;
    };
    let eyePose = null;
    let eyeReady = null;
    let ghostPrepared = false;
    let lens = null;
    let wearing = 'orbit';
    const perspCamera = new THREE.PerspectiveCamera(60, 1, 0.01, 100);
    perspCamera.matrixAutoUpdate = false;
    const screenGeometry = new THREE.BufferGeometry();
    screenGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
        -1,
        -1,
        0,
        3,
        -1,
        0,
        -1,
        3,
        0
    ]), 3));
    const screenMesh = (material)=>{
        const m = new THREE.Mesh(screenGeometry, material);
        m.frustumCulled = false;
        return m;
    };
    const scene = new THREE.Scene();
    const overlayScene = new THREE.Scene();
    const paperMesh = screenMesh(paperMaterial);
    paperMesh.renderOrder = -1;
    scene.add(paperMesh);
    const postScene = new THREE.Scene();
    const postMesh = screenMesh(compositeMaterial);
    postScene.add(postMesh);
    const inkMesh = screenMesh(inkMaterial);
    const inkScene = new THREE.Scene().add(inkMesh);
    const shadeScene = new THREE.Scene().add(screenMesh(shadeMaterial));
    const unpackUniforms = {
        tPacked: {
            value: town.draw.texture
        }
    };
    const unpackMaterial = packed ? new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: screenVertex,
        fragmentShader: unpackFragment,
        uniforms: unpackUniforms,
        depthTest: false,
        depthWrite: false
    }) : null;
    const unpackScene = unpackMaterial ? new THREE.Scene().add(screenMesh(unpackMaterial)) : null;
    const mapCamera = new THREE.OrthographicCamera(-40, 40, 40, -40, 1, 120);
    mapCamera.position.set(SIZE_X / 2, 80, SIZE_Z / 2);
    mapCamera.up.set(0, 0, -1);
    mapCamera.lookAt(SIZE_X / 2, 0, SIZE_Z / 2);
    mapCamera.updateMatrixWorld(true);
    let groundStale = true;
    let groundAge = 0;
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, CAMERA_NEAR, CAMERA_FAR);
    camera.matrixAutoUpdate = false;
    const chunkPools = new Map();
    const addPool = (cull, material = surfaceMaterial)=>{
        const p = new PoolMesh(material, overlayMaterial, cull);
        scene.add(p.mesh);
        overlayScene.add(p.overlay);
        return p;
    };
    for (const c of allChunks())chunkPools.set(`${c.cx}:${c.cz}`, addPool(true));
    const dynamic = addPool(false);
    const movers = addPool(false, moverMaterial);
    const haze = addPool(false, moverMaterial);
    const moverPools = [
        movers,
        haze
    ];
    const moverCaps = moverPools.map((p)=>{
        const caps = p.addView(capMaterial);
        caps.renderOrder = 1;
        scene.add(caps);
        return caps;
    });
    const putMover = (key, hash, mesh, slot)=>{
        const [to, other] = hazy(mesh) ? [
            haze,
            movers
        ] : [
            movers,
            haze
        ];
        other.pool.remove(key);
        to.pool.put(key, hash, mesh, slot);
    };
    const removeMover = (key)=>{
        for (const p of moverPools)p.pool.remove(key);
    };
    const removeItem = (id, it)=>{
        if (it.mover) removeMover(`i:${id}`);
        else dynamic.pool.remove(`i:${id}`);
    };
    const ghostScene = new THREE.Scene().add(dynamic.addView(ghostMaterial));
    const ghostPostScene = new THREE.Scene().add(screenMesh(ghostComposite));
    const allPools = [
        ...chunkPools.values(),
        dynamic,
        ...moverPools
    ];
    globalThis.__lcMovers = movers.pool;
    const chunkKeyOf = (x, z)=>`${Math.floor(x / CHUNK)}:${Math.floor(z / CHUNK)}`;
    const groundMotion = createGroundMotion(dynamic.pool, slots, (cols, plan)=>buildTerrainColumns(cols, plan).build());
    const structures = new Map();
    const layers = new Map();
    const items = new Map();
    const partOutputs = new Map();
    const spawnOutputs = new Map();
    let shape = null;
    let dressing = null;
    let layout = null;
    const anchorFrames = new Map();
    let registries = null;
    let seenStyle = styleVersion();
    let seenStyleKey = geometryStyleKey();
    let rebuildMs = 0;
    const spent = {
        generators: 0,
        layers: 0,
        parts: 0,
        view: 0,
        structures: 0,
        vertices: 0
    };
    let lastSpent = {
        ...spent
    };
    const beginRebuild = ()=>{
        spent.generators = spent.layers = spent.parts = spent.structures = spent.vertices = 0;
        return performance.now();
    };
    const endRebuild = (t0)=>{
        rebuildMs = performance.now() - t0;
        spent.view = Math.max(0, rebuildMs - spent.generators - spent.layers - spent.parts);
        lastSpent = {
            ...spent
        };
    };
    let pending = new Set();
    let busy = false;
    const unseen = new Map();
    let spawnCounter = 0;
    let ghostKeys = [];
    let ghostSlots = [];
    const aspect = ()=>width / height;
    let goal = clampPose({
        yaw: 45,
        pitch: 35,
        zoom: 1.6,
        target: [
            SIZE_X / 2,
            1,
            SIZE_Z / 2
        ]
    }, aspect());
    let shown = goal;
    let frame = frameOf(shown, width, height);
    let lastSeconds = null;
    const applyCamera = ()=>{
        frame = frameOf(shown, width, height);
        camera.left = -frame.halfW;
        camera.right = frame.halfW;
        camera.top = frame.halfH;
        camera.bottom = -frame.halfH;
        camera.updateProjectionMatrix();
        const { right: r, up: u, forward: f, eye: e } = frame;
        camera.matrix.set(r[0], u[0], -f[0], e[0], r[1], u[1], -f[1], e[1], r[2], u[2], -f[2], e[2], 0, 0, 0, 1);
        camera.matrixWorldNeedsUpdate = true;
        camera.updateMatrixWorld(true);
    };
    const applyEyeCamera = ()=>{
        if (!eyePose) {
            lens = null;
            return;
        }
        const f = lens = eyeFrame(eyePose, width, height);
        perspCamera.fov = Math.atan(f.tanY) * 2 * 180 / Math.PI;
        perspCamera.aspect = width / height;
        perspCamera.near = f.near;
        perspCamera.far = f.far;
        perspCamera.updateProjectionMatrix();
        const { right: r, up: u, forward: fw, eye: e } = f;
        perspCamera.matrix.set(r[0], u[0], -fw[0], e[0], r[1], u[1], -fw[1], e[1], r[2], u[2], -fw[2], e[2], 0, 0, 0, 1);
        perspCamera.matrixWorldNeedsUpdate = true;
        perspCamera.updateMatrixWorld(true);
    };
    const dress = ()=>{
        const m = wearing === 'fly' ? perspMaterials() : null;
        for (const p of allPools){
            p.mesh.material = p === movers || p === haze ? m?.movers ?? moverMaterial : bareOn ? m?.bare ?? bareMaterial : m?.surface ?? surfaceMaterial;
            p.overlay.material = m?.overlay ?? overlayMaterial;
        }
        for (const c of moverCaps)c.material = m?.cap ?? capMaterial;
        paperMesh.material = m?.sky ?? paperMaterial;
        postMesh.material = m?.composite ?? compositeMaterial;
        inkMesh.material = m?.ink ?? inkMaterial;
        precip.perspective(m ? {
            PERSP: 1,
            ...revz ? {
                REVZ: 1
            } : {}
        } : null);
    };
    const wear = (mode)=>{
        if (wearing === mode) return;
        wearing = mode;
        dress();
        const rt = mode === 'fly' ? eyeTarget() : town;
        compositeUniforms.tColor.value = rt.out.textures[0];
        compositeUniforms.tId.value = rt.out.textures[1];
        compositeUniforms.tDepth.value = rt.depth;
        surfaceUniforms.tDepth.value = rt.depth;
    };
    const resizeTargets = ()=>{
        const w = Math.max(1, Math.round(width * pixelRatio));
        const h = Math.max(1, Math.round(height * pixelRatio));
        const sw = Math.max(1, Math.round(w * superSample)), sh = Math.max(1, Math.round(h * superSample));
        for (const t of eye ? [
            town,
            eye
        ] : [
            town
        ]){
            t.out.setSize(sw, sh);
            if (t.draw !== t.out) t.draw.setSize(sw, sh);
        }
        if (halfInk) inkTarget().setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
    };
    const applyQuality = (q)=>{
        const shader = q.halfInk !== halfInk || q.superSample > 1 !== superSample > 1;
        pixelRatio = q.pixelRatio;
        superSample = q.superSample;
        halfInk = q.halfInk;
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
        resizeTargets();
        if (shader) {
            compositeMaterial.defines = compositeDefines();
            compositeMaterial.needsUpdate = true;
            if (persp) {
                persp.composite.defines = {
                    ...compositeMaterial.defines,
                    PERSP: 1,
                    ...revz ? {
                        REVZ: 1
                    } : {}
                };
                persp.composite.needsUpdate = true;
            }
        }
    };
    const dropAll = ()=>{
        groundMotion.clear();
        for (const p of chunkPools.values())p.pool.clear();
        for (const d of structures.values()){
            d.alive = false;
            slots.release(d.slot);
        }
        structures.clear();
        layers.clear();
        partOutputs.clear();
        spawnOutputs.clear();
        for (const [id, it] of items){
            removeItem(id, it);
            slots.release(it.slot);
        }
        items.clear();
        unseen.clear();
        anchorFrames.clear();
        layout = null;
    };
    const invalidate = ()=>{
        for (const d of structures.values())d.hash = NaN;
        for (const d of layers.values())d.hash = NaN;
        for (const it of items.values())it.hash = NaN;
        partOutputs.clear();
        spawnOutputs.clear();
    };
    const styleChanged = ()=>{
        if (styleVersion() === seenStyle) return false;
        seenStyle = styleVersion();
        const key = geometryStyleKey();
        if (key === seenStyleKey) return false;
        seenStyleKey = key;
        return true;
    };
    const structureChunk = (s)=>{
        const c = s.cells[0] ?? s.edges[0] >> 1;
        return chunkKeyOf(keyX(c), keyZ(c));
    };
    const buildStructure = (s, next)=>{
        const { generators, parts } = registries;
        const old = structures.get(s.id);
        const t = performance.now();
        const out = generators.build(s, next, parts);
        spent.generators += performance.now() - t;
        spent.structures++;
        spent.vertices += out.mesh.position.length / 3;
        const chunk = structureChunk(s);
        if (old && old.chunk !== chunk) chunkPools.get(old.chunk).pool.remove(`s:${s.id}`);
        chunkPools.get(chunk).pool.put(`s:${s.id}`, s.hash, out.mesh, old?.slot ?? 0);
        const moved = !old || !sameAnchors(old.anchors, out.anchors);
        setAnchors(old?.anchors, out.anchors);
        if (old) {
            old.hash = s.hash;
            old.chunk = chunk;
            old.anchors = out.anchors;
            old.cells = s.cells;
            old.edges = s.edges;
        } else {
            structures.set(s.id, {
                hash: s.hash,
                chunk,
                anchors: out.anchors,
                cells: s.cells,
                edges: s.edges,
                slot: 0,
                lifts: 0,
                alive: true
            });
        }
        return moved;
    };
    const syncShape = (next, spread = false, budget = true)=>{
        const reg = registriesFor(next);
        if (!registries || reg.generators !== registries.generators || reg.parts !== registries.parts) {
            dropAll();
            registries = reg;
        }
        if (styleChanged()) {
            invalidate();
            spread = false;
        }
        const { generators, parts } = reg;
        for (const [id, d] of structures){
            if (next.structures.has(id)) continue;
            chunkPools.get(d.chunk).pool.remove(`s:${id}`);
            d.alive = false;
            slots.release(d.slot);
            setAnchors(d.anchors, {});
            structures.delete(id);
        }
        const changed = new Map();
        for (const s of next.structures.values()){
            const old = structures.get(s.id);
            if (old && old.hash === s.hash) continue;
            const may = spread === true || spread === 'waiting' && pending.has(s.id);
            if (may && old && sameKeys(old.cells, s.cells) && sameKeys(old.edges, s.edges)) changed.set(s.id, s);
            else buildStructure(s, next);
        }
        const queue = oldestFirst(pending, [
            ...changed.keys()
        ]);
        pending = new Set(spread === true && budget ? buildWithin(queue, (id)=>buildStructure(changed.get(id), next), REBUILD_BUDGET_MS) : queue);
        for (const layer of generators.layers()){
            for (const chunk of allChunks()){
                const k = `${chunk.cx}:${chunk.cz}`;
                const id = `l:${layer.layer}:${k}`;
                const t = performance.now();
                const hash = layer.hash(chunk, next);
                const old = layers.get(id);
                const out = old && old.hash === hash ? null : layer.build(chunk, next, parts);
                spent.layers += performance.now() - t;
                if (!out) continue;
                spent.vertices += out.mesh.position.length / 3;
                chunkPools.get(k).pool.put(id, hash, out.mesh, 0);
                setAnchors(old?.anchors, out.anchors);
                layers.set(id, {
                    hash,
                    anchors: out.anchors
                });
            }
        }
    };
    const propOutput = (item, category, span)=>{
        const k = `${category}:${item.id}:${item.hash}:${span.toFixed(3)}`;
        let out = partOutputs.get(k);
        if (!out) {
            const env = {
                plan: shape,
                span
            };
            const t = performance.now();
            out = category === 'prop' ? registries.parts.prop(item, env) : registries.parts.actor(item, env);
            spent.parts += performance.now() - t;
            partOutputs.set(k, out);
        }
        return out;
    };
    const rebuildLayout = ()=>{
        layout = null;
    };
    const getLayout = ()=>{
        if (!layout && shape) layout = createLayout({
            shape,
            dressing,
            anchors: anchorFrames,
            propOutput: (p, span)=>propOutput(p, 'prop', span)
        });
        return layout;
    };
    const setAnchors = (old, next)=>{
        if (old) for(const id in old)anchorFrames.delete(id);
        for(const id in next)anchorFrames.set(id, next[id]);
    };
    const capSlots = new Set();
    const makeHandle = (slot, base, release)=>({
            get base () {
                return base();
            },
            setMatrix (m) {
                const s = slot();
                if (s > 0) slots.setMatrix(s, m);
            },
            setVisible (v) {
                const s = slot();
                if (s > 0) slots.setVisible(s, v);
            },
            setParams (a, b, c, d) {
                const s = slot();
                if (s > 0) slots.setParams(s, a, b, c, d);
                if (s > 0 && d !== undefined && d < -1.5) capSlots.add(s);
                else capSlots.delete(s);
            },
            release () {
                capSlots.delete(slot());
                release();
            }
        });
    const noRelease = ()=>{};
    const itemHandle = (id, entry)=>makeHandle(()=>items.get(id) === entry ? entry.slot : 0, ()=>entry.base, noRelease);
    const drawItem = (it, item, span)=>{
        const mesh = propOutput(item, it.mover ? 'actor' : 'prop', span).mesh;
        if (it.mover) putMover(`i:${item.id}`, it.hash, mesh, it.slot);
        else dynamic.pool.put(`i:${item.id}`, it.hash, mesh, it.slot);
        slots.setKind(it.slot, itemKind(item.type, mesh));
        it.drawn = true;
    };
    const drawSeen = ()=>{
        for (const [id, { item, span }] of unseen){
            const it = items.get(id);
            if (it && !slots.isVisible(it.slot)) continue;
            unseen.delete(id);
            if (it) drawItem(it, item, span);
        }
    };
    const syncDressing = (next, onlyMoved = false)=>{
        const seen = new Set();
        const live = new Set();
        const where = getLayout();
        const visit = (item, category)=>{
            seen.add(item.id);
            const placed = where.item(item.id);
            const span = placed?.span ?? 0;
            const base = placed?.frame ?? identity();
            live.add(`${category}:${item.id}:${item.hash}:${span.toFixed(3)}`);
            let it = items.get(item.id);
            if (!it) {
                const mover = category === 'actor';
                const slot = slots.alloc(mover);
                const entry = {
                    hash: NaN,
                    drawn: false,
                    mover,
                    slot,
                    base,
                    handle: null
                };
                entry.handle = itemHandle(item.id, entry);
                items.set(item.id, it = entry);
            }
            const hash = item.hash * 31 + Math.round(span * 1000);
            const same = it.hash === hash && sameKeys(it.base, base);
            if (it.hash !== hash) {
                it.hash = hash;
                if (it.drawn) drawItem(it, item, span);
                else unseen.set(item.id, {
                    item,
                    span
                });
            }
            it.base = base;
            if (onlyMoved && same) return;
            slots.setMatrix(it.slot, base);
            slots.setVisible(it.slot, placed !== null || item.at === null);
        };
        for (const p of next.props)visit(p, 'prop');
        for (const a of next.actors)visit(a, 'actor');
        for (const [id, it] of items){
            if (seen.has(id)) continue;
            removeItem(id, it);
            slots.release(it.slot);
            items.delete(id);
            unseen.delete(id);
        }
        for (const k of partOutputs.keys())if (!live.has(k)) partOutputs.delete(k);
    };
    const spawnMesh = (data, at)=>{
        const key = `x:${spawnCounter++}`;
        let slot = slots.alloc(true);
        if (meshInAir(data)) slots.setKind(slot, SLOT_AIR);
        slots.setMatrix(slot, at);
        putMover(key, 0, data, slot);
        return makeHandle(()=>slot, ()=>at, ()=>{
            if (slot === 0) return;
            removeMover(key);
            slots.release(slot);
            slot = 0;
        });
    };
    const stage = {
        instance (itemId) {
            return items.get(itemId)?.handle ?? null;
        },
        spawn (part, at) {
            if (!shape || !registries) throw new Error('stage.spawn: no town yet');
            const k = JSON.stringify(part);
            let out = spawnOutputs.get(k);
            if (!out) {
                const fake = {
                    id: `spawn:${k}`,
                    at: null,
                    rule: 'spawn',
                    hash: 0,
                    variant: part.variant,
                    params: part.params
                };
                out = 'prop' in part ? registries.parts.prop({
                    ...fake,
                    type: part.prop,
                    at: {
                        cell: 0,
                        pos: 'c'
                    }
                }, {
                    plan: shape
                }) : registries.parts.actor({
                    ...fake,
                    type: part.actor
                }, {
                    plan: shape
                });
                spawnOutputs.set(k, out);
            }
            return spawnMesh(out.mesh, at);
        },
        spawnMesh,
        liftStructure (id) {
            const d = structures.get(id);
            if (!d) return null;
            const entryOf = ()=>chunkPools.get(d.chunk).pool.entries.get(`s:${id}`);
            if (d.slot === 0) {
                d.slot = slots.alloc();
                slots.setKind(d.slot, SLOT_LIFTED);
                const e = entryOf();
                if (e) chunkPools.get(d.chunk).pool.setSlot(e, d.slot);
            }
            d.lifts++;
            let held = true;
            const base = identity();
            return makeHandle(()=>held && d.alive ? d.slot : 0, ()=>base, ()=>{
                if (!held) return;
                held = false;
                if (!d.alive || --d.lifts > 0) return;
                const e = entryOf();
                if (e) chunkPools.get(d.chunk).pool.setSlot(e, 0);
                slots.release(d.slot);
                d.slot = 0;
            });
        },
        socket (id) {
            return getLayout()?.socket(id) ?? null;
        }
    };
    const clearGhost = ()=>{
        for (const k of ghostKeys)dynamic.pool.remove(k);
        for (const s of ghostSlots)slots.release(s);
        ghostKeys = [];
        ghostSlots = [];
    };
    const ghostSlot = (kind)=>{
        const s = slots.alloc(true);
        slots.setParams(s, -1, 0, kind, 0);
        ghostSlots.push(s);
        return s;
    };
    const cellBox = (b, c, grow)=>{
        const x = keyX(c), y = keyY(c) * CELL_H, z = keyZ(c);
        b.box([
            x - grow,
            y - grow,
            z - grow
        ], [
            x + 1 + grow,
            y + CELL_H + grow,
            z + 1 + grow
        ]);
    };
    const refreshColors = ()=>{
        const u = surfaceUniforms;
        setLinear(u.uInk.value, PALETTE.ink);
        setLinear(u.uSand.value, PALETTE.sand);
        setLinear(u.uDirt.value, PALETTE.dirt);
        setLinear(u.uSea.value, PALETTE.sea);
        setLinear(u.uSeaDeep.value, PALETTE.seaDeep);
        setLinear(u.uShallow.value, PALETTE.shallow);
        setLinear(u.uFoam.value, PALETTE.foam);
        setLinear(u.uWhite.value, PALETTE.white);
        setLinear(u.uTimber.value, PALETTE.trunk);
        setLinear(u.uLamp.value, GRADE.lamp);
        setLinear(u.uFlowerA.value, PALETTE.white);
        setLinear(u.uFlowerB.value, PALETTE.yellow);
        setLinear(u.uFlowerC.value, PALETTE.pink);
        setSrgb(u.uStar.value, GRADE.star);
        setSrgb(u.uMagic.value, PALETTE.magic);
        setSrgb(u.uRed.value, PALETTE.red);
        setSrgb(paperUniforms.uPaper.value, PALETTE.paper);
        setLinear(u.uLeafRef.value, PALETTE.leaf);
        setLinear(u.uGrassRef.value, PALETTE.grass);
        setLinear(u.uSpringGreen.value, SEASON_LOOK.springGreen);
        setLinear(u.uAutumnGrass.value, SEASON_LOOK.autumnGrass);
        setLinear(u.uLeafA.value, SEASON_LOOK.leafYellow);
        setLinear(u.uLeafB.value, SEASON_LOOK.leafOrange);
        setLinear(u.uLeafC.value, SEASON_LOOK.leafRusset);
        setLinear(u.uLeafD.value, SEASON_LOOK.leafBrown);
        setLinear(u.uFrost.value, SEASON_LOOK.frost);
        setLinear(u.uSnowCol.value, SEASON_LOOK.snow);
        setLinear(u.uSnowShade.value, SEASON_LOOK.snowShade);
        setLinear(u.uWetTint.value, SEASON_LOOK.wet);
        setLinear(u.uIce.value, SEASON_LOOK.ice);
        setLinear(u.uTwig.value, SEASON_LOOK.twig);
        setLinear(u.uBlossomA.value, PALETTE.white);
        setLinear(u.uBlossomB.value, PALETTE.pink);
        u.uSpringMix.value = SEASON_LOOK.springMix;
        u.uAutumnGrassMix.value = SEASON_LOOK.autumnGrassMix;
        u.uSnowEdge.value = SEASON_LOOK.snowEdge;
        setSrgb(compositeUniforms.uLampWarm.value, GRADE.lampWarm);
        setSrgb(compositeUniforms.uStar.value, GRADE.star);
    };
    let colorsAt = -1;
    const updateWind = (signals)=>{
        const size = SIZE_X + WIND_MARGIN * 2;
        for(let j = 0; j < WIND_TEXELS; j++){
            for(let i = 0; i < WIND_TEXELS; i++){
                const w = signals.wind((i + 0.5) / WIND_TEXELS * size - WIND_MARGIN, (j + 0.5) / WIND_TEXELS * size - WIND_MARGIN);
                const k = (j * WIND_TEXELS + i) * 4;
                windData[k] = Math.round(Math.min(1, Math.max(0, w.dirX * w.strength / 2.5 + 0.5)) * 255);
                windData[k + 1] = Math.round(Math.min(1, Math.max(0, w.dirZ * w.strength / 2.5 + 0.5)) * 255);
                windData[k + 3] = 255;
            }
        }
        windTex.needsUpdate = true;
    };
    applyCamera();
    resizeTargets();
    renderer.setSize(width, height, false);
    let starting = packed ? new Set() : null;
    const buildsAhead = !packed || renderer.extensions.has('KHR_parallel_shader_compile');
    let startFence = null;
    const compile = (...materials)=>{
        const all = new THREE.Scene();
        for (const m of materials)all.add(screenMesh(m));
        renderer.compile(all, camera);
        if (starting) for (const m of materials)starting.add(m);
    };
    compile(surfaceMaterial, moverMaterial, overlayMaterial, shadeMaterial, heightMaterial, paperMaterial, ...unpackMaterial ? [
        unpackMaterial
    ] : []);
    queueMicrotask(()=>compile(compositeMaterial, ...halfInk ? [
            inkMaterial
        ] : []));
    const shadersReady = ()=>{
        if (!starting) return true;
        const gl = renderer.getContext();
        const known = renderer.properties;
        for (const m of starting){
            const program = known.get(m).currentProgram;
            if (program && !program.isReady()) return false;
        }
        if (!renderer.extensions.has('KHR_parallel_shader_compile')) {
            if (!startFence) {
                startFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
                gl.flush();
            }
            if (startFence && gl.clientWaitSync(startFence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
            if (startFence) gl.deleteSync(startFence);
            startFence = null;
        }
        starting = null;
        if (buildsAhead) queueMicrotask(()=>void view.prepareEye?.());
        return true;
    };
    let drawCalls = 0;
    let triangles = 0;
    const view = {
        canvas,
        stage,
        setTown (nextShape, nextDressing, opts) {
            const first = !busy;
            busy = true;
            const t0 = beginRebuild();
            groundMotion.changed(shape, nextShape, lastSeconds ?? 0);
            shape = nextShape;
            syncShape(nextShape, opts?.spread, first);
            if (nextDressing) dressing = nextDressing;
            rebuildLayout();
            if (nextDressing) syncDressing(nextDressing);
            endRebuild(t0);
        },
        setDressing (nextDressing) {
            if (!shape) throw new Error('setDressing before setTown');
            busy = true;
            const t0 = beginRebuild();
            dressing = nextDressing;
            rebuildLayout();
            syncDressing(nextDressing);
            endRebuild(t0);
        },
        drawSeen () {
            if (unseen.size === 0) return;
            const t0 = performance.now();
            drawSeen();
            rebuildMs += performance.now() - t0;
            lastSpent = {
                ...spent
            };
        },
        setGhost (ghost) {
            clearGhost();
            if (!ghost) return;
            const reg = registriesFor(ghost.plan);
            let n = 0;
            const add = (mesh, slot)=>{
                if (mesh.position.length === 0) return;
                const k = `g:${n++}`;
                dynamic.pool.put(k, 0, mesh, slot);
                ghostKeys.push(k);
            };
            if (ghost.show.length > 0) {
                const slot = ghostSlot(0);
                for (const id of ghost.show){
                    const s = ghost.plan.structures.get(id);
                    if (s) add(reg.generators.build(s, ghost.plan, reg.parts).mesh, slot);
                }
            }
            if (shape && ghost.plan.terrain !== shape.terrain) {
                const a = shape.terrain.height, h = ghost.plan.terrain.height;
                const cols = [];
                const wet = new MeshBuilder({
                    ink: 'ghost'
                }).setColor(PALETTE.sea);
                for(let i = 0; i < a.length; i++){
                    if (a[i] === h[i]) continue;
                    cols.push(i);
                    if (h[i] === 0) {
                        const x = i % SIZE_X, z = i / SIZE_X | 0;
                        wet.box([
                            x + 0.04,
                            SEA_Y - 0.06,
                            z + 0.04
                        ], [
                            x + 0.96,
                            SEA_Y,
                            z + 0.96
                        ]);
                    }
                }
                if (cols.length > 0 && cols.length <= 64) {
                    const slot = ghostSlot(0);
                    add(buildTerrainColumns(cols, ghost.plan, 'ghost').build(), slot);
                    add(wet.build(), slot);
                }
            }
            if (ghost.shimmer && ghost.shimmer.length > 0) {
                const b = new MeshBuilder({
                    ink: 'ghost'
                });
                for (const c of ghost.shimmer)cellBox(b, c, 0.03);
                add(b.build(), ghostSlot(1));
            }
            if (ghost.refuse !== undefined) {
                const b = new MeshBuilder({
                    ink: 'ghost'
                });
                const c = ghost.refuse;
                const x = keyX(c), y = keyY(c) * CELL_H, z = keyZ(c), t = 0.035;
                for (const [dx, dz] of [
                    [
                        0,
                        0
                    ],
                    [
                        1,
                        0
                    ],
                    [
                        0,
                        1
                    ],
                    [
                        1,
                        1
                    ]
                ])b.box([
                    x + dx - t,
                    y,
                    z + dz - t
                ], [
                    x + dx + t,
                    y + CELL_H,
                    z + dz + t
                ]);
                for (const dy of [
                    0,
                    CELL_H
                ]){
                    for (const d of [
                        0,
                        1
                    ]){
                        b.box([
                            x,
                            y + dy - t,
                            z + d - t
                        ], [
                            x + 1,
                            y + dy + t,
                            z + d + t
                        ]);
                        b.box([
                            x + d - t,
                            y + dy - t,
                            z
                        ], [
                            x + d + t,
                            y + dy + t,
                            z + 1
                        ]);
                    }
                }
                add(b.build(), ghostSlot(2));
            }
        },
        getCamera: ()=>({
                ...goal,
                target: [
                    ...goal.target
                ]
            }),
        setCamera (p) {
            goal = clampPose({
                yaw: p.yaw ?? goal.yaw,
                pitch: p.pitch ?? goal.pitch,
                zoom: p.zoom ?? goal.zoom,
                target: p.target ? [
                    p.target[0],
                    p.target[1],
                    p.target[2]
                ] : goal.target
            }, aspect());
            shown = goal;
            applyCamera();
        },
        orbit (dYaw, dPitch) {
            goal = clampPose({
                ...goal,
                yaw: goal.yaw + dYaw,
                pitch: goal.pitch + dPitch
            }, aspect());
        },
        pan (dx, dy) {
            goal = panPose(goal, dx, dy, width, height);
        },
        zoomBy (factor, x, y) {
            goal = zoomPose(goal, factor, width, height, x, y);
        },
        screenToRay (x, y) {
            return rayAt(frame, x, y, width, height);
        },
        worldToScreen (p) {
            return project(frame, p, width, height);
        },
        resize (w, h) {
            width = Math.max(1, w);
            height = Math.max(1, h);
            renderer.setSize(width, height, false);
            resizeTargets();
            goal = clampPose(goal, aspect());
            shown = clampPose(shown, aspect());
            applyCamera();
            applyEyeCamera();
        },
        setEyeCamera (pose) {
            eyePose = pose ? {
                eye: [
                    pose.eye[0],
                    pose.eye[1],
                    pose.eye[2]
                ],
                yaw: pose.yaw,
                pitch: pose.pitch,
                fov: pose.fov
            } : null;
            applyEyeCamera();
        },
        prepareEye () {
            if (eyeReady || lens) return eyeReady ?? Promise.resolve();
            eyeTarget();
            wearing = 'fly';
            dress();
            const was = renderer.getRenderTarget();
            renderer.setRenderTarget(eyeTarget().draw);
            const compiling = [
                renderer.compileAsync(scene, perspCamera)
            ];
            renderer.setRenderTarget(null);
            compiling.push(renderer.compileAsync(postScene, postCamera), renderer.compileAsync(overlayScene, perspCamera));
            if (halfInk) {
                renderer.setRenderTarget(inkTarget());
                compiling.push(renderer.compileAsync(inkScene, postCamera));
            }
            eyeReady = Promise.allSettled(compiling).then(()=>undefined);
            renderer.setRenderTarget(was);
            wearing = 'orbit';
            dress();
            renderer.setRenderTarget(eyeTarget().draw);
            renderer.clear(true, true, false);
            if (packed) {
                renderer.setRenderTarget(eyeTarget().out);
                renderer.clear(true, false, false);
            }
            renderer.setRenderTarget(was);
            return eyeReady;
        },
        prepareGhost () {
            if (ghostPrepared) return;
            ghostPrepared = true;
            const probe = new THREE.Mesh(new THREE.BufferGeometry(), ghostMaterial);
            probe.frustumCulled = false;
            void renderer.compileAsync(new THREE.Scene().add(probe), camera).then(()=>probe.geometry.dispose(), ()=>probe.geometry.dispose());
            void renderer.compileAsync(ghostPostScene, postCamera).catch(()=>undefined);
            void renderer.compileAsync(precip.scene, camera).catch(()=>undefined);
            void renderer.compileAsync(new THREE.Scene().add(screenMesh(capMaterial), ...buildsAhead ? [
                screenMesh(bareMaterial)
            ] : []), camera).catch(()=>undefined);
        },
        gpu () {
            return gpuName;
        },
        quality () {
            return {
                level,
                levels: levels.map((q)=>({
                        ...q
                    }))
            };
        },
        setQuality (next) {
            const to = Math.max(0, Math.min(levels.length - 1, Math.round(next)));
            if (to === level) return;
            level = to;
            applyQuality(levels[to]);
        },
        getEyeCamera () {
            return eyePose ? {
                ...eyePose,
                eye: [
                    eyePose.eye[0],
                    eyePose.eye[1],
                    eyePose.eye[2]
                ]
            } : null;
        },
        buildsAhead () {
            return buildsAhead;
        },
        started () {
            return starting === null;
        },
        render (signals) {
            if (!shadersReady()) return;
            if (shape && styleVersion() !== seenStyle) {
                const t0 = beginRebuild();
                syncShape(shape);
                rebuildLayout();
                if (dressing) syncDressing(dressing);
                endRebuild(t0);
            }
            if (!busy && pending.size > 0 && shape) {
                const plan = shape;
                let moved = false;
                pending = new Set(buildWithin([
                    ...pending
                ], (id)=>{
                    const s = plan.structures.get(id);
                    const d = structures.get(id);
                    if (s && d && d.hash !== s.hash) moved = buildStructure(s, plan) || moved;
                }, REBUILD_BUDGET_MS));
                rebuildLayout();
                if (moved && dressing) syncDressing(dressing, true);
            }
            busy = false;
            const seconds = signals.time.seconds;
            const dt = lastSeconds === null ? 0 : Math.max(0, seconds - lastSeconds);
            lastSeconds = seconds;
            groundMotion.tick(seconds);
            if (!samePose(shown, goal)) {
                shown = easePose(shown, goal, dt);
                applyCamera();
            }
            if (colorsAt !== styleVersion()) {
                colorsAt = styleVersion();
                refreshColors();
            }
            const sf = seasonFrame(seasonOf(signals), weatherOf(signals));
            const grade = seasonGrade(gradeAt(signals.time), sf);
            wear(lens ? 'fly' : 'orbit');
            const css = pixelsPerUnit(shown, height);
            const targetPR = pixelRatio * superSample;
            const su = surfaceUniforms;
            su.uTime.value = seconds;
            su.uSway.value = LOOK.sway;
            su.uPx.value = css * targetPR;
            su.uCss.value = css;
            su.uCamRight.value.set(...frame.right);
            su.uCamUp.value.set(...frame.up);
            su.uZOrigin.value.set(...frame.target);
            su.uZAxis.value.set(...frame.forward).multiplyScalar(2 / (CAMERA_FAR - CAMERA_NEAR));
            su.uPencil.value = LOOK.pencil;
            su.uHatch.value = LOOK.hatch;
            su.uHatchSpacing.value = LOOK.hatchSpacing;
            su.uGlow.value = grade.glow;
            su.uCanvas.value.set(Math.round(width * pixelRatio), Math.round(height * pixelRatio));
            su.uTint.value.set(...grade.tint);
            su.uLift.value.set(...grade.lift);
            su.uSeasonOn.value = sf.on ? 1 : 0;
            su.uBulbCss.value = css;
            su.uSeason.value.set(...sf.season);
            su.uTrees.value.set(...sf.trees);
            su.uSnow.value.set(...sf.snow);
            su.uWet.value.set(...sf.wet);
            const wantBare = sf.on && sf.trees[1] > 0;
            if (wantBare !== bareOn) {
                bareOn = wantBare;
                dress();
            }
            const bare = wantBare ? sf.trees[1] : 0;
            if (Math.abs(bare - groundBare) > 0.02 || bare === 0 !== (groundBare === 0)) {
                groundBare = bare;
                heightMaterial.uniforms.uBare.value = bare;
                groundStale = true;
            }
            const pu = paperUniforms;
            pu.uPaper.value.set(...paperOf(sf));
            pu.uInk.value.set(...grade.ink);
            pu.uEye.value.set(...frame.eye);
            pu.uRight.value.set(frame.right[0] * frame.halfW, frame.right[1] * frame.halfW, frame.right[2] * frame.halfW);
            pu.uUp.value.set(frame.up[0] * frame.halfH, frame.up[1] * frame.halfH, frame.up[2] * frame.halfH);
            pu.uForward.value.set(...frame.forward);
            pu.uShadow.value = LOOK.slabShadow;
            const near = Math.max(LOOK.inkFarPx + 1, LOOK.inkNearPx);
            const closeness = Math.min(1, Math.max(0, (css - LOOK.inkFarPx) / (near - LOOK.inkFarPx)));
            const beyond = Math.min(1, Math.max(0.3, css / Math.max(1, LOOK.inkFarPx)));
            const detail = (LOOK.inkDetailFar + (1 - LOOK.inkDetailFar) * closeness) * beyond;
            const cu = compositeUniforms;
            cu.uOut.value.set(Math.round(width * pixelRatio), Math.round(height * pixelRatio));
            cu.uPR.value = pixelRatio;
            const origin = project(frame, [
                0,
                0,
                0
            ], width, height);
            cu.uOrigin.value.set(origin[0], height - origin[1]);
            cu.uTime.value = seconds;
            cu.uEye.value.copy(pu.uEye.value);
            cu.uRight.value.copy(pu.uRight.value);
            cu.uUp.value.copy(pu.uUp.value);
            cu.uForward.value.copy(pu.uForward.value);
            cu.uCss.value = css;
            const farShare = 1 - closeness;
            const thin = 1 - (1 - LOOK.inkOverview) * farShare;
            const roughShare = LOOK.inkOverview < 1 || LOOK.inkOverviewStrength < 1 ? Math.max(0, 1 - Math.min(1, pixelRatio)) : 0;
            const roughW = roughShare * (1 - closeness * closeness);
            const strong = (1 - (1 - LOOK.inkOverviewStrength) * farShare) * (1 - roughW);
            const outline = (LOOK.inkWidthFar + (LOOK.inkWidth - LOOK.inkWidthFar) * closeness) * Math.max(0.7, beyond) * thin * (1 - 0.5 * roughW);
            const ease = Math.min(1, Math.max(0, (closeness - 0.25) / 0.6));
            const inner = outline + (Math.min(outline, LOOK.inkWidthInner) - outline) * ease * ease * (3 - 2 * ease);
            cu.uThick.value = outline;
            cu.uInner.value = inner / Math.max(1e-3, outline);
            cu.uDepthT.value = LOOK.inkDepth;
            const roughSil = roughShare > 0 ? 1 - 0.7 * (1 - closeness * closeness) : 1;
            cu.uWeights.value.set(LOOK.inkSilhouette * strong * roughSil, LOOK.inkSeam * detail * strong, LOOK.inkCrease * detail * strong);
            cu.uWobble.value = LOOK.wobble;
            cu.uBoil.value = LOOK.boil;
            cu.uPaperAmt.value = LOOK.paper;
            {
                const c = coat();
                cu.uCoat.value.set(c.id === 'original' ? 0 : 1, c.sat, c.contrast, c.wash);
                cu.uCoatTint.value.set(...c.tint);
                cu.uCoatLow.value.set(...c.low, c.duo);
                cu.uCoatHigh.value.set(...c.high, c.inkTone);
                cu.uCoatInk.value.set(...c.ink ?? c.low, c.ink ? 1 : 0);
            }
            cu.uInk.value.set(...grade.ink);
            cu.uTint.value.set(...grade.tint);
            cu.uLift.value.set(...grade.lift);
            cu.uSat.value = grade.sat;
            cu.uShadeTint.value.set(...grade.shade);
            cu.uChroma.value = grade.chroma;
            cu.uContrast.value = grade.contrast;
            const dotL = (a)=>a[0] * LIGHT[0] + a[1] * LIGHT[1] + a[2] * LIGHT[2];
            cu.uLightView.value.set(dotL(frame.right), dotL(frame.up), -dotL(frame.forward));
            cu.uGlow.value = grade.glow;
            cu.uStars.value = grade.stars;
            const festive = seasonOf(signals).festival;
            cu.uHalo.value = LOOK.halo * (1 + 0.7 * sf.snow[0] + festive * (0.6 + 1.6 * (1 - closeness)));
            cu.uFestive.value = festive;
            cu.uFog.value = sf.fog;
            if (sf.fog > 0) {
                const paper = paperOf(sf);
                cu.uFogCol.value.set(paper[0] * grade.tint[0] + grade.lift[0], paper[1] * grade.tint[1] + grade.lift[1], paper[2] * grade.tint[2] + grade.lift[2]);
            }
            if (lens) {
                const w = lens;
                su.uPx.value = targetPR;
                su.uCss.value = 1;
                su.uFocal.value = w.focal;
                su.uClip.value.set(w.near, w.far);
                su.uZStep.value = EYE_Z_STEP;
                su.uZOrigin.value.set(...w.eye);
                su.uZAxis.value.set(...w.forward);
                su.uCamRight.value.set(...w.right);
                su.uCamUp.value.set(...w.up);
                const sk = skyUniforms;
                sk.uEye.value.set(...w.eye);
                sk.uRight.value.set(w.right[0] * w.tanX, w.right[1] * w.tanX, w.right[2] * w.tanX);
                sk.uUp.value.set(w.up[0] * w.tanY, w.up[1] * w.tanY, w.up[2] * w.tanY);
                sk.uForward.value.set(...w.forward);
                sk.uPxAngle.value = 1 / w.focal;
                sk.uFlat.value = w.flat;
                cu.uFlat.value = w.flat;
                setSrgb(sk.uSeaWash.value, PALETTE.sea);
                cu.uEye.value.copy(sk.uEye.value);
                cu.uRight.value.copy(sk.uRight.value);
                cu.uUp.value.copy(sk.uUp.value);
                cu.uForward.value.copy(sk.uForward.value);
                cu.uNear.value = w.near;
                cu.uDepthRange.value = w.far - w.near;
                cu.uCss.value = 1;
                cu.uFocal.value = w.focal;
                cu.uInkW.value.set(LOOK.inkWidthFar, LOOK.inkWidth, LOOK.inkWidthInner, LOOK.inkDetailFar);
                cu.uInkPx.value.set(LOOK.inkFarPx, LOOK.inkNearPx);
                cu.uWeights.value.set(LOOK.inkSilhouette, LOOK.inkSeam, LOOK.inkCrease);
                cu.uLightView.value.set(dotL(w.right), dotL(w.up), -dotL(w.forward));
            } else {
                su.uZStep.value = Z_STEP;
                cu.uNear.value = CAMERA_NEAR;
                cu.uDepthRange.value = CAMERA_FAR - CAMERA_NEAR;
            }
            if (halfInk && inkRT) {
                inkUniforms.uOut.value.set(inkRT.width, inkRT.height);
                inkUniforms.uPR.value = pixelRatio / 2;
            }
            drawSeen();
            updateWind(signals);
            if (slots.generation !== slotGeneration) {
                slotGeneration = slots.generation;
                slotTex.dispose();
                slotTex = new THREE.DataTexture(slots.data, SLOT_WIDTH, slots.rows, THREE.RGBAFormat, THREE.FloatType);
                surfaceUniforms.uSlots.value = slotTex;
                slots.dirty = true;
            }
            if (slots.dirty) {
                slots.dirty = false;
                slotTex.needsUpdate = true;
            }
            let overlay = false;
            let rebuilt = false;
            for (const p of allPools){
                const changed = p.sync();
                if (p !== movers && p !== haze) rebuilt ||= changed;
                overlay ||= p.overlay.visible;
            }
            su.uGround.value = LOOK.ground;
            const warm = Math.min(1, Math.max(0, (grade.tint[0] - grade.tint[2]) * 4));
            const low = Math.min(grade.tint[0], grade.tint[1], grade.tint[2]);
            const keep = (channel)=>1 + warm * ((low / Math.max(1e-3, grade.tint[channel])) ** (LOOK.seaKeep * 2.2) - 1);
            su.uSeaKeep.value.set(keep(0) * grade.sea, keep(1) * grade.sea, keep(2) * grade.sea);
            su.uSlope.value = grade.slope;
            su.uCast.value = grade.cast;
            renderer.info.reset();
            mark(null);
            groundAge++;
            if (rebuilt) groundStale = true;
            else if (slots.urgent && groundAge >= 2) groundStale = true;
            else if (slots.moved && groundAge >= GROUND_ITEMS) groundStale = true;
            if (groundStale && LOOK.ground > 0) {
                groundStale = false;
                slots.moved = false;
                slots.urgent = false;
                groundAge = 0;
                const shown = moverPools.map((p)=>p.mesh.visible);
                paperMesh.visible = false;
                for (const p of moverPools)p.mesh.visible = false;
                for (const c of moverCaps)c.visible = false;
                scene.overrideMaterial = heightMaterial;
                renderer.setRenderTarget(heightRT);
                renderer.clear(true, true, false);
                renderer.render(scene, mapCamera);
                scene.overrideMaterial = null;
                paperMesh.visible = true;
                moverPools.forEach((p, i)=>p.mesh.visible = shown[i]);
                renderer.setRenderTarget(shadeRT);
                renderer.render(shadeScene, postCamera);
                mark('ground');
            }
            moverCaps.forEach((c, i)=>c.visible = moverPools[i].mesh.visible && capSlots.size > 0);
            surfaceUniforms.uSlab.value = TERRAIN.slabRadius;
            const eyeCamera = lens ? perspCamera : camera;
            const depthBuffer = renderer.state.buffers.depth;
            const reversed = lens !== null && revz;
            const target = lens ? eyeTarget() : town;
            renderer.setRenderTarget(target.draw);
            if (reversed) depthBuffer.setReversed(true);
            renderer.clear(true, true, false);
            renderer.render(scene, eyeCamera);
            if (reversed) depthBuffer.setReversed(false);
            if (unpackScene) {
                unpackUniforms.tPacked.value = target.draw.texture;
                renderer.setRenderTarget(target.out);
                renderer.render(unpackScene, postCamera);
            }
            mark('town');
            if (halfInk) {
                renderer.setRenderTarget(inkTarget());
                renderer.render(inkScene, postCamera);
                mark('ink');
            }
            renderer.setRenderTarget(null);
            renderer.render(postScene, postCamera);
            mark('composite');
            const weather = weatherOf(signals);
            if (weather.rain > 0.01 || weather.snow > 0.01) {
                const at = lens ? lens.eye : frame.target;
                const w = signals.wind(at[0], at[2]);
                const eye = lens ? {
                    eye: {
                        at: lens.eye,
                        forward: lens.forward
                    }
                } : {};
                if (precip.update({
                    pixelRatio,
                    frame,
                    rain: weather.rain,
                    snow: weather.snow,
                    wind: w,
                    grade,
                    night: grade.glow,
                    seconds,
                    dt: Math.max(0, dt),
                    ...eye
                })) {
                    if (reversed) depthBuffer.setReversed(true);
                    renderer.render(precip.scene, eyeCamera);
                    if (reversed) depthBuffer.setReversed(false);
                    mark('precip');
                }
            }
            if (overlay) {
                if (reversed) depthBuffer.setReversed(true);
                renderer.clear(false, true, false);
                renderer.render(overlayScene, eyeCamera);
                if (reversed) depthBuffer.setReversed(false);
                mark('overlay');
            }
            if (ghostKeys.length > 0 && !lens) {
                renderer.setRenderTarget(ghostTarget());
                renderer.clear(true, true, false);
                renderer.render(ghostScene, camera);
                renderer.setRenderTarget(null);
                renderer.render(ghostPostScene, postCamera);
            }
            drawCalls = renderer.info.render.calls;
            triangles = renderer.info.render.triangles;
        },
        stats () {
            return {
                drawCalls,
                triangles,
                rebuildMs,
                rebuild: {
                    ...lastSpent
                },
                pending: pending.size
            };
        },
        pending: ()=>pending.size,
        dispose () {
            clearGhost();
            for (const p of allPools)p.dispose();
            for (const d of structures.values())d.alive = false;
            structures.clear();
            layers.clear();
            items.clear();
            precip.dispose();
            ghostRT?.depthTexture?.dispose();
            ghostRT?.dispose();
            heightRT.depthTexture?.dispose();
            heightRT.dispose();
            shadeRT.dispose();
            disposeTarget(town);
            if (eye) disposeTarget(eye);
            unpackMaterial?.dispose();
            inkRT?.dispose();
            slotTex.dispose();
            windTex.dispose();
            noiseTex.dispose();
            screenGeometry.dispose();
            for (const m of [
                surfaceMaterial,
                bareMaterial,
                moverMaterial,
                capMaterial,
                overlayMaterial,
                paperMaterial,
                compositeMaterial,
                inkMaterial,
                heightMaterial,
                shadeMaterial,
                ghostMaterial,
                ghostComposite
            ])m.dispose();
            if (persp) for (const m of Object.values(persp))m?.dispose();
            renderer.dispose();
        }
    };
    let profile = null;
    let profileAt = 0;
    const px = new Uint8Array(4);
    function mark(name) {
        if (!profile) return;
        const gl = renderer.getContext();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const now = performance.now();
        if (name) {
            profile[name] = (profile[name] ?? 0) + (now - profileAt);
            profile[`${name}#`] = (profile[`${name}#`] ?? 0) + 1;
        } else profile['frames#'] = (profile['frames#'] ?? 0) + 1;
        profileAt = now;
    }
    view.profileLive = (on)=>{
        const got = profile;
        profile = on ? {} : null;
        return got;
    };
    view.profilePasses = (frames, signals)=>{
        profile = {};
        for(let i = 0; i < frames; i++)view.render(signals);
        const out = {};
        for (const [k, v] of Object.entries(profile))if (!k.endsWith('#')) out[k] = +(v / frames).toFixed(2);
        profile = null;
        return out;
    };
    return view;
}
