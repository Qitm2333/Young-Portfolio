import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { StudySettings } from './variations';

const vertexShader = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const blur = `
  varying vec2 vUv;
  uniform sampler2D image;
  uniform vec2 direction;
  uniform float haze;
  uniform vec3 paper;
  #ifdef AXIAL_DEPTH
    uniform sampler2D depthMap;
    uniform vec2 clipPlanes;
    uniform float focusDistance, mistRange, plane;
    uniform bool nearBlur;
    vec4 slice(vec2 uv) {
      float z = texture2D(depthMap,uv).r;
      float distanceToEye = clipPlanes.x*clipPlanes.y / mix(clipPlanes.y,clipPlanes.x,z);
      float delta = distanceToEye-focusDistance;
      float separation = nearBlur ? abs(delta) : max(0.,delta);
      // Interpolate adjacent blur radii so a moving paper never jumps layers.
      float radius = clamp((separation-30.)/95.,0.,3.);
      float coverage = max(0.,1.-abs(plane-radius));
      float mist = haze*smoothstep(0.,mistRange,delta);
      vec4 ink = texture2D(image,uv);
      ink.rgb = mix(ink.rgb,paper*ink.a,.36*mist);
      return ink*coverage*(1.-.65*mist);
    }
  #endif
  void main(){
    #ifdef AXIAL_DEPTH
      if (plane == 0.) { gl_FragColor = slice(vUv); return; }
    #endif
    vec4 color=vec4(0.); float weight=0.;
    for(int i=-8;i<=8;i++){
      float x=float(i)*.45; float w=exp(-.5*x*x);
      #ifdef AXIAL_DEPTH
        color+=slice(vUv+direction*x)*w;
      #else
        color+=texture2D(image,vUv+direction*x)*w;
      #endif
      weight+=w;
    }
    gl_FragColor=color/weight;
    #ifdef DISPLAY_COLOR
      if(gl_FragColor.a>.00001) gl_FragColor.rgb/=gl_FragColor.a;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,paper,haze*.36);
      gl_FragColor.a*=1.-haze*.65;
      #include <colorspace_fragment>
      gl_FragColor.rgb*=gl_FragColor.a;
    #endif
  }`;

/** Each strand is diffused at its current camera distance, then composited back to front.
 * Blurring premultiplied coverage as well as color lets defocused silhouettes dissolve into paper. */
