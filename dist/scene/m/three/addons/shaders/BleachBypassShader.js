__scene.define("three/addons/shaders/BleachBypassShader.js",[],{},function(require,module,exports){var i=Object.defineProperty;var v=Object.getOwnPropertyDescriptor;var c=Object.getOwnPropertyNames;var s=Object.prototype.hasOwnProperty;var n=(a,e)=>{for(var l in e)i(a,l,{get:e[l],enumerable:!0})},u=(a,e,l,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of c(e))!s.call(a,o)&&o!==l&&i(a,o,{get:()=>e[o],enumerable:!(r=v(e,o))||r.enumerable});return a};var m=a=>u(i({},"__esModule",{value:!0}),a);var d={};n(d,{BleachBypassShader:()=>t});module.exports=m(d);const t={name:"BleachBypassShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 base = texture2D( tDiffuse, vUv );

			// the blend is only defined for values up to 1, HDR highlights are added back afterwards

			vec3 color = min( base.rgb, vec3( 1.0 ) );
			vec3 highlights = base.rgb - color;

			float lum = luminance( color );
			vec3 blend = vec3( lum );

			float L = min( 1.0, max( 0.0, 10.0 * ( lum - 0.45 ) ) );

			vec3 result1 = 2.0 * color * blend;
			vec3 result2 = 1.0 - 2.0 * ( 1.0 - blend ) * ( 1.0 - color );

			vec3 newColor = mix( result1, result2, L ) + highlights;

			float A2 = opacity * base.a;
			vec3 mixRGB = A2 * newColor.rgb;
			mixRGB += ( ( 1.0 - A2 ) * base.rgb );

			gl_FragColor = vec4( mixRGB, base.a );

		}`};
});
