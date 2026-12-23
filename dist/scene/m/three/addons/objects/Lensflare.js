__scene.define("three/addons/objects/Lensflare.js",["three"],{},function(require,module,exports){var S=Object.defineProperty;var L=Object.getOwnPropertyDescriptor;var R=Object.getOwnPropertyNames;var j=Object.prototype.hasOwnProperty;var H=(n,i)=>{for(var o in i)S(n,o,{get:i[o],enumerable:!0})},N=(n,i,o,l)=>{if(i&&typeof i=="object"||typeof i=="function")for(let s of R(i))!j.call(n,s)&&s!==o&&S(n,s,{get:()=>i[s],enumerable:!(l=L(i,s))||l.enumerable});return n};var O=n=>N(S({},"__esModule",{value:!0}),n);var X={};H(X,{Lensflare:()=>a,LensflareElement:()=>g});module.exports=O(X);var e=require("three");class a extends e.Mesh{constructor(){super(a.Geometry,new e.MeshBasicMaterial({opacity:0,transparent:!0})),this.isLensflare=!0,this.type="Lensflare",this.frustumCulled=!1,this.renderOrder=1/0;const i=new e.Vector3,o=new e.Vector3,l=new e.FramebufferTexture(16,16),s=new e.FramebufferTexture(16,16);let B=e.UnsignedByteType;const c=a.Geometry,x=new e.RawShaderMaterial({uniforms:{scale:{value:null},screenPosition:{value:null}},vertexShader:`

				precision highp float;

				uniform vec3 screenPosition;
				uniform vec2 scale;

				attribute vec3 position;

				void main() {

					gl_Position = vec4( position.xy * scale + screenPosition.xy, screenPosition.z, 1.0 );

				}`,fragmentShader:`

				precision highp float;

				void main() {

					gl_FragColor = vec4( 1.0, 0.0, 1.0, 1.0 );

				}`,depthTest:!0,depthWrite:!1,transparent:!1}),w=new e.RawShaderMaterial({uniforms:{map:{value:l},scale:{value:null},screenPosition:{value:null}},vertexShader:`

				precision highp float;

				uniform vec3 screenPosition;
				uniform vec2 scale;

				attribute vec3 position;
				attribute vec2 uv;

				varying vec2 vUV;

				void main() {

					vUV = uv;

					gl_Position = vec4( position.xy * scale + screenPosition.xy, screenPosition.z, 1.0 );

				}`,fragmentShader:`

				precision highp float;

				uniform sampler2D map;

				varying vec2 vUV;

				void main() {

					gl_FragColor = texture2D( map, vUV );

				}`,depthTest:!1,depthWrite:!1,transparent:!1}),z=new e.Mesh(c,x),u=[],b=g.Shader,v=new e.RawShaderMaterial({name:b.name,uniforms:{map:{value:null},occlusionMap:{value:s},color:{value:new e.Color(16777215)},scale:{value:new e.Vector2},screenPosition:{value:new e.Vector3}},vertexShader:b.vertexShader,fragmentShader:b.fragmentShader,blending:e.AdditiveBlending,transparent:!0,depthWrite:!1}),C=new e.Mesh(c,v);this.addElement=function(r){u.push(r)};const P=new e.Vector2,p=new e.Vector2,M=new e.Box2,t=new e.Vector4;this.onBeforeRender=function(r,T,f){r.getCurrentViewport(t);const U=r.getRenderTarget(),V=U!==null?U.texture.type:e.UnsignedByteType;B!==V&&(l.dispose(),s.dispose(),l.type=s.type=V,B=V);const W=t.w/t.z,A=t.z/2,F=t.w/2;let m=16/t.w;if(P.set(m*W,m),M.min.set(t.x,t.y),M.max.set(t.x+(t.z-16),t.y+(t.w-16)),o.setFromMatrixPosition(this.matrixWorld),o.applyMatrix4(f.matrixWorldInverse),!(o.z>0)&&(i.copy(o).applyMatrix4(f.projectionMatrix),p.x=t.x+i.x*A+A-8,p.y=t.y+i.y*F+F-8,M.containsPoint(p))){r.copyFramebufferToTexture(l,p);let y=x.uniforms;y.scale.value=P,y.screenPosition.value=i,r.renderBufferDirect(f,null,c,x,z,null),r.copyFramebufferToTexture(s,p),y=w.uniforms,y.scale.value=P,y.screenPosition.value=i,r.renderBufferDirect(f,null,c,w,z,null);const I=-i.x*2,_=-i.y*2;for(let D=0,G=u.length;D<G;D++){const d=u[D],h=v.uniforms;h.color.value.copy(d.color),h.map.value=d.texture,h.screenPosition.value.x=i.x+I*d.distance,h.screenPosition.value.y=i.y+_*d.distance,m=d.size/t.w;const E=t.w/t.z;h.scale.value.set(m*E,m),v.uniformsNeedUpdate=!0,r.renderBufferDirect(f,null,c,v,C,null)}}},this.dispose=()=>{super.dispose(),x.dispose(),w.dispose(),v.dispose(),l.dispose(),s.dispose();for(let r=0,T=u.length;r<T;r++)u[r].texture.dispose()}}}class g{constructor(i,o=1,l=0,s=new e.Color(16777215)){this.texture=i,this.size=o,this.distance=l,this.color=s}}g.Shader={name:"LensflareElementShader",uniforms:{map:{value:null},occlusionMap:{value:null},color:{value:null},scale:{value:null},screenPosition:{value:null}},vertexShader:`

		precision highp float;

		uniform vec3 screenPosition;
		uniform vec2 scale;

		uniform sampler2D occlusionMap;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUV;
		varying float vVisibility;

		void main() {

			vUV = uv;

			vec2 pos = position.xy;

			vec4 visibility = texture2D( occlusionMap, vec2( 0.1, 0.1 ) );
			visibility += texture2D( occlusionMap, vec2( 0.5, 0.1 ) );
			visibility += texture2D( occlusionMap, vec2( 0.9, 0.1 ) );
			visibility += texture2D( occlusionMap, vec2( 0.9, 0.5 ) );
			visibility += texture2D( occlusionMap, vec2( 0.9, 0.9 ) );
			visibility += texture2D( occlusionMap, vec2( 0.5, 0.9 ) );
			visibility += texture2D( occlusionMap, vec2( 0.1, 0.9 ) );
			visibility += texture2D( occlusionMap, vec2( 0.1, 0.5 ) );
			visibility += texture2D( occlusionMap, vec2( 0.5, 0.5 ) );

			vVisibility =        visibility.r / 9.0;
			vVisibility *= 1.0 - visibility.g / 9.0;
			vVisibility *=       visibility.b / 9.0;

			gl_Position = vec4( ( pos * scale + screenPosition.xy ).xy, screenPosition.z, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D map;
		uniform vec3 color;

		varying vec2 vUV;
		varying float vVisibility;

		void main() {

			vec4 texture = texture2D( map, vUV );
			texture.a *= vVisibility;
			gl_FragColor = texture;
			gl_FragColor.rgb *= color;

		}`},a.Geometry=(function(){const n=new e.BufferGeometry,i=new Float32Array([-1,-1,0,0,0,1,-1,0,1,0,1,1,0,1,1,-1,1,0,0,1]),o=new e.InterleavedBuffer(i,5);return n.setIndex([0,1,2,0,2,3]),n.setAttribute("position",new e.InterleavedBufferAttribute(o,3,0,!1)),n.setAttribute("uv",new e.InterleavedBufferAttribute(o,2,3,!1)),n})();
});
