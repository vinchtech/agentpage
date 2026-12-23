__scene.define("three/addons/modifiers/CurveModifier.js",["three"],{},function(require,module,exports){var x=Object.defineProperty;var d=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var T=Object.prototype.hasOwnProperty;var A=(r,e)=>{for(var t in e)x(r,t,{get:e[t],enumerable:!0})},S=(r,e,t,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of y(e))!T.call(r,i)&&i!==t&&x(r,i,{get:()=>e[i],enumerable:!(n=d(e,i))||n.enumerable});return r};var F=r=>S(x({},"__esModule",{value:!0}),r);var P={};A(P,{Flow:()=>g,InstancedFlow:()=>b});module.exports=F(P);var a=require("three");const m=4,p=1024,u=4;function L(r=1){const e=new Uint16Array(p*u*r*m),t=new a.DataTexture(e,p,u*r,a.RGBAFormat,a.HalfFloatType);return t.wrapS=a.RepeatWrapping,t.wrapY=a.RepeatWrapping,t.magFilter=a.LinearFilter,t.minFilter=a.LinearFilter,t.needsUpdate=!0,t}function M(r,e,t=0){const n=Math.floor(p*(u/4));e.arcLengthDivisions=n/2,e.updateArcLengths();const i=e.getSpacedPoints(n),f=e.computeFrenetFrames(n,!0);for(let o=0;o<n;o++){const l=Math.floor(o/p),c=o%p;let s=i[o];h(r,c,s.x,s.y,s.z,0+l+u*t),s=f.tangents[o],h(r,c,s.x,s.y,s.z,1+l+u*t),s=f.normals[o],h(r,c,s.x,s.y,s.z,2+l+u*t),s=f.binormals[o],h(r,c,s.x,s.y,s.z,3+l+u*t)}r.needsUpdate=!0}function h(r,e,t,n,i,f){const o=r.image,{data:l}=o,c=m*p*f;l[e*m+c+0]=a.DataUtils.toHalfFloat(t),l[e*m+c+1]=a.DataUtils.toHalfFloat(n),l[e*m+c+2]=a.DataUtils.toHalfFloat(i),l[e*m+c+3]=a.DataUtils.toHalfFloat(1)}function _(r){return{spineTexture:{value:r},pathOffset:{type:"f",value:0},pathSegment:{type:"f",value:1},spineOffset:{type:"f",value:161},spineLength:{type:"f",value:400},flow:{type:"i",value:1}}}function v(r,e,t=1){r.__ok||(r.__ok=!0,r.onBeforeCompile=n=>{if(n.__modified)return;n.__modified=!0,Object.assign(n.uniforms,e);const i=`
		uniform sampler2D spineTexture;
		uniform float pathOffset;
		uniform float pathSegment;
		uniform float spineOffset;
		uniform float spineLength;
		uniform int flow;

		float textureLayers = ${u*t}.;
		float textureStacks = ${u/4}.;

		${n.vertexShader}
		`.replace("#include <beginnormal_vertex>","").replace("#include <defaultnormal_vertex>","").replace("#include <begin_vertex>","").replace(/void\s*main\s*\(\)\s*\{/,`
void main() {
#include <beginnormal_vertex>

vec4 worldPos = modelMatrix * vec4(position, 1.);

bool bend = flow > 0;
float xWeight = bend ? 0. : 1.;

#ifdef USE_INSTANCING
float pathOffsetFromInstanceMatrix = instanceMatrix[3][2];
float spineLengthFromInstanceMatrix = instanceMatrix[3][0];
float spinePortion = bend ? (worldPos.x + spineOffset) / spineLengthFromInstanceMatrix : 0.;
float mt = (spinePortion * pathSegment + pathOffset + pathOffsetFromInstanceMatrix)*textureStacks;
#else
float spinePortion = bend ? (worldPos.x + spineOffset) / spineLength : 0.;
float mt = (spinePortion * pathSegment + pathOffset)*textureStacks;
#endif

mt = mod(mt, textureStacks);
float rowOffset = floor(mt);

#ifdef USE_INSTANCING
rowOffset += instanceMatrix[3][1] * ${u}.;
#endif

vec3 spinePos = texture2D(spineTexture, vec2(mt, (0. + rowOffset + 0.5) / textureLayers)).xyz;
vec3 a =        texture2D(spineTexture, vec2(mt, (1. + rowOffset + 0.5) / textureLayers)).xyz;
vec3 b =        texture2D(spineTexture, vec2(mt, (2. + rowOffset + 0.5) / textureLayers)).xyz;
vec3 c =        texture2D(spineTexture, vec2(mt, (3. + rowOffset + 0.5) / textureLayers)).xyz;
mat3 basis = mat3(a, b, c);

vec3 transformed = basis
	* vec3(worldPos.x * xWeight, worldPos.y * 1., worldPos.z * 1.)
	+ spinePos;

vec3 transformedNormal = normalMatrix * (basis * objectNormal);
			`).replace("#include <project_vertex>",`vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
				gl_Position = projectionMatrix * mvPosition;`);n.vertexShader=i})}class g{constructor(e,t=1){const n=e.clone(),i=L(t),f=_(i);n.traverse(function(o){if(o instanceof a.Mesh||o instanceof a.InstancedMesh)if(Array.isArray(o.material)){const l=[];for(const c of o.material){const s=c.clone();v(s,f,t),l.push(s)}o.material=l}else o.material=o.material.clone(),v(o.material,f,t)}),this.curveArray=new Array(t),this.curveLengthArray=new Array(t),this.object3D=n,this.splineTexture=i,this.uniforms=f}updateCurve(e,t){if(e>=this.curveArray.length)throw Error("Flow: Index out of range.");const n=t.getLength();this.uniforms.spineLength.value=n,this.curveLengthArray[e]=n,this.curveArray[e]=t,M(this.splineTexture,t,e)}moveAlongCurve(e){this.uniforms.pathOffset.value+=e}}const w=new a.Matrix4;class b extends g{constructor(e,t,n,i){const f=new a.InstancedMesh(n,i,e);f.instanceMatrix.setUsage(a.DynamicDrawUsage),f.frustumCulled=!1,super(f,t),this.offsets=new Array(e).fill(0),this.whichCurve=new Array(e).fill(0)}writeChanges(e){w.makeTranslation(this.curveLengthArray[this.whichCurve[e]],this.whichCurve[e],this.offsets[e]),this.object3D.setMatrixAt(e,w),this.object3D.instanceMatrix.needsUpdate=!0}moveIndividualAlongCurve(e,t){this.offsets[e]+=t,this.writeChanges(e)}setCurve(e,t){if(isNaN(t))throw Error("InstancedFlow: Curve index being set is Not a Number (NaN).");this.whichCurve[e]=t,this.writeChanges(e)}}
});