export class FocusLayer {
  private source = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
  private horizontal = new THREE.WebGLRenderTarget(1, 1);
  private gathered?: THREE.WebGLRenderTarget;
  private first = new THREE.ShaderMaterial({
    uniforms: { image: { value: this.source.texture }, direction: { value: new THREE.Vector2() }, haze: { value: 0 }, paper: { value: new THREE.Color() } },
    vertexShader, fragmentShader: blur, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  });
  private second = new THREE.ShaderMaterial({
    defines: { DISPLAY_COLOR: 1 },
    uniforms: { image: { value: this.horizontal.texture }, direction: { value: new THREE.Vector2() }, haze: { value: 0 }, paper: { value: new THREE.Color() } },
    vertexShader, fragmentShader: blur, depthTest: false, depthWrite: false,
    transparent: true, premultipliedAlpha: true,
  });
  private quad = new FullScreenQuad(this.first);
  private width = 1;
  private height = 1;
  private point = new THREE.Vector3();
  private focusPoint = new THREE.Vector3();
  private layers: { index: number; distance: number }[];
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private mounts: THREE.Group[], paper: string, axial = false) {
    this.layers = mounts.map((_, i) => ({ index: i + 1, distance: 0 }));
    this.second.uniforms.paper.value.set(paper);
    if (axial) {
      // Resolve depth along each cord, not just at its upper mount.
      this.source.depthTexture = new THREE.DepthTexture(1, 1);
      this.first.defines = { AXIAL_DEPTH: 1 };
      Object.assign(this.first.uniforms, {
        depthMap: { value: this.source.depthTexture }, clipPlanes: { value: new THREE.Vector2(camera.near, camera.far) },
        focusDistance: { value: 0 }, mistRange: { value: 0 }, nearBlur: { value: false }, plane: { value: 0 },
      });
      this.first.uniforms.paper.value.set(paper);
      this.second.blending = THREE.AdditiveBlending;
    }
  }
  resize(width: number, height: number) {
    const ratio = this.renderer.getPixelRatio();
    this.width = Math.max(1, width); this.height = Math.max(1, height);
    this.source.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio));
    this.horizontal.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio));
  }
  renderGathered() {
    const { renderer, camera, scene } = this;
    // Only supersample the single gathered pass, not all eighteen depth layers.
    const width = Math.round(this.width * 2), height = Math.round(this.height * 2);
    if (this.source.width >= width || width > renderer.capabilities.maxTextureSize || height > renderer.capabilities.maxTextureSize) {
      renderer.render(scene, camera);
      return;
    }
    const target = this.gathered ??= new THREE.WebGLRenderTarget(width, height, { samples: 4 });
    target.setSize(width, height);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    // A bilinear lookup at each output pixel averages the four subpixels.
    const u = this.second.uniforms;
    u.image.value = target.texture;
    u.direction.value.set(0, 0);
    u.haze.value = 0;
    this.quad.material = this.second;
    this.quad.render(renderer);
    u.image.value = this.horizontal.texture;
  }
  private diffuse(sigma: number) {
    this.first.uniforms.direction.value.set(sigma / this.width, 0);
    this.quad.material = this.first;
    this.renderer.setRenderTarget(this.horizontal); this.renderer.clear(); this.quad.render(this.renderer);
    this.second.uniforms.direction.value.set(0, sigma / this.height);
    this.renderer.setRenderTarget(null);
    this.quad.material = this.second; this.quad.render(this.renderer);
  }
  private renderAxial(settings: StudySettings, mistRange: number) {
    const { renderer, scene, camera } = this;
    const u = this.first.uniforms;
    u.focusDistance.value = camera.position.length() - settings.focus;
    u.nearBlur.value = settings.nearBlur;
    u.mistRange.value = mistRange;
    u.haze.value = settings.mist / 100;
    renderer.setRenderTarget(this.source); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.clear();
    for (let plane = 0; plane <= 3; plane++) {
      u.plane.value = plane;
      this.diffuse(plane*plane*settings.depth/50);
    }
  }
  render(settings: StudySettings, mistRange?: number, holdOrder = false) {
    const { renderer, scene, camera } = this;
    if (mistRange !== undefined) {
      if (!settings.mist && !settings.depth) { renderer.render(scene, camera); return; }
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      try { this.renderAxial(settings, mistRange); }
      finally { renderer.autoClear = auto; }
      return;
    }
    const autoClear = renderer.autoClear; renderer.autoClear = false;
    scene.updateMatrixWorld(true);
    const focus = -this.focusPoint.set(0, 0, settings.focus).applyMatrix4(camera.matrixWorldInverse).z;
    const layers = this.layers;
    for (const layer of layers) {
      // Use the middle of the hanging artwork rather than its upper anchor.
      const mount = this.mounts[layer.index - 1];
      layer.distance = -mount.localToWorld(this.point.set(0, -160, 0)).applyMatrix4(camera.matrixWorldInverse).z;
    }
    // Coincident mounts lose their depth ordering. Keep the last stack but update the lens.
    if (!holdOrder) layers.sort((a, b) => b.distance - a.distance);
    renderer.setRenderTarget(null); renderer.clear();
    camera.layers.set(0); renderer.render(scene, camera);
    for (const layer of layers) {
      const delta = layer.distance - focus;
      const separation = Math.max(0, Math.abs(delta) - 45) / 260;
      const amount = !settings.nearBlur && delta < 0 ? 0 : Math.min(1.5, separation * separation);
      const sigma = amount * settings.depth / 100 * 17;
      camera.layers.set(layer.index);
      renderer.setRenderTarget(this.source); renderer.clear(); renderer.render(scene, camera);
      this.second.uniforms.haze.value = Math.min(1, Math.max(0, delta) / 450) * settings.mist / 100;
      this.diffuse(sigma);
    }
    camera.layers.set(0); renderer.autoClear = autoClear;
  }
  dispose() {
    this.gathered?.dispose();
    this.source.dispose(); this.horizontal.dispose(); this.first.dispose(); this.second.dispose(); this.quad.dispose();
  }
}
