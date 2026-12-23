__scene.define("three/addons/postprocessing/LUTPass.js",["three/addons/postprocessing/ShaderPass.js"],{"./ShaderPass.js":"three/addons/postprocessing/ShaderPass.js"},function(require,module,exports){var a=Object.defineProperty;var s=Object.getOwnPropertyDescriptor;var v=Object.getOwnPropertyNames;var o=Object.prototype.hasOwnProperty;var f=(e,t)=>{for(var i in t)a(e,i,{get:t[i],enumerable:!0})},m=(e,t,i,u)=>{if(t&&typeof t=="object"||typeof t=="function")for(let l of v(t))!o.call(e,l)&&l!==i&&a(e,l,{get:()=>t[l],enumerable:!(u=s(t,l))||u.enumerable});return e};var h=e=>m(a({},"__esModule",{value:!0}),e);var d={};f(d,{LUTPass:()=>r});module.exports=h(d);var n=require("./ShaderPass.js");const c={name:"LUTShader",uniforms:{lut:{value:null},lutSize:{value:0},tDiffuse:{value:null},intensity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}

	`,fragmentShader:`

		uniform float lutSize;
		uniform sampler3D lut;

		varying vec2 vUv;
		uniform float intensity;
		uniform sampler2D tDiffuse;
		void main() {

			vec4 val = texture2D( tDiffuse, vUv );
			vec4 lutVal;

			// pull the sample in by half a pixel so the sample begins
			// at the center of the edge pixels.
			float pixelWidth = 1.0 / lutSize;
			float halfPixelWidth = 0.5 / lutSize;
			vec3 uvw = vec3( halfPixelWidth ) + val.rgb * ( 1.0 - pixelWidth );


			lutVal = vec4( textureLod( lut, uvw, 0.0 ).rgb, val.a );

			gl_FragColor = vec4( mix( val, lutVal, intensity ) );

		}

	`};class r extends n.ShaderPass{constructor(t={}){super(c),this.lut=t.lut||null,this.intensity="intensity"in t?t.intensity:1}set lut(t){const i=this.material;t!==this.lut&&(i.uniforms.lut.value=null,t&&(i.uniforms.lutSize.value=t.image.width,i.uniforms.lut.value=t))}get lut(){return this.material.uniforms.lut.value}set intensity(t){this.material.uniforms.intensity.value=t}get intensity(){return this.material.uniforms.intensity.value}}
});
