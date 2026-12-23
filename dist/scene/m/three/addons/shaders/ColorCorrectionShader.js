__scene.define("three/addons/shaders/ColorCorrectionShader.js",["three"],{},function(require,module,exports){var a=Object.defineProperty;var t=Object.getOwnPropertyDescriptor;var u=Object.getOwnPropertyNames;var m=Object.prototype.hasOwnProperty;var d=(r,o)=>{for(var i in o)a(r,i,{get:o[i],enumerable:!0})},f=(r,o,i,n)=>{if(o&&typeof o=="object"||typeof o=="function")for(let e of u(o))!m.call(r,e)&&e!==i&&a(r,e,{get:()=>o[e],enumerable:!(n=t(o,e))||n.enumerable});return r};var g=r=>f(a({},"__esModule",{value:!0}),r);var c={};d(c,{ColorCorrectionShader:()=>l});module.exports=g(c);var v=require("three");const l={name:"ColorCorrectionShader",uniforms:{tDiffuse:{value:null},powRGB:{value:new v.Vector3(2,2,2)},mulRGB:{value:new v.Vector3(1,1,1)},addRGB:{value:new v.Vector3(0,0,0)}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 powRGB;
		uniform vec3 mulRGB;
		uniform vec3 addRGB;

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );
			gl_FragColor.rgb = mulRGB * pow( ( gl_FragColor.rgb + addRGB ), powRGB );

		}`};
});
