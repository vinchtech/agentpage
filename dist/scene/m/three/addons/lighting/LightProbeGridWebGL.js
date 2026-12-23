__scene.define("three/addons/lighting/LightProbeGridWebGL.js",["three","three/addons/lighting/LightProbeGridUtils.js"],{"./LightProbeGridUtils.js":"three/addons/lighting/LightProbeGridUtils.js"},function(require,module,exports){var A=Object.defineProperty;var Y=Object.getOwnPropertyDescriptor;var O=Object.getOwnPropertyNames;var j=Object.prototype.hasOwnProperty;var J=(n,e)=>{for(var i in e)A(n,i,{get:e[i],enumerable:!0})},K=(n,e,i,o)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of O(e))!j.call(n,r)&&r!==i&&A(n,r,{get:()=>e[r],enumerable:!(o=Y(e,r))||o.enumerable});return n};var Q=n=>K(A({},"__esModule",{value:!0}),n);var ie={};J(ie,{LightProbeGridWebGL:()=>V});module.exports=Q(ie);var t=require("three"),L=require("./LightProbeGridUtils.js");let p=null,M=null,F=null,R=null,W=0,P=null,v=null,G=null,X=0,D=0,N=0,m=null,k=0;const Z=new t.Vector3,H=new t.Vector3,B=new t.Box3;let b=null;const S=1;class V extends t.Light{constructor(e=1,i=1,o=1,r,a,c){super(16777215,1),this.isLightProbeGrid=!0,this.type="LightProbeGridWebGL",this.width=e,this.height=i,this.depth=o,this.resolution=new t.Vector3(r!==void 0?r:Math.max(1,Math.round(e)),a!==void 0?a:Math.max(1,Math.round(i)),c!==void 0?c:Math.max(1,Math.round(o))),this.boundingBox=new t.Box3,this.priority=0,this.texture=null,this._renderTarget=null,this._bounceTarget=null,this._bouncePass=-1,this.updateBoundingBox()}getProbePosition(e,i,o,r){const a=this.position,c=this.resolution,s=this.width,h=this.height,l=this.depth;return r.set(a.x-s/2+(e+.5)*s/c.x,a.y-h/2+(i+.5)*h/c.y,a.z-l/2+(o+.5)*l/c.z),r}updateBoundingBox(){H.set(this.width,this.height,this.depth),this.boundingBox.setFromCenterAndSize(this.position,H)}bake(e,i,o={}){const r=this.resolution,a=r.x*r.y*r.z,{bounces:c=0,start:s=0,count:h=a-s,pass:l=0}=o,f=s+h;if(!Number.isInteger(s)||!Number.isInteger(h)||s<0||h<0||f>a)throw new RangeError("THREE.LightProbeGridWebGL: Invalid probe range.");if(!Number.isInteger(l)||l<0||!Number.isInteger(c)||c<0)throw new RangeError("THREE.LightProbeGridWebGL: Pass and bounce counts must be non-negative integers.");if(c>0&&h!==a)throw new RangeError("THREE.LightProbeGridWebGL: For ranged baking, use pass instead of bounces.");if(h===0)return;if(l>0&&s>0&&this._bouncePass!==l)throw new Error("THREE.LightProbeGridWebGL: Start each indirect pass at probe 0.");this._ensureTextures(),this.updateBoundingBox(),te(o),re(a),ee();const d=e.getRenderTarget(),u=e.getActiveCubeFace(),T=e.getActiveMipmapLevel(),_=e.autoClear,g=e.xr.enabled,C=e.shadowMap.autoUpdate,w=i.matrixWorldAutoUpdate,y=this.visible,E=this.texture,x=this._renderTarget,I=x.viewport.clone();let z=null;try{this.visible=!0,w===!0&&(i.updateMatrixWorld(!0),i.matrixWorldAutoUpdate=!1),z=(0,L.replaceSunLights)(i),e.shadowMap.autoUpdate=!1,e.shadowMap.needsUpdate=!0;for(let U=l;U<=l+c;U++)this._updateBakeTexture(e,U,s),this._captureProbes(e,i,s,f),this._repackProbes(e,s,f)}finally{x.viewport.copy(I),e.setRenderTarget(d,u,T),e.autoClear=_,e.xr.enabled=g,e.shadowMap.autoUpdate=C,z!==null&&(0,L.restoreSunLights)(i,z),i.matrixWorldAutoUpdate=w,this.visible=y,this.texture=E}}_updateBakeTexture(e,i,o){if(i===0){this.texture=b,o===0&&(this._bouncePass=-1);return}if(o===0){const r=this._renderTarget;this._bounceTarget===null&&(this._bounceTarget=r.clone()),e.initRenderTarget(r),e.initRenderTarget(this._bounceTarget),B.min.set(0,0,0),B.max.set(r.width,r.height,r.depth),e.copyTextureToTexture(r.texture,this._bounceTarget.texture,B),this._bouncePass=i}this.texture=this._bounceTarget.texture}_captureProbes(e,i,o,r){const{x:a,y:c,z:s}=this.resolution,h=a*s;F.material=R,R.uniforms.envMap.value=v.texture;for(let l=o;l<r;l++){const f=l%a,d=Math.floor(l/h),u=Math.floor(l/a)%s;this.getProbePosition(f,d,u,Z),G.position.copy(Z),e.autoClear=!0,G.update(e,i);const T=f+d*a+u*a*c;e.autoClear=!1,m.viewport.set(0,T,9,1),e.setRenderTarget(m),e.render(p,M)}}_repackProbes(e,i,o){const{x:r,y:a,z:c}=this.resolution,s=r*c,h=Math.floor(i/s),l=Math.floor(o/s),f=c+2*S,d=this._renderTarget;for(const u of P)u.uniforms.batchTexture.value=m.texture,u.uniforms.resolution.value.copy(this.resolution);for(let u=0;u<c;u++){const T=h*r+t.MathUtils.clamp(i%s-u*r,0,r),_=l*r+t.MathUtils.clamp(o%s-u*r,0,r);for(let g=T;g<_;){const C=g%r,w=Math.floor(g/r),y=Math.min(r-C,_-g);let E=1;y===r&&(E=Math.min(a-w,Math.floor((_-g)/r))),d.viewport.set(C,w,y,E);for(let x=0;x<7;x++){F.material=P[x],F.material.uniforms.sliceZ.value=u;const I=x*f;e.setRenderTarget(d,I+S+u),e.render(p,M),u===0&&(e.setRenderTarget(d,I),e.render(p,M)),u===c-1&&(e.setRenderTarget(d,I+S+c),e.render(p,M))}g+=y*E}}}_ensureTextures(){if(this._renderTarget!==null)return;const e=this.resolution,i=e.x,o=e.y,a=7*(e.z+2*S),c=new t.WebGL3DRenderTarget(i,o,a,{format:t.RGBAFormat,type:t.HalfFloatType,minFilter:t.LinearFilter,magFilter:t.LinearFilter,generateMipmaps:!1,depthBuffer:!1});this._renderTarget=c,this.texture=c.texture}dispose(){this._bounceTarget!==null&&(this._bounceTarget.dispose(),this._bounceTarget=null,this._bouncePass=-1),this._renderTarget!==null&&(this._renderTarget.dispose(),this._renderTarget=null,this.texture=null),super.dispose()}}function q(){p===null&&(M=new t.OrthographicCamera(-1,1,1,-1,0,1),F=new t.Mesh(new t.PlaneGeometry(2,2)),p=new t.Scene,p.add(F))}function $(n){q(),n!==W&&(R!==null&&R.dispose(),R=new t.ShaderMaterial({precision:"highp",defines:{CUBEMAP_SIZE:n},uniforms:{envMap:{value:null}},vertexShader:`
				void main() {
					gl_Position = vec4( position.xy, 0.0, 1.0 );
				}
			`,fragmentShader:`
				#include <common>

				uniform samplerCube envMap;

				void main() {

					int coefIndex = int( gl_FragCoord.x );

					vec3 accum0 = vec3( 0.0 );
					vec3 accum1 = vec3( 0.0 );
					vec3 accum2 = vec3( 0.0 );
					vec3 accum3 = vec3( 0.0 );
					vec3 accum4 = vec3( 0.0 );
					vec3 accum5 = vec3( 0.0 );
					vec3 accum6 = vec3( 0.0 );
					vec3 accum7 = vec3( 0.0 );
					vec3 accum8 = vec3( 0.0 );
					float totalWeight = 0.0;
					float pixelSize = 2.0 / float( CUBEMAP_SIZE );

					for ( int face = 0; face < 6; face ++ ) {

						for ( int iy = 0; iy < CUBEMAP_SIZE; iy ++ ) {

							for ( int ix = 0; ix < CUBEMAP_SIZE; ix ++ ) {

								// WebGL cubemaps have a left-handed orientation (flip = -1)
								float col = ( float( ix ) + 0.5 ) * pixelSize - 1.0;
								float row = 1.0 - ( float( iy ) + 0.5 ) * pixelSize;

								vec3 coord;

								if ( face == 0 ) coord = vec3( 1.0, row, -col );
								else if ( face == 1 ) coord = vec3( -1.0, row, col );
								else if ( face == 2 ) coord = vec3( col, 1.0, -row );
								else if ( face == 3 ) coord = vec3( col, -1.0, row );
								else if ( face == 4 ) coord = vec3( col, row, 1.0 );
								else coord = vec3( -col, row, -1.0 );

								float lengthSq = dot( coord, coord );
								float weight = 4.0 / ( sqrt( lengthSq ) * lengthSq );
								totalWeight += weight;

								vec3 dir = normalize( coord );
								vec3 cw = textureLod( envMap, coord, 0.0 ).rgb * weight;

								// band 0
								accum0 += cw * 0.282095;

								// band 1
								accum1 += cw * ( 0.488603 * dir.y );
								accum2 += cw * ( 0.488603 * dir.z );
								accum3 += cw * ( 0.488603 * dir.x );

								// band 2
								accum4 += cw * ( 1.092548 * ( dir.x * dir.y ) );
								accum5 += cw * ( 1.092548 * ( dir.y * dir.z ) );
								accum6 += cw * ( 0.315392 * ( 3.0 * dir.z * dir.z - 1.0 ) );
								accum7 += cw * ( 1.092548 * ( dir.x * dir.z ) );
								accum8 += cw * ( 0.546274 * ( dir.x * dir.x - dir.y * dir.y ) );

							}

						}

					}

					float norm = 4.0 * PI / totalWeight;

					vec3 accum;
					if ( coefIndex == 0 ) accum = accum0;
					else if ( coefIndex == 1 ) accum = accum1;
					else if ( coefIndex == 2 ) accum = accum2;
					else if ( coefIndex == 3 ) accum = accum3;
					else if ( coefIndex == 4 ) accum = accum4;
					else if ( coefIndex == 5 ) accum = accum5;
					else if ( coefIndex == 6 ) accum = accum6;
					else if ( coefIndex == 7 ) accum = accum7;
					else accum = accum8;

					gl_FragColor = vec4( accum * norm, 1.0 );

				}
			`}),W=n)}function ee(){if(P!==null)return;q();const n=`
		void main() {
			gl_Position = vec4( position.xy, 0.0, 1.0 );
		}
	`;P=[];for(let e=0;e<7;e++)P[e]=new t.ShaderMaterial({precision:"highp",defines:{TEXTURE_INDEX:e},uniforms:{batchTexture:{value:null},resolution:{value:new t.Vector3},sliceZ:{value:0}},vertexShader:n,fragmentShader:`
				uniform sampler2D batchTexture;
				uniform vec3 resolution;
				uniform int sliceZ;

				void main() {

					int ix = int( gl_FragCoord.x );
					int iy = int( gl_FragCoord.y );
					int iz = sliceZ;

					int probeIndex = ix + iy * int( resolution.x ) + iz * int( resolution.x ) * int( resolution.y );

					// Read 9 SH coefficients from the batch texture row
					vec4 c0 = texelFetch( batchTexture, ivec2( 0, probeIndex ), 0 );
					vec4 c1 = texelFetch( batchTexture, ivec2( 1, probeIndex ), 0 );
					vec4 c2 = texelFetch( batchTexture, ivec2( 2, probeIndex ), 0 );
					vec4 c3 = texelFetch( batchTexture, ivec2( 3, probeIndex ), 0 );
					vec4 c4 = texelFetch( batchTexture, ivec2( 4, probeIndex ), 0 );
					vec4 c5 = texelFetch( batchTexture, ivec2( 5, probeIndex ), 0 );
					vec4 c6 = texelFetch( batchTexture, ivec2( 6, probeIndex ), 0 );
					vec4 c7 = texelFetch( batchTexture, ivec2( 7, probeIndex ), 0 );
					vec4 c8 = texelFetch( batchTexture, ivec2( 8, probeIndex ), 0 );

					// Pack into the output format for this texture index
					#if TEXTURE_INDEX == 0
						gl_FragColor = vec4( c0.rgb, c1.r );
					#elif TEXTURE_INDEX == 1
						gl_FragColor = vec4( c1.gb, c2.rg );
					#elif TEXTURE_INDEX == 2
						gl_FragColor = vec4( c2.b, c3.rgb );
					#elif TEXTURE_INDEX == 3
						gl_FragColor = vec4( c4.rgb, c5.r );
					#elif TEXTURE_INDEX == 4
						gl_FragColor = vec4( c5.gb, c6.rg );
					#elif TEXTURE_INDEX == 5
						gl_FragColor = vec4( c6.b, c7.rgb );
					#else
						gl_FragColor = vec4( c8.rgb, 0.0 );
					#endif

				}
			`})}function te(n){b===null&&(b=new t.Data3DTexture(new Uint16Array(4),1,1,1),b.type=t.HalfFloatType,b.minFilter=t.LinearFilter,b.magFilter=t.LinearFilter,b.needsUpdate=!0);const{cubemapSize:e=8,near:i=.1,far:o=100}=n;(v===null||e!==X||i!==D||o!==N)&&(v!==null&&v.dispose(),v=new t.WebGLCubeRenderTarget(e,{type:t.HalfFloatType}),G=new t.CubeCamera(i,o,v),X=e,D=i,N=o),$(e)}function re(n){(m===null||k!==n)&&(m!==null&&m.dispose(),m=new t.WebGLRenderTarget(9,n,{type:t.HalfFloatType,minFilter:t.NearestFilter,magFilter:t.NearestFilter,depthBuffer:!1}),k=n)}
});
