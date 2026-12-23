__scene.define("three/addons/transpiler/TSLEncoder.js",["three/webgpu","three/tsl","three/addons/transpiler/AST.js","three/addons/transpiler/TranspilerUtils.js"],{"./AST.js":"three/addons/transpiler/AST.js","./TranspilerUtils.js":"three/addons/transpiler/TranspilerUtils.js"},function(require,module,exports){var E=Object.create;var x=Object.defineProperty;var S=Object.getOwnPropertyDescriptor;var v=Object.getOwnPropertyNames;var I=Object.getPrototypeOf,T=Object.prototype.hasOwnProperty;var D=(h,t)=>{for(var s in t)x(h,s,{get:t[s],enumerable:!0})},g=(h,t,s,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let e of v(t))!T.call(h,e)&&e!==s&&x(h,e,{get:()=>t[e],enumerable:!(i=S(t,e))||i.enumerable});return h};var C=(h,t,s)=>(s=h!=null?E(I(h)):{},g(t||!h||!h.__esModule?x(s,"default",{value:h,enumerable:!0}):s,h)),L=h=>g(x({},"__esModule",{value:!0}),h);var U={};D(U,{default:()=>V});module.exports=L(U);var d=require("three/webgpu"),A=C(require("three/tsl")),y=require("./AST.js"),f=require("./TranspilerUtils.js");const k={"=":"assign","+":"add","-":"sub","*":"mul","/":"div","%":"remainder","<":"lessThan",">":"greaterThan","<=":"lessThanEqual",">=":"greaterThanEqual","==":"equal","!=":"notEqual","&&":"and","||":"or","^^":"xor","&":"bitAnd","|":"bitOr","^":"bitXor","<<":"shiftLeft",">>":"shiftRight","+=":"addAssign","-=":"subAssign","*=":"mulAssign","/=":"divAssign","%=":"remainderAssign","^=":"bitXorAssign","&=":"bitAndAssign","|=":"bitOrAssign","<<=":"shiftLeftAssign",">>=":"shiftRightAssign"},B={"+":"","-":"negate","~":"bitNot","!":"not","++":"increment","--":"decrement"},F=["texture","texture2D","texture3D","textureCube","textureLod","texelFetch","textureGrad"];class w{constructor(){this.tab="",this.imports=new Set,this.global=new Set,this.overloadings=new Map,this.iife=!1,this.reference=!1,this.block=null}addImport(t){t=t.split(".")[0],A[t]!==void 0&&this.global.has(t)===!1&&this.imports.add(t)}emitUniform(t){let s=`const ${t.name} = `;return this.global.add(t.name),this.reference===!0?(this.addImport("reference"),s+=`reference( 'value', '${t.type}', uniforms[ '${t.name}' ] )`):t.type==="texture"?(this.addImport("texture"),s+="texture( /* <THREE.Texture> */ )"):t.type==="cubeTexture"?(this.addImport("cubeTexture"),s+="cubeTexture( /* <THREE.CubeTexture> */ )"):t.type==="texture3D"?(this.addImport("texture3D"),s+="texture3D( /* <THREE.Data3DTexture> */ )"):(this.addImport("uniform"),s+=`uniform( '${t.type}' )`),s}emitExpression(t,s=null){let i;if(t.isAccessor)t.linker.reference===null&&this.addImport(t.property),i=t.property;else if(t.isNumber)i=t.value;else if(t.isString)i="'"+t.value+"'";else if(t.isOperator){const e=k[t.type]||t.type,r=this.emitExpression(t.left,s),n=this.emitExpression(t.right,s);if(t.isNumericExpression)return r+" "+t.type+" "+n;(0,f.isPrimitive)(r)?(i=e+"( "+r+", "+n+" )",this.addImport(e)):e==="."?i=r+e+n:i=r+"."+e+"( "+n+" )"}else if(t.isFunctionCall){const e=[];for(const r of t.params)e.push(this.emitExpression(r));if(t.name==="array")this.addImport("array"),i=`array( [ ${e.join(", ")} ] )`;else if(F.includes(t.name))i=`${e[0]}.sample( ${e[1]} )`,t.name==="texture"||t.name==="texture2D"||t.name==="texture3D"||t.name==="textureCube"?e.length===3&&(i+=`.bias( ${e[2]} )`):t.name==="textureLod"?i+=`.level( ${e[2]} )`:t.name==="textureGrad"?i+=`.grad( ${e[2]}, ${e[3]} )`:t.name==="texelFetch"&&(i+=".setSampler( false )");else{this.addImport(t.name);const r=e.length>0?" "+e.join(", ")+" ":"";i=`${t.name}(${r})`}}else if(t.isReturn)i="return",t.value&&(i+=" "+this.emitExpression(t.value));else if(t.isDiscard)this.addImport("Discard"),i="Discard()";else if(t.isBreak)this.addImport("Break"),i="Break()";else if(t.isContinue)this.addImport("Continue"),i="Continue()";else if(t.isAccessorElements){i=this.emitExpression(t.object);for(const e of t.elements)if(e.isStaticElement)i+="."+this.emitExpression(e.value);else if(e.isDynamicElement){const r=this.emitExpression(e.value);(0,f.isPrimitive)(r)?i+=`[ ${r} ]`:i+=`.element( ${r} )`}}else if(t.isDynamicElement)i=this.emitExpression(t.value);else if(t.isStaticElement)i=this.emitExpression(t.value);else if(t.isFor)i=this.emitFor(t);else if(t.isWhile)i=this.emitWhile(t);else if(t.isSwitch)i=this.emitSwitch(t);else if(t.isVariableDeclaration)i=this.emitVariables(t);else if(t.isUniform)i=this.emitUniform(t);else if(t.isVarying)i=this.emitVarying(t);else if(t.isStructDefinition)i=this.emitStructDefinition(t);else if(t.isTernary)i=this.emitTernary(t);else if(t.isConditional)i=this.emitConditional(t);else if(t.isUnary&&t.expression.isNumber&&t.type==="-")i="- "+t.expression.value,t.expression.type!=="float"&&(i=t.expression.type+"( "+i+" )",this.addImport(t.expression.type));else if(t.isUnary){let e=B[t.type];t.hasAssignment&&t.after===!1&&(t.type==="++"||t.type==="--")&&(e+="Before");const r=this.emitExpression(t.expression);(0,f.isPrimitive)(r)?(this.addImport(e),i=e+"( "+r+" )"):i=r+"."+e+"()"}else throw new Error('THREE.TSLEncoder: Unknown AST node type "'+t.constructor.name+'"');return i}emitBody(t){let s="";this.tab+="	";for(const i of t){if(s+=this.emitExtraLine(i,t),i.isComment){s+=this.emitComment(i,t);continue}this.block&&this.block.isSwitchCase&&i.isBreak||(s+=this.tab+this.emitExpression(i),s.slice(-1)!=="}"&&(s+=";"),s+=`
`)}return s=s.slice(0,-1),this.tab=this.tab.slice(0,-1),s}emitTernary(t){const s=this.emitExpression(t.cond),i=this.emitExpression(t.left),e=this.emitExpression(t.right);return this.addImport("select"),`select( ${s}, ${i}, ${e} )`}emitConditional(t){const s=this.emitExpression(t.cond),i=this.emitBody(t.body);let e=`If( ${s}, () => {

${i}

${this.tab}} )`,r=t;for(;r.elseConditional;){const n=this.emitBody(r.elseConditional.body);if(r.elseConditional.cond){const l=this.emitExpression(r.elseConditional.cond);e+=`.ElseIf( ${l}, () => {

${n}

${this.tab}} )`}else e+=`.Else( () => {

${n}

${this.tab}} )`;r=r.elseConditional}return this.imports.add("If"),e}isVariableUsed(t,s){if(!t)return!1;if(t.isAccessor&&t.property===s)return!0;for(const i in t){if(i==="parent")continue;const e=t[i];if(Array.isArray(e)){for(const r of e)if(this.isVariableUsed(r,s))return!0}else if(e&&e.isASTNode&&this.isVariableUsed(e,s))return!0}return!1}emitLoop(t){const s=this.emitExpression(t.initialization.value),i=this.emitExpression(t.condition.right),e=t.initialization.name,r=t.initialization.type,n=t.condition.type,l=e!=="i"?`, name: '${e}'`:"",a=r!=="int"?`, type: '${r}'`:"",b=n!=="<"?`, condition: '${n}'`:"";let c="";t.afterthought.isUnary?t.afterthought.type!=="++"&&(c=`, update: '${t.afterthought.type}'`):t.afterthought.isOperator&&(t.afterthought.right&&(t.afterthought.right.isAccessor||t.afterthought.right.isNumber)?c=`, update: ${this.emitExpression(t.afterthought.right)}`:c=`, update: ( { i } ) => ${this.emitExpression(t.afterthought)}`);let p;s==="0"&&l===""&&a===""&&b===""&&c===""?p=i:p=`{ start: ${s}, end: ${i+l+a+b+c} }`;const u=this.isVariableUsed(t.body,e)?`( { ${e} } ) =>`:"() =>";let o=`Loop( ${p}, ${u} {

`;return o+=this.emitBody(t.body)+`

`,o+=this.tab+"} )",this.imports.add("Loop"),o}emitSwitch(t){const s=this.emitExpression(t.discriminant);this.tab+="	";let i=`Switch( ${s} )
${this.tab}`;const e=this.block;for(const r of t.cases){this.block=r;let n;if(r.isDefault)n=this.emitBody(r.body),i+=".Default( ";else{const l=[];for(const a of r.conditions)l.push(this.emitExpression(a));n=this.emitBody(r.body),i+=`.Case( ${l.join(", ")}, `}i+=`() => {

${n}

${this.tab}} )`}return this.block=e,this.tab=this.tab.slice(0,-1),this.imports.add("Switch"),i}emitFor(t){const{initialization:s,condition:i,afterthought:e}=t;return s&&s.isVariableDeclaration&&s.next===null&&i&&i.left&&i.left.isAccessor&&i.left.property===s.name&&e&&(e.isUnary&&e.expression&&s.name===e.expression.property||e.isOperator&&e.left&&s.name===e.left.property)?this.emitLoop(t):this.emitForWhile(t)}emitForWhile(t){const s=this.emitExpression(t.initialization),i=this.emitExpression(t.condition),e=this.emitExpression(t.afterthought);this.tab+="	";let r=`{

`+this.tab+s+`;

`;return r+=`${this.tab}Loop( ${i}, () => {

`,r+=this.emitBody(t.body)+`

`,r+=this.tab+"	"+e+`;

`,r+=this.tab+`} )

`,this.tab=this.tab.slice(0,-1),r+=this.tab+"}",this.imports.add("Loop"),r}emitDoWhile(t){const s=this.emitExpression(t.condition);let e=`Loop( () => {

${this.emitBody(t.body)}

${this.tab}	If( ${s}.not(), () => {

${this.tab}		Break();

${this.tab}	} );

`;return e+=this.tab+"} )",this.imports.add("Loop"),this.imports.add("If"),this.imports.add("Break"),e}emitWhile(t){if(t.doWhile)return this.emitDoWhile(t);let i=`Loop( ${this.emitExpression(t.condition)}, () => {

`;return i+=this.emitBody(t.body)+`

`,i+=this.tab+"} )",this.imports.add("Loop"),i}emitVariables(t,s=!0){const{name:i,type:e,value:r,next:n}=t;let l=s?"const ":"";if(l+=i,r){let a=this.emitExpression(r);r.isNumericExpression&&(a=`${e}( ${a} )`,this.addImport(e)),l+=" = "+a}else t.getProgram().structTypes.has(e)?l+=` = ${e}()`:(l+=` = property( '${e}' )`,this.addImport("property"));return n&&(l+=", "+this.emitVariables(n,!1)),t.needsToVar&&(l=l+".toVar()"),l}emitVarying(t){const{name:s,type:i}=t;return this.addImport("varying"),this.addImport(i),`const ${s} = varying( ${i}(), '${s}' )`}emitStructDefinition(t){const{name:s,members:i}=t;this.addImport("struct");let e=`const ${s} = struct( {
`;for(let r=0;r<i.length;r+=1){const n=i[r];e+=`${this.tab}	${n.name}: '${n.type}'`,r!=i.length-1&&(e+=`,
`)}return e+=`
${this.tab}}, '${s}' )`,e}emitOverloadingFunction(t){const{name:s}=t[0];return this.addImport("overloadingFn"),`${this.iife===!1?"export ":""}const ${s} = /*@__PURE__*/ overloadingFn( [ ${t.map(e=>e.name+"_"+t.indexOf(e)).join(", ")} ] );
`}emitFunction(t){const{name:s,type:i}=t,e=[],r=[],n=[];let l=!1;for(const o of t.params){let m=o.name;o.linker.assignments.length>0&&(m=m+"_immutable",n.push(o)),o.qualifier&&(o.qualifier==="inout"||o.qualifier==="out")&&(l=!0),r.push(o.name+": '"+o.type+"'"),e.push(m)}for(const o of n){const m=new y.VariableDeclaration(o.type,o.name,new y.Accessor(o.name+"_immutable"),null,!0);m.parent=o.parent,m.linker.assignments.push(m),m.needsToVar=!0,t.body.unshift(m)}const a=e.length>0?" [ "+e.join(", ")+" ] ":"",b=this.emitBody(t.body);let c=s,p=null;if(this.overloadings.has(s)){const o=this.overloadings.get(s);if(o.length>1){const m=o.indexOf(t);c+="_"+m,m===o.length-1&&(p=o)}}let u=`${this.iife===!1?"export ":""}const ${c} = /*@__PURE__*/ Fn( (${a}) => {

${b}

${this.tab}}`;if(t.layout!==!1&&l===!1){const o=r.length>0?r.join(", ")+", ":"";u+=", { "+o+"return: '"+i+"' }"}return u+=` );
`,this.imports.add("Fn"),this.global.add(t.name),p!==null&&(u+=`
`+this.emitOverloadingFunction(p)),u}emitComment(t,s){const i=s.indexOf(t),e=s[i-1],r=s[i+1];let n="";return e&&(0,f.isExpression)(e)&&(n+=`
`),n+=this.tab+t.comment.replace(/\n/g,`
`+this.tab)+`
`,r&&(0,f.isExpression)(r)&&(n+=`
`),n}emitExtraLine(t,s){const i=s.indexOf(t),e=s[i-1];if(e===void 0)return"";if(t.isReturn)return`
`;const r=(0,f.isExpression)(e),n=(0,f.isExpression)(t);return r!==n||!r&&!n?`
`:""}emit(t){let s=`
`;this.iife&&(this.tab+="	");const i=this.overloadings;for(const a of t.body)a.isFunctionDeclaration&&(i.has(a.name)===!1&&i.set(a.name,[]),i.get(a.name).push(a));for(const a of t.body){if(s+=this.emitExtraLine(a,t.body),a.isComment){s+=this.emitComment(a,t.body);continue}a.isFunctionDeclaration?s+=this.tab+this.emitFunction(a):s+=this.tab+this.emitExpression(a)+`;
`}const e=[...this.imports],r=[...this.global];let n="// Three.js Transpiler r"+d.REVISION+`

`,l="";return this.iife?(n+=`( function ( TSL, uniforms ) {

`,n+=e.length>0?"	const { "+e.join(", ")+` } = TSL;
`:"",l+=r.length>0?"	return { "+r.join(", ")+` };
`:"",l+=`
} );`):n+=e.length>0?"import { "+e.join(", ")+` } from 'three/tsl';
`:"",n+s+l}}var V=w;
});
