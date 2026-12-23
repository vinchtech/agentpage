__scene.define("three/addons/shaders/CopyShader.js",[],{},function(require,module,exports){var t=Object.defineProperty;var n=Object.getOwnPropertyDescriptor;var l=Object.getOwnPropertyNames;var f=Object.prototype.hasOwnProperty;var u=(i,e)=>{for(var a in e)t(i,a,{get:e[a],enumerable:!0})},c=(i,e,a,v)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of l(e))!f.call(i,o)&&o!==a&&t(i,o,{get:()=>e[o],enumerable:!(v=n(e,o))||v.enumerable});return i};var m=i=>c(t({},"__esModule",{value:!0}),i);var p={};u(p,{CopyShader:()=>r});module.exports=m(p);const r={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};
});
