__scene.define("three/addons/shaders/LuminosityShader.js",[],{},function(require,module,exports){var v=Object.defineProperty;var l=Object.getOwnPropertyDescriptor;var a=Object.getOwnPropertyNames;var m=Object.prototype.hasOwnProperty;var u=(i,e)=>{for(var t in e)v(i,t,{get:e[t],enumerable:!0})},c=(i,e,t,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of a(e))!m.call(i,o)&&o!==t&&v(i,o,{get:()=>e[o],enumerable:!(n=l(e,o))||n.enumerable});return i};var f=i=>c(v({},"__esModule",{value:!0}),i);var s={};u(s,{LuminosityShader:()=>r});module.exports=f(s);const r={name:"LuminosityShader",uniforms:{tDiffuse:{value:null}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		#include <common>

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float l = luminance( texel.rgb );

			gl_FragColor = vec4( l, l, l, texel.w );

		}`};
});
