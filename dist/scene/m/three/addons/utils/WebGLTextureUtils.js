__scene.define("three/addons/utils/WebGLTextureUtils.js",["three"],{},function(require,module,exports){var d=Object.defineProperty;var p=Object.getOwnPropertyDescriptor;var w=Object.getOwnPropertyNames;var h=Object.prototype.hasOwnProperty;var S=(e,n)=>{for(var i in n)d(e,i,{get:n[i],enumerable:!0})},T=(e,n,i,s)=>{if(n&&typeof n=="object"||typeof n=="function")for(let l of w(n))!h.call(e,l)&&l!==i&&d(e,l,{get:()=>n[l],enumerable:!(s=p(n,l))||s.enumerable});return e};var C=e=>T(d({},"__esModule",{value:!0}),e);var F={};S(F,{decompress:()=>_});module.exports=C(F);var a=require("three");let r,g,o,m;function _(e,n=1/0,i=null){g||(g=new a.PlaneGeometry(2,2,1,1)),o||(o=new a.ShaderMaterial({uniforms:{blitTexture:new a.Uniform(e)},vertexShader:`
			varying vec2 vUv;
			void main(){
				vUv = uv;
				gl_Position = vec4(position.xy * 1.0,0.,.999999);
			}`,fragmentShader:`
			uniform sampler2D blitTexture; 
			varying vec2 vUv;

			void main(){ 
				gl_FragColor = vec4(vUv.xy, 0, 1);
				
				#ifdef IS_SRGB
				gl_FragColor = sRGBTransferOETF( texture2D( blitTexture, vUv) );
				#else
				gl_FragColor = texture2D( blitTexture, vUv);
				#endif
			}`})),o.uniforms.blitTexture.value=e,o.defines.IS_SRGB=e.colorSpace==a.SRGBColorSpace,o.needsUpdate=!0,m||(m=new a.Mesh(g,o),m.frustumCulled=!1);const s=new a.PerspectiveCamera,l=new a.Scene;l.add(m),i===null&&(i=r=new a.WebGLRenderer({antialias:!1}));const v=Math.min(e.image.width,n),f=Math.min(e.image.height,n);i.setSize(v,f),i.clear(),i.render(l,s);const c=document.createElement("canvas"),u=c.getContext("2d");c.width=v,c.height=f,u.drawImage(i.domElement,0,0,v,f);const t=new a.CanvasTexture(c);return t.minFilter=e.minFilter,t.magFilter=e.magFilter,t.wrapS=e.wrapS,t.wrapT=e.wrapT,t.colorSpace=e.colorSpace,t.name=e.name,r&&(r.forceContextLoss(),r.dispose(),r=null),t}
});
