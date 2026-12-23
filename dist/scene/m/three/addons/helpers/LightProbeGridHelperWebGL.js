__scene.define("three/addons/helpers/LightProbeGridHelperWebGL.js",["three"],{},function(require,module,exports){var u=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var m=Object.getOwnPropertyNames;var y=Object.prototype.hasOwnProperty;var h=(o,e)=>{for(var t in e)u(o,t,{get:e[t],enumerable:!0})},b=(o,e,t,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of m(e))!y.call(o,r)&&r!==t&&u(o,r,{get:()=>e[r],enumerable:!(a=x(e,r))||a.enumerable});return o};var z=o=>b(u({},"__esModule",{value:!0}),o);var f={};h(f,{LightProbeGridHelperWebGL:()=>d});module.exports=z(f);var s=require("three");class d extends s.InstancedMesh{constructor(e,t=.12){const a=new s.SphereGeometry(t,16,16),r=new s.ShaderMaterial({uniforms:{probesSH:{value:null},probesResolution:{value:new s.Vector3}},vertexShader:`

				attribute vec3 instanceUVW;

				varying vec3 vWorldNormal;
				varying vec3 vUVW;

				void main() {

					vUVW = instanceUVW;
					vWorldNormal = normalize( mat3( modelMatrix ) * normal );
					gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );

				}

			`,fragmentShader:`

				precision highp sampler3D;

				uniform sampler3D probesSH;
				uniform vec3 probesResolution;

				varying vec3 vWorldNormal;
				varying vec3 vUVW;

				void main() {

					// Atlas UV mapping \u2014 must match lightprobes_pars_fragment.glsl.js
					float nz          = probesResolution.z;
					float paddedSlices = nz + 2.0;
					float atlasDepth  = 7.0 * paddedSlices;
					float uvZBase     = vUVW.z * nz + 1.0;

					vec4 s0 = textureLod( probesSH, vec3( vUVW.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
					vec4 s1 = textureLod( probesSH, vec3( vUVW.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
					vec4 s2 = textureLod( probesSH, vec3( vUVW.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
					vec4 s3 = textureLod( probesSH, vec3( vUVW.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
					vec4 s4 = textureLod( probesSH, vec3( vUVW.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
					vec4 s5 = textureLod( probesSH, vec3( vUVW.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
					vec4 s6 = textureLod( probesSH, vec3( vUVW.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );

					// Unpack 9 vec3 SH L2 coefficients

					vec3 c0 = s0.xyz;
					vec3 c1 = vec3( s0.w, s1.xy );
					vec3 c2 = vec3( s1.zw, s2.x );
					vec3 c3 = s2.yzw;
					vec3 c4 = s3.xyz;
					vec3 c5 = vec3( s3.w, s4.xy );
					vec3 c6 = vec3( s4.zw, s5.x );
					vec3 c7 = s5.yzw;
					vec3 c8 = s6.xyz;

					vec3 n = normalize( vWorldNormal );

					float x = n.x, y = n.y, z = n.z;

					// band 0
					vec3 result = c0 * 0.886227;

					// band 1,
					result += c1 * 2.0 * 0.511664 * y;
					result += c2 * 2.0 * 0.511664 * z;
					result += c3 * 2.0 * 0.511664 * x;

					// band 2,
					result += c4 * 2.0 * 0.429043 * x * y;
					result += c5 * 2.0 * 0.429043 * y * z;
					result += c6 * ( 0.743125 * z * z - 0.247708 );
					result += c7 * 2.0 * 0.429043 * x * z;
					result += c8 * 0.429043 * ( x * x - y * y );

					gl_FragColor = vec4( max( result, vec3( 0.0 ) ), 1.0 );

					#include <tonemapping_fragment>
					#include <colorspace_fragment>

				}

			`}),c=e.resolution,i=c.x*c.y*c.z;super(a,r,i),this.probes=e,this.type="LightProbeGridHelperWebGL",this.update()}update(){const e=this.probes,t=e.resolution,a=t.x*t.y*t.z;this.instanceMatrix.count!==a&&(this.instanceMatrix=new s.InstancedBufferAttribute(new Float32Array(a*16),16)),this.count=a;const r=new Float32Array(a*3),c=new s.Matrix4,i=new s.Vector3;let n=0;for(let l=0;l<t.z;l++)for(let v=0;v<t.y;v++)for(let p=0;p<t.x;p++)r[n*3]=(p+.5)/t.x,r[n*3+1]=(v+.5)/t.y,r[n*3+2]=(l+.5)/t.z,e.getProbePosition(p,v,l,i),c.makeTranslation(i.x,i.y,i.z),this.setMatrixAt(n,c),n++;this.instanceMatrix.needsUpdate=!0,this.geometry.setAttribute("instanceUVW",new s.InstancedBufferAttribute(r,3)),this.material.uniforms.probesSH.value=e.texture,this.material.uniforms.probesResolution.value.copy(e.resolution)}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}}
});
