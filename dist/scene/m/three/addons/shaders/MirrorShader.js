__scene.define("three/addons/shaders/MirrorShader.js",[],{},function(require,module,exports){var v=Object.defineProperty;var s=Object.getOwnPropertyDescriptor;var a=Object.getOwnPropertyNames;var n=Object.prototype.hasOwnProperty;var t=(i,e)=>{for(var o in e)v(i,o,{get:e[o],enumerable:!0})},l=(i,e,o,f)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of a(e))!n.call(i,r)&&r!==o&&v(i,r,{get:()=>e[r],enumerable:!(f=s(e,r))||f.enumerable});return i};var d=i=>l(v({},"__esModule",{value:!0}),i);var u={};t(u,{MirrorShader:()=>p});module.exports=d(u);const p={name:"MirrorShader",uniforms:{tDiffuse:{value:null},side:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform int side;

		varying vec2 vUv;

		void main() {

			vec2 p = vUv;
			if (side == 0){
				if (p.x > 0.5) p.x = 1.0 - p.x;
			}else if (side == 1){
				if (p.x < 0.5) p.x = 1.0 - p.x;
			}else if (side == 2){
				if (p.y < 0.5) p.y = 1.0 - p.y;
			}else if (side == 3){
				if (p.y > 0.5) p.y = 1.0 - p.y;
			}
			vec4 color = texture2D(tDiffuse, p);
			gl_FragColor = color;

		}`};
});
