__scene.define("three/addons/shaders/VignetteShader.js",[],{},function(require,module,exports){var r=Object.defineProperty;var n=Object.getOwnPropertyDescriptor;var f=Object.getOwnPropertyNames;var s=Object.prototype.hasOwnProperty;var l=(v,e)=>{for(var i in e)r(v,i,{get:e[i],enumerable:!0})},u=(v,e,i,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of f(e))!s.call(v,t)&&t!==i&&r(v,t,{get:()=>e[t],enumerable:!(a=n(e,t))||a.enumerable});return v};var c=v=>u(r({},"__esModule",{value:!0}),v);var d={};l(d,{VignetteShader:()=>o});module.exports=c(d);const o={name:"VignetteShader",uniforms:{tDiffuse:{value:null},offset:{value:1},darkness:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float offset;
		uniform float darkness;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			// Eskil's vignette

			vec4 texel = texture2D( tDiffuse, vUv );
			vec2 uv = ( vUv - vec2( 0.5 ) ) * vec2( offset );
			gl_FragColor = vec4( mix( texel.rgb, vec3( 1.0 - darkness ), dot( uv, uv ) ), texel.a );

		}`};
});
