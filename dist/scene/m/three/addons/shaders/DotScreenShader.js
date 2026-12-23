__scene.define("three/addons/shaders/DotScreenShader.js",["three"],{},function(require,module,exports){var o=Object.defineProperty;var l=Object.getOwnPropertyDescriptor;var c=Object.getOwnPropertyNames;var s=Object.prototype.hasOwnProperty;var f=(r,e)=>{for(var t in e)o(r,t,{get:e[t],enumerable:!0})},u=(r,e,t,v)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of c(e))!s.call(r,a)&&a!==t&&o(r,a,{get:()=>e[a],enumerable:!(v=l(e,a))||v.enumerable});return r};var m=r=>u(o({},"__esModule",{value:!0}),r);var g={};f(g,{DotScreenShader:()=>i});module.exports=m(g);var n=require("three");const i={name:"DotScreenShader",uniforms:{tDiffuse:{value:null},tSize:{value:new n.Vector2(256,256)},center:{value:new n.Vector2(.5,.5)},angle:{value:1.57},scale:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform vec2 center;
		uniform float angle;
		uniform float scale;
		uniform vec2 tSize;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		float pattern() {

			float s = sin( angle ), c = cos( angle );

			vec2 tex = vUv * tSize - center;
			vec2 point = vec2( c * tex.x - s * tex.y, s * tex.x + c * tex.y ) * scale;

			return ( sin( point.x ) * sin( point.y ) ) * 4.0;

		}

		void main() {

			vec4 color = texture2D( tDiffuse, vUv );

			// the threshold below assumes display-referred values, so the linear input is converted first

			float average = ( color.r + color.g + color.b ) / 3.0;
			average = sRGBTransferOETF( vec4( max( average, 0.0 ) ) ).r;

			gl_FragColor = vec4( vec3( clamp( average * 10.0 - 5.0 + pattern(), 0.0, 1.0 ) ), color.a );

		}`};
});
