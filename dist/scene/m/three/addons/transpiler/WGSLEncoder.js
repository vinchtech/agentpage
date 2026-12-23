__scene.define("three/addons/transpiler/WGSLEncoder.js",["three/webgpu","three/addons/transpiler/AST.js","three/addons/transpiler/TranspilerUtils.js"],{"./AST.js":"three/addons/transpiler/AST.js","./TranspilerUtils.js":"three/addons/transpiler/TranspilerUtils.js"},function(require,module,exports){var x=Object.defineProperty;var E=Object.getOwnPropertyDescriptor;var d=Object.getOwnPropertyNames;var T=Object.prototype.hasOwnProperty;var S=(c,t)=>{for(var s in t)x(c,s,{get:t[s],enumerable:!0})},w=(c,t,s,e)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of d(t))!T.call(c,i)&&i!==s&&x(c,i,{get:()=>t[i],enumerable:!(e=E(t,i))||e.enumerable});return c};var W=c=>w(x({},"__esModule",{value:!0}),c);var D={};S(D,{default:()=>F});module.exports=W(D);var v=require("three/webgpu"),f=require("./AST.js"),h=require("./TranspilerUtils.js");const g={float:"f32",int:"i32",uint:"u32",bool:"bool",vec2:"vec2f",ivec2:"vec2i",uvec2:"vec2u",bvec2:"vec2b",vec3:"vec3f",ivec3:"vec3i",uvec3:"vec3u",bvec3:"vec3b",vec4:"vec4f",ivec4:"vec4i",uvec4:"vec4u",bvec4:"vec4b",mat3:"mat3x3<f32>",mat4:"mat4x4<f32>",texture:"texture_2d<f32>",textureCube:"texture_cube<f32>",texture3D:"texture_3d<f32>"},b={abs:"abs",acos:"acos",asin:"asin",atan:"atan",atan2:"atan2",ceil:"ceil",clamp:"clamp",cos:"cos",cross:"cross",degrees:"degrees",distance:"distance",dot:"dot",exp:"exp",exp2:"exp2",faceforward:"faceForward",floor:"floor",fract:"fract",inverse:"inverse",inversesqrt:"inverseSqrt",length:"length",log:"log",log2:"log2",max:"max",min:"min",mix:"mix",normalize:"normalize",pow:"pow",radians:"radians",reflect:"reflect",refract:"refract",round:"round",sign:"sign",sin:"sin",smoothstep:"smoothstep",sqrt:"sqrt",step:"step",tan:"tan",transpose:"transpose",trunc:"trunc",dFdx:"dpdx",dFdy:"dpdy",fwidth:"fwidth",texture:"textureSample",texture2D:"textureSample",texture3D:"textureSample",textureCube:"textureSample",textureLod:"textureSampleLevel",texelFetch:"textureLoad",textureGrad:"textureSampleGrad",floatBitsToInt:"bitcast<i32>",floatBitsToUint:"bitcast<u32>",intBitsToFloat:"bitcast<f32>",uintBitsToFloat:"bitcast<f32>"};class C{constructor(){this.tab="",this.functions=new Map,this.uniforms=[],this.varyings=[],this.structs=new Map,this.polyfills=new Map,this.groupIndex=0}getWgslType(t){return g[t]||t}emitExpression(t){if(!t)return"";let s;if(t.isAccessor){const e=this.uniforms.find(i=>i.name===t.property);if(e&&!e.type.includes("texture"))return`uniforms.${t.property}`;s=t.property}else if(t.isNumber)s=t.value,t.type==="float"&&!s.includes(".")&&(s+=".0");else if(t.isOperator){const e=this.emitExpression(t.left),i=this.emitExpression(t.right);s=`${e} ${t.type} ${i}`,t.parent.isAssignment!==!0&&t.parent.isOperator&&(s=`( ${s} )`)}else if(t.isFunctionCall){const e=b[t.name]||t.name;if(e==="mod"){const i=t.params.map(a=>this.emitExpression(a)),r=t.params.map(a=>a.getType()),n="mod_"+r.join("_");this.polyfills.has(n)===!1&&this.polyfills.set(n,`fn ${n}( x: ${this.getWgslType(r[0])}, y: ${this.getWgslType(r[1])} ) -> ${this.getWgslType(r[0])} {

	return x - y * floor( x / y );

}`),s=`${n}( ${i.join(", ")} )`}else if(e.startsWith("bitcast")){const i=t.params.map(n=>this.emitExpression(n)).join(","),r=t.params.map(n=>n.getType());if(/.*vec[234]/.test(r[0])){const n=e.substring(8,e.length-1);s=`bitcast<${r[0].substring(-1)}<${n}>>`}else s=e;s+=`( ${i} )`}else if(e==="array"){const i=t.params.map(r=>this.emitExpression(r));if(t.params.length>0&&t.params[0].getType()){const r=this.getWgslType(t.params[0].getType()),n=t.params.length;s=`array<${r}, ${n}>( ${i.join(", ")} )`}else s=`array( ${i.join(", ")} )`}else if(e.startsWith("texture"))s=this.emitTextureAccess(t);else{const i=t.params.map(r=>this.emitExpression(r));g[e]?s=this.getWgslType(e):s=e,i.length>0?s+="( "+i.join(", ")+" )":s+="()"}}else if(t.isReturn)s="return",t.value&&(s+=" "+this.emitExpression(t.value));else if(t.isDiscard)s="discard";else if(t.isBreak)t.parent.isSwitchCase!==!0&&(s="break");else if(t.isContinue)s="continue";else if(t.isAccessorElements){s=this.emitExpression(t.object);for(const e of t.elements){const i=this.emitExpression(e.value);e.isStaticElement?s+="."+i:e.isDynamicElement&&(s+=`[${i}]`)}}else if(t.isFor)s=this.emitFor(t);else if(t.isWhile)s=this.emitWhile(t);else if(t.isSwitch)s=this.emitSwitch(t);else if(t.isVariableDeclaration)s=this.emitVariables(t);else{if(t.isUniform)return this.uniforms.push(t),"";if(t.isVarying)return this.varyings.push(t),"";if(t.isStructDefinition)s=this.emitStructDefinition(t);else if(t.isTernary){const e=this.emitExpression(t.cond),i=this.emitExpression(t.left);s=`select( ${this.emitExpression(t.right)}, ${i}, ${e} )`}else if(t.isConditional)s=this.emitConditional(t);else if(t.isUnary){const e=this.emitExpression(t.expression);if(t.type==="++"||t.type==="--"){const i=t.type==="++"?"+":"-";s=`${e} = ${e} ${i} 1`}else s=`${t.type}${e}`}else throw new Error('THREE.WGSLEncoder: Unknown AST node type "'+t.constructor.name+'"')}return s}emitTextureAccess(t){const s=b[t.name],e=this.emitExpression(t.params[0]),i=this.emitExpression(t.params[1]),r=`${e}_sampler`;let n;switch(t.name){case"texture":case"texture2D":case"texture3D":case"textureCube":if(n=`${s}(${e}, ${r}, ${i}`,t.params.length===3){const u=this.emitExpression(t.params[2]);n=`textureSampleBias(${e}, ${r}, ${i}, ${u})`}else n+=")";break;case"textureLod":const a=this.emitExpression(t.params[2]);n=`${s}(${e}, ${r}, ${i}, ${a})`;break;case"textureGrad":const l=this.emitExpression(t.params[2]),o=this.emitExpression(t.params[3]);n=`${s}(${e}, ${r}, ${i}, ${l}, ${o})`;break;case"texelFetch":const p=this.emitExpression(t.params[1]),m=t.params.length>2?this.emitExpression(t.params[2]):"0";n=`${s}(${e}, ${p}, ${m})`;break;default:n=`/* unsupported texture op: ${t.name} */`}return n}emitBody(t){let s="";this.tab+="	";for(const e of t){if(s+=this.emitExtraLine(e,t),e.isComment){s+=this.emitComment(e,t);continue}const i=this.emitExpression(e);i&&(s+=this.tab+i,!i.endsWith("}")&&!i.endsWith("{")&&(s+=";"),s+=`
`)}return this.tab=this.tab.slice(0,-1),s.slice(0,-1)}emitConditional(t){const s=this.emitExpression(t.cond),e=this.emitBody(t.body);let i=`if ( ${s} ) {

${e}

${this.tab}}`,r=t;for(;r.elseConditional;){r=r.elseConditional;const n=this.emitBody(r.body);if(r.cond){const a=this.emitExpression(r.cond);i+=` else if ( ${a} ) {

${n}

${this.tab}}`}else i+=` else {

${n}

${this.tab}}`}return i}emitFor(t){const s=this.emitExpression(t.initialization),e=this.emitExpression(t.condition),i=this.emitExpression(t.afterthought),r=this.emitBody(t.body);return`for ( ${s}; ${e}; ${i} ) {

${r}

${this.tab}}`}emitWhile(t){const s=this.emitExpression(t.condition),e=this.emitBody(t.body);return t.doWhile?`loop {

${e}

${this.tab}	continuing {
${this.tab}		break if ( ! ( ${s} ) );
${this.tab}	}
${this.tab}}`:`while ( ${s} ) {

${e}

${this.tab}}`}emitSwitch(t){let e=`switch ( ${this.emitExpression(t.discriminant)} ) {

`;this.tab+="	";for(const i of t.cases){const r=this.emitBody(i.body);if(i.isDefault)e+=`${this.tab}default: {

${r}

${this.tab}}

`;else{const n=i.conditions.map(a=>this.emitExpression(a)).join(", ");e+=`${this.tab}case ${n}: {

${r}

${this.tab}}

`}}return this.tab=this.tab.slice(0,-1),e+=`${this.tab}}`,e}emitVariables(t){const s=[];let e=t;for(;e;){const i=this.getWgslType(e.type);let r="";e.value&&(r=` = ${this.emitExpression(e.value)}`);let n;e.linker&&(e.linker.assignments.length>0?n="var":e.value&&e.value.isNumericExpression?n="const":n="let");let a=`: ${i}`;e.value&&e.value.isFunctionCall&&e.value.name==="array"&&(a=""),s.push(`${n} ${e.name}${a}${r}`),e=e.next}return s.join(`;
`+this.tab)}emitStructDefinition(t){const{name:s,members:e}=t;let i=`struct ${s} {
`;for(let r=0;r<e.length;r+=1){const n=e[r];i+=`${this.tab}	${n.name}: ${this.getWgslType(n.type)}`;const a=r!=e.length-1?`,
`:`
`;i+=a}return i+=this.tab+"}",i}emitFunction(t){const s=t.name,e=this.getWgslType(t.type),i=[],r=[...t.body];for(const o of t.params){const p=o.name;let m=this.getWgslType(o.type);if(o.qualifier==="inout"||o.qualifier==="out"){m=`ptr<function, ${m}>`,i.push(`${p}: ${m}`);continue}if(o.linker&&o.linker.assignments.length>0){const u=`${p}_in`;i.push(`${u}: ${m}`);const $=new f.Accessor(u);$.isAccessor=!0,$.property=u;const y=new f.VariableDeclaration(o.type,o.name,$);y.linker={assignments:[!0]},r.unshift(y)}else i.push(`${p}: ${m}`)}const n=i.length>0?" "+i.join(", ")+" ":"",a=e&&e!=="void"?` -> ${e}`:"",l=this.emitBody(r);return`fn ${s}(${n})${a} {

${l}

${this.tab}}`}emitComment(t,s){const e=s.indexOf(t),i=s[e-1],r=s[e+1];let n="";return i&&(0,h.isExpression)(i)&&(n+=`
`),n+=this.tab+t.comment.replace(/\n/g,`
`+this.tab)+`
`,r&&(0,h.isExpression)(r)&&(n+=`
`),n}emitExtraLine(t,s){const e=s.indexOf(t),i=s[e-1];if(i===void 0)return"";if(t.isReturn)return`
`;const r=(0,h.isExpression)(i),n=(0,h.isExpression)(t);return r!==n||!r&&!n?`
`:""}emit(t){const s="// Three.js Transpiler r"+v.REVISION+`

`;let e="",i="",r="";for(const n of t.body)n.isFunctionDeclaration?this.functions.set(n.name,n):n.isUniform?this.uniforms.push(n):n.isVarying&&this.varyings.push(n);if(this.uniforms.length>0){let n=0;const a=[],l=[];for(const o of this.uniforms)o.type.includes("texture")?(l.push(`@group(${this.groupIndex}) @binding(${n++}) var ${o.name}: ${this.getWgslType(o.type)};`),l.push(`@group(${this.groupIndex}) @binding(${n++}) var ${o.name}_sampler: sampler;`)):a.push(`	${o.name}: ${this.getWgslType(o.type)},`);a.length>0&&(e+=`struct Uniforms {
`,e+=a.join(`
`),e+=`
};
`,e+=`@group(${this.groupIndex}) @binding(${n++}) var<uniform> uniforms: Uniforms;

`),e+=l.join(`
`)+`

`}if(this.varyings.length>0){e+=`struct Varyings {
`;let n=0;for(const a of this.varyings)e+=`	@location(${n++}) ${a.name}: ${this.getWgslType(a.type)},
`;e+=`};

`}for(const n of t.body)i+=this.emitExtraLine(n,t.body),n.isFunctionDeclaration?i+=this.emitFunction(n)+`
`:n.isComment?i+=this.emitComment(n,t.body):!n.isUniform&&!n.isVarying&&(i+=this.emitExpression(n)+`;
`);for(const n of this.polyfills.values())r=`${n}

`;return s+r+e+i.trimEnd()+`
`}}var F=C;
});
