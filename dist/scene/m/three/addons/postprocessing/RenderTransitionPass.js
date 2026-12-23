__scene.define("three/addons/postprocessing/RenderTransitionPass.js",["three","three/addons/postprocessing/Pass.js"],{"./Pass.js":"three/addons/postprocessing/Pass.js"},function(require,module,exports){var l=Object.defineProperty;var o=Object.getOwnPropertyDescriptor;var h=Object.getOwnPropertyNames;var f=Object.prototype.hasOwnProperty;var m=(r,e)=>{for(var t in e)l(r,t,{get:e[t],enumerable:!0})},x=(r,e,t,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of h(e))!f.call(r,a)&&a!==t&&l(r,a,{get:()=>e[a],enumerable:!(s=o(e,a))||s.enumerable});return r};var d=r=>x(l({},"__esModule",{value:!0}),r);var v={};m(v,{RenderTransitionPass:()=>n});module.exports=d(v);var i=require("three"),u=require("./Pass.js");class n extends u.Pass{constructor(e,t,s,a){super(),this.sceneA=e,this.cameraA=t,this.sceneB=s,this.cameraB=a,this.material=this._createMaterial(),this._renderTargetA=new i.WebGLRenderTarget,this._renderTargetA.texture.type=i.HalfFloatType,this._renderTargetB=new i.WebGLRenderTarget,this._renderTargetB.texture.type=i.HalfFloatType,this._fsQuad=new u.FullScreenQuad(this.material)}setTransition(e){this.material.uniforms.mixRatio.value=e}useTexture(e){this.material.uniforms.useTexture.value=e?1:0}setTexture(e){this.material.uniforms.tMixTexture.value=e}setTextureThreshold(e){this.material.uniforms.threshold.value=e}setSize(e,t){this._renderTargetA.setSize(e,t),this._renderTargetB.setSize(e,t)}render(e,t){e.setRenderTarget(this._renderTargetA),e.render(this.sceneA,this.cameraA),e.setRenderTarget(this._renderTargetB),e.render(this.sceneB,this.cameraB);const s=this._fsQuad.material.uniforms;s.tDiffuse1.value=this._renderTargetA.texture,s.tDiffuse2.value=this._renderTargetB.texture,this.renderToScreen?(e.setRenderTarget(null),e.clear()):(e.setRenderTarget(t),this.clear&&e.clear()),this._fsQuad.render(e)}dispose(){this.material.dispose(),this._renderTargetA.dispose(),this._renderTargetB.dispose(),this._fsQuad.dispose()}_createMaterial(){return new i.ShaderMaterial({uniforms:{tDiffuse1:{value:null},tDiffuse2:{value:null},mixRatio:{value:0},threshold:{value:.1},useTexture:{value:1},tMixTexture:{value:null}},vertexShader:`
				varying vec2 vUv;

				void main() {

					vUv = vec2( uv.x, uv.y );
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}
			`,fragmentShader:`
				uniform float mixRatio;

				uniform sampler2D tDiffuse1;
				uniform sampler2D tDiffuse2;
				uniform sampler2D tMixTexture;

				uniform int useTexture;
				uniform float threshold;

				varying vec2 vUv;

				void main() {

					vec4 texel1 = texture2D( tDiffuse1, vUv );
					vec4 texel2 = texture2D( tDiffuse2, vUv );

					if (useTexture == 1) {

						vec4 transitionTexel = texture2D( tMixTexture, vUv );
						float r = mixRatio * ( 1.0 + threshold * 2.0 ) - threshold;
						float mixf = clamp( ( transitionTexel.r - r ) * ( 1.0 / threshold ), 0.0, 1.0 );

						gl_FragColor = mix( texel1, texel2, mixf );

					} else {

						gl_FragColor = mix( texel2, texel1, mixRatio );

					}

				}
			`})}}
});
