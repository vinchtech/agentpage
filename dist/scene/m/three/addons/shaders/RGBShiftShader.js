__scene.define("three/addons/shaders/RGBShiftShader.js",[],{},function(require,module,exports){var i=Object.defineProperty;var r=Object.getOwnPropertyDescriptor;var n=Object.getOwnPropertyNames;var u=Object.prototype.hasOwnProperty;var c=(a,e)=>{for(var v in e)i(a,v,{get:e[v],enumerable:!0})},l=(a,e,v,o)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of n(e))!u.call(a,t)&&t!==v&&i(a,t,{get:()=>e[t],enumerable:!(o=r(e,t))||o.enumerable});return a};var s=a=>l(i({},"__esModule",{value:!0}),a);var g={};c(g,{RGBShiftShader:()=>f});module.exports=s(g);const f={name:"RGBShiftShader",uniforms:{tDiffuse:{value:null},amount:{value:.005},angle:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform float amount;
		uniform float angle;

		varying vec2 vUv;

		void main() {

			vec2 offset = amount * vec2( cos(angle), sin(angle));
			vec4 cr = texture2D(tDiffuse, vUv + offset);
			vec4 cga = texture2D(tDiffuse, vUv);
			vec4 cb = texture2D(tDiffuse, vUv - offset);
			gl_FragColor = vec4(cr.r, cga.g, cb.b, cga.a);

		}`};
});
