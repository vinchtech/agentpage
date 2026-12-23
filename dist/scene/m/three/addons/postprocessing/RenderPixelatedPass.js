__scene.define("three/addons/postprocessing/RenderPixelatedPass.js",["three","three/addons/postprocessing/Pass.js"],{"./Pass.js":"three/addons/postprocessing/Pass.js"},function(require,module,exports){var l=Object.defineProperty;var s=Object.getOwnPropertyDescriptor;var h=Object.getOwnPropertyNames;var g=Object.prototype.hasOwnProperty;var m=(o,e)=>{for(var i in e)l(o,i,{get:e[i],enumerable:!0})},u=(o,e,i,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of h(e))!g.call(o,a)&&a!==i&&l(o,a,{get:()=>e[a],enumerable:!(r=s(e,a))||r.enumerable});return o};var p=o=>u(l({},"__esModule",{value:!0}),o);var f={};m(f,{RenderPixelatedPass:()=>d});module.exports=p(f);var t=require("three"),n=require("./Pass.js");class d extends n.Pass{constructor(e,i,r,a={}){super(),this.pixelSize=e,this.scene=i,this.camera=r,this.normalEdgeStrength=a.normalEdgeStrength||.3,this.depthEdgeStrength=a.depthEdgeStrength||.4,this.pixelatedMaterial=this._createPixelatedMaterial(),this._resolution=new t.Vector2,this._renderResolution=new t.Vector2,this._normalMaterial=new t.MeshNormalMaterial,this._beautyRenderTarget=new t.WebGLRenderTarget,this._beautyRenderTarget.texture.minFilter=t.NearestFilter,this._beautyRenderTarget.texture.magFilter=t.NearestFilter,this._beautyRenderTarget.texture.type=t.HalfFloatType,this._beautyRenderTarget.depthTexture=new t.DepthTexture,this._normalRenderTarget=new t.WebGLRenderTarget,this._normalRenderTarget.texture.minFilter=t.NearestFilter,this._normalRenderTarget.texture.magFilter=t.NearestFilter,this._normalRenderTarget.texture.type=t.HalfFloatType,this._fsQuad=new n.FullScreenQuad(this.pixelatedMaterial)}dispose(){this._beautyRenderTarget.dispose(),this._normalRenderTarget.dispose(),this.pixelatedMaterial.dispose(),this._normalMaterial.dispose(),this._fsQuad.dispose()}setSize(e,i){this._resolution.set(e,i),this._renderResolution.set(e/this.pixelSize|0,i/this.pixelSize|0);const{x:r,y:a}=this._renderResolution;this._beautyRenderTarget.setSize(r,a),this._normalRenderTarget.setSize(r,a),this._fsQuad.material.uniforms.resolution.value.set(r,a,1/r,1/a)}setPixelSize(e){this.pixelSize=e,this.setSize(this._resolution.x,this._resolution.y)}render(e,i){const r=this._fsQuad.material.uniforms;r.normalEdgeStrength.value=this.normalEdgeStrength,r.depthEdgeStrength.value=this.depthEdgeStrength,e.setRenderTarget(this._beautyRenderTarget),e.render(this.scene,this.camera);const a=this.scene.overrideMaterial;e.setRenderTarget(this._normalRenderTarget),this.scene.overrideMaterial=this._normalMaterial,e.render(this.scene,this.camera),this.scene.overrideMaterial=a,r.tDiffuse.value=this._beautyRenderTarget.texture,r.tDepth.value=this._beautyRenderTarget.depthTexture,r.tNormal.value=this._normalRenderTarget.texture,this.renderToScreen?e.setRenderTarget(null):(e.setRenderTarget(i),this.clear&&e.clear()),this._fsQuad.render(e)}_createPixelatedMaterial(){return new t.ShaderMaterial({uniforms:{tDiffuse:{value:null},tDepth:{value:null},tNormal:{value:null},resolution:{value:new t.Vector4},normalEdgeStrength:{value:0},depthEdgeStrength:{value:0}},vertexShader:`
				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}
			`,fragmentShader:`
				uniform sampler2D tDiffuse;
				uniform sampler2D tDepth;
				uniform sampler2D tNormal;
				uniform vec4 resolution;
				uniform float normalEdgeStrength;
				uniform float depthEdgeStrength;
				varying vec2 vUv;

				float getDepth(int x, int y) {

					return texture2D( tDepth, vUv + vec2(x, y) * resolution.zw ).r;

				}

				vec3 getNormal(int x, int y) {

					return texture2D( tNormal, vUv + vec2(x, y) * resolution.zw ).rgb * 2.0 - 1.0;

				}

				float depthEdgeIndicator(float depth, vec3 normal) {

					float diff = 0.0;
					diff += clamp(getDepth(1, 0) - depth, 0.0, 1.0);
					diff += clamp(getDepth(-1, 0) - depth, 0.0, 1.0);
					diff += clamp(getDepth(0, 1) - depth, 0.0, 1.0);
					diff += clamp(getDepth(0, -1) - depth, 0.0, 1.0);
					return floor(smoothstep(0.01, 0.02, diff) * 2.) / 2.;

				}

				float neighborNormalEdgeIndicator(int x, int y, float depth, vec3 normal) {

					float depthDiff = getDepth(x, y) - depth;
					vec3 neighborNormal = getNormal(x, y);

					// Edge pixels should yield to faces who's normals are closer to the bias normal.
					vec3 normalEdgeBias = vec3(1., 1., 1.); // This should probably be a parameter.
					float normalDiff = dot(normal - neighborNormal, normalEdgeBias);
					float normalIndicator = clamp(smoothstep(-.01, .01, normalDiff), 0.0, 1.0);

					// Only the shallower pixel should detect the normal edge.
					float depthIndicator = clamp(sign(depthDiff * .25 + .0025), 0.0, 1.0);

					return (1.0 - dot(normal, neighborNormal)) * depthIndicator * normalIndicator;

				}

				float normalEdgeIndicator(float depth, vec3 normal) {

					float indicator = 0.0;

					indicator += neighborNormalEdgeIndicator(0, -1, depth, normal);
					indicator += neighborNormalEdgeIndicator(0, 1, depth, normal);
					indicator += neighborNormalEdgeIndicator(-1, 0, depth, normal);
					indicator += neighborNormalEdgeIndicator(1, 0, depth, normal);

					return step(0.1, indicator);

				}

				void main() {

					vec4 texel = texture2D( tDiffuse, vUv );

					float depth = 0.0;
					vec3 normal = vec3(0.0);

					if (depthEdgeStrength > 0.0 || normalEdgeStrength > 0.0) {

						depth = getDepth(0, 0);
						normal = getNormal(0, 0);

					}

					float dei = 0.0;
					if (depthEdgeStrength > 0.0)
						dei = depthEdgeIndicator(depth, normal);

					float nei = 0.0;
					if (normalEdgeStrength > 0.0)
						nei = normalEdgeIndicator(depth, normal);

					float Strength = dei > 0.0 ? (1.0 - depthEdgeStrength * dei) : (1.0 + normalEdgeStrength * nei);

					gl_FragColor = texel * Strength;

				}
			`})}}
});
