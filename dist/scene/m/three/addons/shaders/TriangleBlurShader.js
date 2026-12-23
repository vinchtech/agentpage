__scene.define("three/addons/shaders/TriangleBlurShader.js",["three"],{},function(require,module,exports){var a=Object.defineProperty;var v=Object.getOwnPropertyDescriptor;var f=Object.getOwnPropertyNames;var c=Object.prototype.hasOwnProperty;var u=(t,e)=>{for(var r in e)a(t,r,{get:e[r],enumerable:!0})},d=(t,e,r,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of f(e))!c.call(t,o)&&o!==r&&a(t,o,{get:()=>e[o],enumerable:!(i=v(e,o))||i.enumerable});return t};var m=t=>d(a({},"__esModule",{value:!0}),t);var s={};u(s,{TriangleBlurShader:()=>n});module.exports=m(s);var l=require("three");const n={name:"TriangleBlurShader",uniforms:{tDiffuse:{value:null},delta:{value:new l.Vector2(1,1)}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		#include <common>

		#define ITERATIONS 10.0

		uniform sampler2D tDiffuse;
		uniform vec2 delta;

		varying vec2 vUv;

		void main() {

			vec4 color = vec4( 0.0 );

			float total = 0.0;

		// randomize the lookup values to hide the fixed number of samples

			float offset = rand( vUv );

			for ( float t = -ITERATIONS; t <= ITERATIONS; t ++ ) {

				float percent = ( t + offset - 0.5 ) / ITERATIONS;
				float weight = 1.0 - abs( percent );

				color += texture2D( tDiffuse, vUv + delta * percent ) * weight;
				total += weight;

			}

			gl_FragColor = color / total;

		}`};
});
