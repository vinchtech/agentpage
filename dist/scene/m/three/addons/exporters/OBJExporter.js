__scene.define("three/addons/exporters/OBJExporter.js",["three"],{},function(require,module,exports){var C=Object.defineProperty;var X=Object.getOwnPropertyDescriptor;var N=Object.getOwnPropertyNames;var I=Object.prototype.hasOwnProperty;var P=(d,a)=>{for(var e in a)C(d,e,{get:a[e],enumerable:!0})},T=(d,a,e,l)=>{if(a&&typeof a=="object"||typeof a=="function")for(let g of N(a))!I.call(d,g)&&g!==e&&C(d,g,{get:()=>a[g],enumerable:!(l=X(a,g))||l.enumerable});return d};var U=d=>T(C({},"__esModule",{value:!0}),d);var E={};P(E,{OBJExporter:()=>S});module.exports=U(E);var u=require("three");class S{parse(a){let e="",l=0,g=0,V=0;const f=new u.Vector3,m=new u.Color,M=new u.Vector3,w=new u.Vector2,j=[];function W(o){let y=0,v=0,x=0;const c=o.geometry,n=new u.Matrix3,t=c.getAttribute("position"),i=c.getAttribute("normal"),s=c.getAttribute("uv"),B=c.getAttribute("color"),z=c.getIndex();if(e+="o "+o.name+`
`,o.material&&o.material.name&&(e+="usemtl "+o.material.name+`
`),t!==void 0)for(let r=0,p=t.count;r<p;r++,y++)f.fromBufferAttribute(t,r),f.applyMatrix4(o.matrixWorld),e+="v "+f.x+" "+f.y+" "+f.z,B!==void 0&&(m.fromBufferAttribute(B,r),u.ColorManagement.workingToColorSpace(m,u.SRGBColorSpace),e+=" "+m.r+" "+m.g+" "+m.b),e+=`
`;if(s!==void 0)for(let r=0,p=s.count;r<p;r++,x++)w.fromBufferAttribute(s,r),e+="vt "+w.x+" "+w.y+`
`;if(i!==void 0){n.getNormalMatrix(o.matrixWorld);for(let r=0,p=i.count;r<p;r++,v++)M.fromBufferAttribute(i,r),M.applyMatrix3(n).normalize(),e+="vn "+M.x+" "+M.y+" "+M.z+`
`}if(z!==null)for(let r=0,p=z.count;r<p;r+=3){for(let b=0;b<3;b++){const A=z.getX(r+b)+1;j[b]=l+A+(i||s?"/"+(s?g+A:"")+(i?"/"+(V+A):""):"")}e+="f "+j.join(" ")+`
`}else for(let r=0,p=t.count;r<p;r+=3){for(let b=0;b<3;b++){const A=r+b+1;j[b]=l+A+(i||s?"/"+(s?g+A:"")+(i?"/"+(V+A):""):"")}e+="f "+j.join(" ")+`
`}l+=y,g+=x,V+=v}function k(o){let y=0;const v=o.geometry,x=o.type,c=v.getAttribute("position"),n=v.getIndex();if(e+="o "+o.name+`
`,c!==void 0)for(let t=0,i=c.count;t<i;t++,y++)f.fromBufferAttribute(c,t),f.applyMatrix4(o.matrixWorld),e+="v "+f.x+" "+f.y+" "+f.z+`
`;if(x==="Line"){if(e+="l ",n!==null)for(let t=0,i=n.count;t<i;t++){const s=n.getX(t)+1;e+=l+s+" "}else for(let t=1,i=c.count;t<=i;t++)e+=l+t+" ";e+=`
`}if(x==="LineSegments")if(n!==null)for(let t=0,i=n.count-1;t<i;t+=2){const s=n.getX(t)+1,B=n.getX(t+1)+1;e+="l "+(l+s)+" "+(l+B)+`
`}else for(let t=1,i=t+1,s=c.count;t<s;t+=2,i=t+1)e+="l "+(l+t)+" "+(l+i)+`
`;l+=y}function L(o){let y=0;const v=o.geometry,x=v.getAttribute("position"),c=v.getAttribute("color");if(e+="o "+o.name+`
`,x!==void 0){for(let n=0,t=x.count;n<t;n++,y++)f.fromBufferAttribute(x,n),f.applyMatrix4(o.matrixWorld),e+="v "+f.x+" "+f.y+" "+f.z,c!==void 0&&(m.fromBufferAttribute(c,n),u.ColorManagement.workingToColorSpace(m,u.SRGBColorSpace),e+=" "+m.r+" "+m.g+" "+m.b),e+=`
`;e+="p ";for(let n=1,t=x.count;n<=t;n++)e+=l+n+" ";e+=`
`}l+=y}return a.traverse(function(o){o.isMesh===!0&&W(o),o.isLine===!0&&k(o),o.isPoints===!0&&L(o)}),e}}
});
