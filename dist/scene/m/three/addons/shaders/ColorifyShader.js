__scene.define("three/addons/shaders/ColorifyShader.js",["three"],{},function(require,module,exports){var v=Object.defineProperty;var a=Object.getOwnPropertyDescriptor;var n=Object.getOwnPropertyNames;var c=Object.prototype.hasOwnProperty;var m=(o,e)=>{for(var i in e)v(o,i,{get:e[i],enumerable:!0})},u=(o,e,i,f)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of n(e))!c.call(o,r)&&r!==i&&v(o,r,{get:()=>e[r],enumerable:!(f=a(e,r))||f.enumerable});return o};var x=o=>u(v({},"__esModule",{value:!0}),o);var s={};m(s,{ColorifyShader:()=>t});module.exports=x(s);var l=require("three");const t={name:"ColorifyShader",uniforms:{tDiffuse:{value:null},color:{value:new l.Color(16777215)}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform vec3 color;
		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			gl_FragColor = vec4( v * color, texel.w );

		}`};
});
