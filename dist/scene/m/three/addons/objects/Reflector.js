__scene.define("three/addons/objects/Reflector.js",["three"],{},function(require,module,exports){var U=Object.defineProperty;var D=Object.getOwnPropertyDescriptor;var z=Object.getOwnPropertyNames;var V=Object.prototype.hasOwnProperty;var k=(c,i)=>{for(var n in i)U(c,n,{get:i[n],enumerable:!0})},B=(c,i,n,l)=>{if(i&&typeof i=="object"||typeof i=="function")for(let d of z(i))!V.call(c,d)&&d!==n&&U(c,d,{get:()=>i[d],enumerable:!(l=D(i,d))||l.enumerable});return c};var H=c=>B(U({},"__esModule",{value:!0}),c);var I={};k(I,{Reflector:()=>M});module.exports=H(I);var e=require("three");class M extends e.Mesh{constructor(i,n={}){super(i),this.isReflector=!0,this.type="Reflector",this.forceUpdate=!1,this._reflectionCameras=new WeakMap;const l=this,d=n.color!==void 0?new e.Color(n.color):new e.Color(8355711),P=n.textureWidth||512,F=n.textureHeight||512,S=n.clipBias||0,h=n.shader||M.ReflectorShader,j=n.multisample!==void 0?n.multisample:4,m=new e.Plane,u=new e.Vector3,p=new e.Vector3,C=new e.Vector3,v=new e.Matrix4,w=new e.Vector3(0,0,-1),o=new e.Vector4,g=new e.Vector3,y=new e.Vector3,s=new e.Vector4,b=new e.Matrix4,R=new e.WebGLRenderTarget(P,F,{samples:j,type:e.HalfFloatType}),W=new e.ShaderMaterial({name:h.name!==void 0?h.name:"unspecified",uniforms:e.UniformsUtils.clone(h.uniforms),fragmentShader:h.fragmentShader,vertexShader:h.vertexShader});W.uniforms.tDiffuse.value=R.texture,W.uniforms.color.value=d,W.uniforms.textureMatrix.value=b,this.material=W,this.onBeforeRender=function(t,x,f){const a=this.getReflectionCamera(f);if(p.setFromMatrixPosition(l.matrixWorld),C.setFromMatrixPosition(f.matrixWorld),v.extractRotation(l.matrixWorld),u.set(0,0,1),u.applyMatrix4(v),g.subVectors(p,C),g.dot(u)>0===!0&&this.forceUpdate===!1)return;g.reflect(u).negate(),g.add(p),v.extractRotation(f.matrixWorld),w.set(0,0,-1),w.applyMatrix4(v),w.add(C),y.subVectors(p,w),y.reflect(u).negate(),y.add(p),a.position.copy(g),a.up.set(0,1,0),a.up.applyMatrix4(v),a.up.reflect(u),a.lookAt(y),a.far=f.far,a.updateMatrixWorld(),a.projectionMatrix.copy(f.projectionMatrix),a.projectionMatrix.elements[8]*=-1,a.projectionMatrix.elements[12]*=-1,b.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),b.multiply(a.projectionMatrix),b.multiply(a.matrixWorldInverse),b.multiply(l.matrixWorld),m.setFromNormalAndCoplanarPoint(u,p),m.applyMatrix4(a.matrixWorldInverse),o.set(m.normal.x,m.normal.y,m.normal.z,m.constant);const r=a.projectionMatrix;a.isOrthographicCamera?(s.x=(Math.sign(o.x)+r.elements[8])/r.elements[0],s.y=(Math.sign(o.y)+r.elements[9])/r.elements[5],s.z=-f.far,s.w=1):(s.x=(Math.sign(o.x)+r.elements[8])/r.elements[0],s.y=(Math.sign(o.y)+r.elements[9])/r.elements[5],s.z=-1,s.w=(1+r.elements[10])/r.elements[14]),o.multiplyScalar(2/o.dot(s)),r.elements[2]=o.x,r.elements[6]=o.y,a.isOrthographicCamera?(r.elements[10]=o.z-S,r.elements[14]=o.w-1):(r.elements[10]=o.z+1-S,r.elements[14]=o.w),l.visible=!1;const O=t.getRenderTarget(),T=t.xr.enabled,A=t.shadowMap.autoUpdate;t.xr.enabled=!1,t.shadowMap.autoUpdate=!1,t.setRenderTarget(R),t.state.buffers.depth.setMask(!0),t.autoClear===!1&&t.clear(),t.render(x,a),t.xr.enabled=T,t.shadowMap.autoUpdate=A,t.setRenderTarget(O);const _=f.viewport;_!==void 0&&t.state.viewport(_),l.visible=!0,this.forceUpdate=!1},this.getRenderTarget=function(){return R},this.dispose=()=>{super.dispose(),R.dispose(),l.material.dispose()},this.getReflectionCamera=function(t){let x=this._reflectionCameras.get(t);return x===void 0&&(x=t.clone(),this._reflectionCameras.set(t,x)),x}}}M.ReflectorShader={name:"ReflectorShader",uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};
});
