__scene.define("three/addons/shaders/LuminosityHighPassShader.js",["three"],{},function(require,module,exports){var i=Object.defineProperty;var n=Object.getOwnPropertyDescriptor;var v=Object.getOwnPropertyNames;var f=Object.prototype.hasOwnProperty;var m=(t,o)=>{for(var a in o)i(t,a,{get:o[a],enumerable:!0})},s=(t,o,a,l)=>{if(o&&typeof o=="object"||typeof o=="function")for(let e of v(o))!f.call(t,e)&&e!==a&&i(t,e,{get:()=>o[e],enumerable:!(l=n(o,e))||l.enumerable});return t};var h=t=>s(i({},"__esModule",{value:!0}),t);var d={};m(d,{LuminosityHighPassShader:()=>u});module.exports=h(d);var r=require("three");const u={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new r.Color(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = clamp( texture2D( tDiffuse, vUv ), 0.0, 65504.0 ); // clamp to the half float range to prevent NaN, negative and infinite values from propagating

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};
});
