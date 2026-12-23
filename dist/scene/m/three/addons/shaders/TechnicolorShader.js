__scene.define("three/addons/shaders/TechnicolorShader.js",[],{},function(require,module,exports){var t=Object.defineProperty;var a=Object.getOwnPropertyDescriptor;var x=Object.getOwnPropertyNames;var c=Object.prototype.hasOwnProperty;var l=(v,e)=>{for(var r in e)t(v,r,{get:e[r],enumerable:!0})},f=(v,e,r,o)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of x(e))!c.call(v,i)&&i!==r&&t(v,i,{get:()=>e[i],enumerable:!(o=a(e,i))||o.enumerable});return v};var u=v=>f(t({},"__esModule",{value:!0}),v);var g={};l(g,{TechnicolorShader:()=>n});module.exports=u(g);const n={name:"TechnicolorShader",uniforms:{tDiffuse:{value:null}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		varying vec2 vUv;

		void main() {

			vec4 tex = texture2D( tDiffuse, vec2( vUv.x, vUv.y ) );
			vec4 newTex = vec4(tex.r, (tex.g + tex.b) * .5, (tex.g + tex.b) * .5, 1.0);

			gl_FragColor = newTex;

		}`};
});
