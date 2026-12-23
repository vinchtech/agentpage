__scene.define("three/addons/shaders/BrightnessContrastShader.js",[],{},function(require,module,exports){var t=Object.defineProperty;var n=Object.getOwnPropertyDescriptor;var l=Object.getOwnPropertyNames;var s=Object.prototype.hasOwnProperty;var v=(a,r)=>{for(var e in r)t(a,e,{get:r[e],enumerable:!0})},f=(a,r,e,i)=>{if(r&&typeof r=="object"||typeof r=="function")for(let o of l(r))!s.call(a,o)&&o!==e&&t(a,o,{get:()=>r[o],enumerable:!(i=n(r,o))||i.enumerable});return a};var u=a=>f(t({},"__esModule",{value:!0}),a);var b={};v(b,{BrightnessContrastShader:()=>g});module.exports=u(b);const g={name:"BrightnessContrastShader",uniforms:{tDiffuse:{value:null},brightness:{value:0},contrast:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform float brightness;
		uniform float contrast;

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			gl_FragColor.rgb += brightness;

			if (contrast > 0.0) {
				gl_FragColor.rgb = (gl_FragColor.rgb - 0.5) / max(1.0 - contrast, 0.01) + 0.5; // avoids a division by zero
			} else {
				gl_FragColor.rgb = (gl_FragColor.rgb - 0.5) * (1.0 + contrast) + 0.5;
			}

			// negative values are invalid in a HDR buffer and break tone mapping

			gl_FragColor.rgb = max( gl_FragColor.rgb, 0.0 );

		}`};
});
