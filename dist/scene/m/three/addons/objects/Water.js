__scene.define("three/addons/objects/Water.js",["three"],{},function(require,module,exports){var _=Object.defineProperty;var q=Object.getOwnPropertyDescriptor;var I=Object.getOwnPropertyNames;var G=Object.prototype.hasOwnProperty;var X=(u,i)=>{for(var t in i)_(u,t,{get:i[t],enumerable:!0})},J=(u,i,t,n)=>{if(i&&typeof i=="object"||typeof i=="function")for(let c of I(i))!G.call(u,c)&&c!==t&&_(u,c,{get:()=>i[c],enumerable:!(n=q(i,c))||n.enumerable});return u};var K=u=>J(_({},"__esModule",{value:!0}),u);var O={};X(O,{Water:()=>P});module.exports=K(O);var e=require("three");class P extends e.Mesh{constructor(i,t={}){super(i),this.isWater=!0;const n=this,c=t.textureWidth!==void 0?t.textureWidth:512,W=t.textureHeight!==void 0?t.textureHeight:512,N=t.clipBias!==void 0?t.clipBias:0,D=t.alpha!==void 0?t.alpha:1,z=t.time!==void 0?t.time:0,F=t.waterNormals!==void 0?t.waterNormals:null,R=t.sunDirection!==void 0?t.sunDirection:new e.Vector3(.70707,.70707,0),L=new e.Color(t.sunColor!==void 0?t.sunColor:16777215),k=new e.Color(t.waterColor!==void 0?t.waterColor:8355711),b=t.eye!==void 0?t.eye:new e.Vector3(0,0,0),U=t.distortionScale!==void 0?t.distortionScale:20,j=t.side!==void 0?t.side:e.FrontSide,E=t.fog!==void 0?t.fog:!1,d=new e.Plane,m=new e.Vector3,f=new e.Vector3,S=new e.Vector3,x=new e.Matrix4,h=new e.Vector3(0,0,-1),s=new e.Vector4,p=new e.Vector3,w=new e.Vector3,g=new e.Vector4,M=new e.Matrix4,o=new e.PerspectiveCamera,C=new e.WebGLRenderTarget(c,W,{type:e.HalfFloatType}),y={name:"MirrorShader",uniforms:e.UniformsUtils.merge([e.UniformsLib.fog,e.UniformsLib.lights,{normalSampler:{value:null},mirrorSampler:{value:null},alpha:{value:1},time:{value:0},size:{value:1},distortionScale:{value:20},textureMatrix:{value:new e.Matrix4},sunColor:{value:new e.Color(8355711)},sunDirection:{value:new e.Vector3(.70707,.70707,0)},eye:{value:new e.Vector3},waterColor:{value:new e.Color(5592405)}}]),vertexShader:`
				uniform mat4 textureMatrix;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				#include <common>
				#include <fog_pars_vertex>
				#include <shadowmap_pars_vertex>
				#include <logdepthbuf_pars_vertex>

				void main() {
					mirrorCoord = modelMatrix * vec4( position, 1.0 );
					worldPosition = mirrorCoord.xyzw;
					mirrorCoord = textureMatrix * mirrorCoord;
					vec4 mvPosition =  modelViewMatrix * vec4( position, 1.0 );
					gl_Position = projectionMatrix * mvPosition;

				#include <beginnormal_vertex>
				#include <defaultnormal_vertex>
				#include <logdepthbuf_vertex>
				#include <fog_vertex>
				#include <shadowmap_vertex>
			}`,fragmentShader:`
				uniform sampler2D mirrorSampler;
				uniform float alpha;
				uniform float time;
				uniform float size;
				uniform float distortionScale;
				uniform sampler2D normalSampler;
				uniform vec3 sunColor;
				uniform vec3 sunDirection;
				uniform vec3 eye;
				uniform vec3 waterColor;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				vec4 getNoise( vec2 uv ) {
					vec2 uv0 = uv * ( 1.0 / 103.0 ) + time * vec2( 1.0 / 17.0, 1.0 / 29.0 );
					vec2 uv1 = uv * ( 1.0 / 107.0 ) - time * vec2( - 1.0 / 19.0, 1.0 / 31.0 );
					vec2 uv2 = uv * vec2( 1.0 / 8907.0, 1.0 / 9803.0 ) + time * vec2( 1.0 / 101.0, 1.0 / 97.0 );
					vec2 uv3 = uv * vec2( 1.0 / 1091.0, 1.0 / 1027.0 ) - time * vec2( 1.0 / 109.0, - 1.0 / 113.0 );
					vec4 noise = texture2D( normalSampler, uv0 ) +
						texture2D( normalSampler, uv1 ) +
						texture2D( normalSampler, uv2 ) +
						texture2D( normalSampler, uv3 );
					return noise * 0.5 - 1.0;
				}

				void sunLight( const vec3 surfaceNormal, const vec3 eyeDirection, float shiny, float spec, float diffuse, inout vec3 diffuseColor, inout vec3 specularColor ) {
					vec3 reflection = reflect( - sunDirection, surfaceNormal );
					float direction = max( 0.0, dot( eyeDirection, reflection ) );
					specularColor += pow( direction, shiny ) * sunColor * spec;
					diffuseColor += max( dot( sunDirection, surfaceNormal ), 0.0 ) * sunColor * diffuse;
				}

				#include <common>
				#include <packing>
				#include <bsdfs>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <lights_pars_begin>
				#include <shadowmap_pars_fragment>
				#include <shadowmask_pars_fragment>

				void main() {

					#include <logdepthbuf_fragment>
					vec4 noise = getNoise( worldPosition.xz * size );
					vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );

					vec3 diffuseLight = vec3(0.0);
					vec3 specularLight = vec3(0.0);

					vec3 worldToEye = eye - worldPosition.xyz;
					float invDistance = inversesqrt( dot( worldToEye, worldToEye ) );
					vec3 eyeDirection = worldToEye * invDistance;
					sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );

					vec2 viewRight = vec2( viewMatrix[ 0 ][ 0 ], viewMatrix[ 2 ][ 0 ] );
					vec2 normalTilt = vec2(
						surfaceNormal.x * viewRight.x + surfaceNormal.z * viewRight.y,
						surfaceNormal.z * viewRight.x - surfaceNormal.x * viewRight.y
					);
					vec2 distortion = - normalTilt * ( 0.001 + invDistance ) * distortionScale;
					vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );

					float theta = max( dot( eyeDirection, surfaceNormal ), 0.0 );
					float oneMinusTheta = 1.0 - theta;
					float oneMinusTheta2 = oneMinusTheta * oneMinusTheta;
					float reflectance = 0.02 + 0.98 * ( oneMinusTheta2 * oneMinusTheta2 * oneMinusTheta );
					vec3 scatter = theta * waterColor;
					float shadowMask = getShadowMask();
					vec3 albedo = mix( ( diffuseLight * 0.3 + scatter ) * shadowMask, reflectionSample + specularLight * shadowMask, reflectance );
					vec3 outgoingLight = albedo;
					gl_FragColor = vec4( outgoingLight, alpha );

					#include <tonemapping_fragment>
					#include <colorspace_fragment>
					#include <fog_fragment>	
				}`},a=new e.ShaderMaterial({name:y.name,uniforms:e.UniformsUtils.clone(y.uniforms),vertexShader:y.vertexShader,fragmentShader:y.fragmentShader,transparent:D<1,lights:!0,side:j,fog:E});a.uniforms.mirrorSampler.value=C.texture,a.uniforms.textureMatrix.value=M,a.uniforms.alpha.value=D,a.uniforms.time.value=z,a.uniforms.normalSampler.value=F,a.uniforms.sunColor.value=L,a.uniforms.waterColor.value=k,a.uniforms.sunDirection.value=R,a.uniforms.distortionScale.value=U,a.uniforms.eye.value=b,n.material=a,n.onBeforeRender=function(r,V,v){if(f.setFromMatrixPosition(n.matrixWorld),S.setFromMatrixPosition(v.matrixWorld),x.extractRotation(n.matrixWorld),m.set(0,0,1),m.applyMatrix4(x),p.subVectors(f,S),p.dot(m)>0)return;p.reflect(m).negate(),p.add(f),x.extractRotation(v.matrixWorld),h.set(0,0,-1),h.applyMatrix4(x),h.add(S),w.subVectors(f,h),w.reflect(m).negate(),w.add(f),o.position.copy(p),o.up.set(0,1,0),o.up.applyMatrix4(x),o.up.reflect(m),o.lookAt(w),o.far=v.far,o.updateMatrixWorld(),o.projectionMatrix.copy(v.projectionMatrix),M.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),M.multiply(o.projectionMatrix),M.multiply(o.matrixWorldInverse),d.setFromNormalAndCoplanarPoint(m,f),d.applyMatrix4(o.matrixWorldInverse),s.set(d.normal.x,d.normal.y,d.normal.z,d.constant);const l=o.projectionMatrix;g.x=(Math.sign(s.x)+l.elements[8])/l.elements[0],g.y=(Math.sign(s.y)+l.elements[9])/l.elements[5],g.z=-1,g.w=(1+l.elements[10])/l.elements[14],s.multiplyScalar(2/s.dot(g)),l.elements[2]=s.x,l.elements[6]=s.y,l.elements[10]=s.z+1-N,l.elements[14]=s.w,b.setFromMatrixPosition(v.matrixWorld);const A=r.getRenderTarget(),B=r.xr.enabled,H=r.shadowMap.autoUpdate;n.visible=!1,r.xr.enabled=!1,r.shadowMap.autoUpdate=!1,r.setRenderTarget(C),r.state.buffers.depth.setMask(!0),r.autoClear===!1&&r.clear(),r.render(V,o),n.visible=!0,r.xr.enabled=B,r.shadowMap.autoUpdate=H,r.setRenderTarget(A);const T=v.viewport;T!==void 0&&r.state.viewport(T)},this.dispose=()=>{super.dispose(),C.dispose(),n.material.dispose()}}}
});
