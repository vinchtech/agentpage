__scene.define("three/addons/shaders/KaleidoShader.js",[],{},function(require,module,exports){var r=Object.defineProperty;var v=Object.getOwnPropertyDescriptor;var n=Object.getOwnPropertyNames;var s=Object.prototype.hasOwnProperty;var f=(e,a)=>{for(var i in a)r(e,i,{get:a[i],enumerable:!0})},u=(e,a,i,t)=>{if(a&&typeof a=="object"||typeof a=="function")for(let o of n(a))!s.call(e,o)&&o!==i&&r(e,o,{get:()=>a[o],enumerable:!(t=v(a,o))||t.enumerable});return e};var d=e=>u(r({},"__esModule",{value:!0}),e);var c={};f(c,{KaleidoShader:()=>l});module.exports=d(c);const l={name:"KaleidoShader",uniforms:{tDiffuse:{value:null},sides:{value:6},angle:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform float sides;
		uniform float angle;

		varying vec2 vUv;

		void main() {

			vec2 p = vUv - 0.5;
			float r = length(p);
			float a = atan(p.y, p.x) + angle;
			float tau = 2. * 3.1416 ;
			a = mod(a, tau/sides);
			a = abs(a - tau/sides/2.) ;
			p = r * vec2(cos(a), sin(a));
			vec4 color = texture2D(tDiffuse, p + 0.5);
			gl_FragColor = color;

		}`};
});
