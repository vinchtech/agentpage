__scene.define("three/addons/postprocessing/BloomPass.js",["three","three/addons/postprocessing/Pass.js","three/addons/shaders/ConvolutionShader.js"],{"./Pass.js":"three/addons/postprocessing/Pass.js","../shaders/ConvolutionShader.js":"three/addons/shaders/ConvolutionShader.js"},function(require,module,exports){var m=Object.defineProperty;var d=Object.getOwnPropertyDescriptor;var v=Object.getOwnPropertyNames;var c=Object.prototype.hasOwnProperty;var g=(n,e)=>{for(var t in e)m(n,t,{get:e[t],enumerable:!0})},S=(n,e,t,s)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of v(e))!c.call(n,r)&&r!==t&&m(n,r,{get:()=>e[r],enumerable:!(s=d(e,r))||s.enumerable});return n};var x=n=>S(m({},"__esModule",{value:!0}),n);var _={};g(_,{BloomPass:()=>o});module.exports=x(_);var i=require("three"),f=require("./Pass.js"),h=require("../shaders/ConvolutionShader.js");class o extends f.Pass{constructor(e=1,t=25,s=4){super(),this.combineUniforms=i.UniformsUtils.clone(u.uniforms),this.combineUniforms.strength.value=e,this.materialCombine=new i.ShaderMaterial({name:u.name,uniforms:this.combineUniforms,vertexShader:u.vertexShader,fragmentShader:u.fragmentShader,blending:i.AdditiveBlending,transparent:!0});const r=h.ConvolutionShader;this.convolutionUniforms=i.UniformsUtils.clone(r.uniforms),this.convolutionUniforms.uImageIncrement.value=o.blurX,this.convolutionUniforms.cKernel.value=T(s),this.materialConvolution=new i.ShaderMaterial({name:r.name,uniforms:this.convolutionUniforms,vertexShader:r.vertexShader,fragmentShader:r.fragmentShader,defines:{KERNEL_SIZE_FLOAT:t.toFixed(1),KERNEL_SIZE_INT:t.toFixed(0)}}),this.needsSwap=!1,this._renderTargetX=new i.WebGLRenderTarget(1,1,{type:i.HalfFloatType,depthBuffer:!1}),this._renderTargetX.texture.name="BloomPass.x",this._renderTargetY=new i.WebGLRenderTarget(1,1,{type:i.HalfFloatType,depthBuffer:!1}),this._renderTargetY.texture.name="BloomPass.y",this._fsQuad=new f.FullScreenQuad(null)}render(e,t,s,r,l){l&&e.state.buffers.stencil.setTest(!1),this._fsQuad.material=this.materialConvolution,this.convolutionUniforms.tDiffuse.value=s.texture,this.convolutionUniforms.uImageIncrement.value=o.blurX,e.setRenderTarget(this._renderTargetX),e.clear(),this._fsQuad.render(e),this.convolutionUniforms.tDiffuse.value=this._renderTargetX.texture,this.convolutionUniforms.uImageIncrement.value=o.blurY,e.setRenderTarget(this._renderTargetY),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.materialCombine,this.combineUniforms.tDiffuse.value=this._renderTargetY.texture,l&&e.state.buffers.stencil.setTest(!0),e.setRenderTarget(s),this.clear&&e.clear(),this._fsQuad.render(e)}setSize(e,t){this._renderTargetX.setSize(e,t),this._renderTargetY.setSize(e,t)}dispose(){this._renderTargetX.dispose(),this._renderTargetY.dispose(),this.materialCombine.dispose(),this.materialConvolution.dispose(),this._fsQuad.dispose()}}const u={name:"CombineShader",uniforms:{tDiffuse:{value:null},strength:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float strength;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = strength * texel;

		}`};o.blurX=new i.Vector2(.001953125,0),o.blurY=new i.Vector2(0,.001953125);function p(n,e){return Math.exp(-(n*n)/(2*e*e))}function T(n){let t=2*Math.ceil(n*3)+1;t>25&&(t=25);const s=(t-1)*.5,r=new Array(t);let l=0;for(let a=0;a<t;++a)r[a]=p(a-s,n),l+=r[a];for(let a=0;a<t;++a)r[a]/=l;return r}
});
