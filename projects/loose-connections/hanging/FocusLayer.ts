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
  void main(){
    vec4 color=vec4(0.); float weight=0.;
    for(int i=-8;i<=8;i++){
      float x=float(i)*.45; float w=exp(-.5*x*x);
      color+=texture2D(image,vUv+direction*x)*w; weight+=w;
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
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera, private mounts: THREE.Group[], paper: string) {
    this.second.uniforms.paper.value.set(paper);
  }
  resize(width: number, height: number) {
    const ratio = this.renderer.getPixelRatio();
    this.width = Math.max(1, width); this.height = Math.max(1, height);
    this.source.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio));
    this.horizontal.setSize(Math.round(this.width * ratio), Math.round(this.height * ratio));
  }
  render(settings: StudySettings) {
    const { renderer, scene, camera } = this;
    const autoClear = renderer.autoClear; renderer.autoClear = false;
    scene.updateMatrixWorld(true);
    const focus = -this.focusPoint.set(0, 0, settings.focus).applyMatrix4(camera.matrixWorldInverse).z;
    const layers = this.mounts.map((mount, i) => {
      // Use the middle of the hanging artwork rather than its upper anchor.
      const distance = -mount.localToWorld(this.point.set(0, -160, 0)).applyMatrix4(camera.matrixWorldInverse).z;
      return { index: i + 1, distance };
    }).sort((a, b) => b.distance - a.distance);
    renderer.setRenderTarget(null); renderer.clear();
    camera.layers.set(0); renderer.render(scene, camera);
    for (const layer of layers) {
      const delta = layer.distance - focus;
      const separation = Math.max(0, Math.abs(delta) - 45) / 260;
      const amount = !settings.nearBlur && delta < 0 ? 0 : Math.min(1.5, separation * separation);
      const sigma = amount * settings.depth / 100 * 17;
      camera.layers.set(layer.index);
      renderer.setRenderTarget(this.source); renderer.clear(); renderer.render(scene, camera);
      this.first.uniforms.direction.value.set(sigma / this.width, 0);
      this.quad.material = this.first;
      renderer.setRenderTarget(this.horizontal); renderer.clear(); this.quad.render(renderer);
      this.second.uniforms.direction.value.set(0, sigma / this.height);
      this.second.uniforms.haze.value = Math.min(1, Math.max(0, delta) / 450) * settings.mist / 100;
      renderer.setRenderTarget(null);
      this.quad.material = this.second; this.quad.render(renderer);
    }
    camera.layers.set(0); renderer.autoClear = autoClear;
  }
  dispose() {
    this.source.dispose(); this.horizontal.dispose(); this.first.dispose(); this.second.dispose(); this.quad.dispose();
  }
}
