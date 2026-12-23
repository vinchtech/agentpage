__scene.define("three/addons/shaders/ConvolutionShader.js",["three"],{},function(require,module,exports){var i=Object.defineProperty;var t=Object.getOwnPropertyDescriptor;var u=Object.getOwnPropertyNames;var c=Object.prototype.hasOwnProperty;var I=(n,e)=>{for(var o in e)i(n,o,{get:e[o],enumerable:!0})},f=(n,e,o,m)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of u(e))!c.call(n,r)&&r!==o&&i(n,r,{get:()=>e[r],enumerable:!(m=t(e,r))||m.enumerable});return n};var l=n=>f(i({},"__esModule",{value:!0}),n);var E={};I(E,{ConvolutionShader:()=>a});module.exports=l(E);var v=require("three");const a={name:"ConvolutionShader",defines:{KERNEL_SIZE_FLOAT:"25.0",KERNEL_SIZE_INT:"25"},uniforms:{tDiffuse:{value:null},uImageIncrement:{value:new v.Vector2(.001953125,0)},cKernel:{value:[]}},vertexShader:`

		uniform vec2 uImageIncrement;

		varying vec2 vUv;

		void main() {

			vUv = uv - ( ( KERNEL_SIZE_FLOAT - 1.0 ) / 2.0 ) * uImageIncrement;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float cKernel[ KERNEL_SIZE_INT ];

		uniform sampler2D tDiffuse;
		uniform vec2 uImageIncrement;

		varying vec2 vUv;

		void main() {

			vec2 imageCoord = vUv;
			vec4 sum = vec4( 0.0, 0.0, 0.0, 0.0 );

			for( int i = 0; i < KERNEL_SIZE_INT; i ++ ) {

				sum += texture2D( tDiffuse, imageCoord ) * cKernel[ i ];
				imageCoord += uImageIncrement;

			}

			gl_FragColor = sum;

		}`};
});
