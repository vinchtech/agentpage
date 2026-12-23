__scene.define("three/addons/shaders/AfterimageShader.js",[],{},function(require,module,exports){var r=Object.defineProperty;var n=Object.getOwnPropertyDescriptor;var o=Object.getOwnPropertyNames;var m=Object.prototype.hasOwnProperty;var d=(t,e)=>{for(var a in e)r(t,a,{get:e[a],enumerable:!0})},x=(t,e,a,v)=>{if(e&&typeof e=="object"||typeof e=="function")for(let l of o(e))!m.call(t,l)&&l!==a&&r(t,l,{get:()=>e[l],enumerable:!(v=n(e,l))||v.enumerable});return t};var u=t=>x(r({},"__esModule",{value:!0}),t);var g={};d(g,{AfterimageShader:()=>i});module.exports=u(g);const i={name:"AfterimageShader",uniforms:{damp:{value:.96},tOld:{value:null},tNew:{value:null}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float damp;

		uniform sampler2D tOld;
		uniform sampler2D tNew;

		varying vec2 vUv;

		vec4 when_gt( vec4 x, float y ) {

			return max( sign( x - y ), 0.0 );

		}

		void main() {

			vec4 texelOld = texture2D( tOld, vUv );
			vec4 texelNew = texture2D( tNew, vUv );

			texelOld *= damp * when_gt( texelOld, 0.1 );

			gl_FragColor = max(texelNew, texelOld);

		}`};
});
