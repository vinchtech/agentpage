__scene.define("three/addons/utils/ShadowMapViewer.js",["three"],{},function(require,module,exports){var g=Object.defineProperty;var C=Object.getOwnPropertyDescriptor;var D=Object.getOwnPropertyNames;var M=Object.prototype.hasOwnProperty;var S=(o,e)=>{for(var n in e)g(o,n,{get:e[n],enumerable:!0})},z=(o,e,n,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of D(e))!M.call(o,s)&&s!==n&&g(o,s,{get:()=>e[s],enumerable:!(r=C(e,s))||r.enumerable});return o};var E=o=>z(g({},"__esModule",{value:!0}),o);var W={};S(W,{ShadowMapViewer:()=>v});module.exports=E(W);var t=require("three");class v{constructor(e){const n=this,r=e.name!==void 0&&e.name!=="";let s;const a={x:10,y:10,width:256,height:256},d=new t.OrthographicCamera(window.innerWidth/-2,window.innerWidth/2,window.innerHeight/2,window.innerHeight/-2,1,10);d.position.set(0,0,2);const w=new t.Scene,m=new t.ShaderMaterial({uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`
				varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`
				uniform float opacity;
				uniform sampler2D tDiffuse;
				varying vec2 vUv;
				void main() {
					float depth = texture2D( tDiffuse, vUv ).r;
					#ifdef USE_REVERSED_DEPTH_BUFFER
						gl_FragColor = vec4( vec3( depth ), opacity );
					#else
						gl_FragColor = vec4( vec3( 1.0 - depth ), opacity );
					#endif
				}`}),x=new t.PlaneGeometry(a.width,a.height),l=new t.Mesh(x,m);w.add(l);let h,p;if(r){h=document.createElement("canvas");const i=h.getContext("2d");i.font="Bold 20px Arial";const c=i.measureText(e.name).width;h.width=c,h.height=25,i.font="Bold 20px Arial",i.fillStyle="rgba( 255, 0, 0, 1 )",i.fillText(e.name,0,20);const u=new t.CanvasTexture(h),f=new t.MeshBasicMaterial({map:u,side:t.DoubleSide,transparent:!0}),b=new t.PlaneGeometry(h.width,h.height);p=new t.Mesh(b,f),w.add(p)}function y(){n.position.set(n.position.x,n.position.y)}this.enabled=!0,this.size={width:a.width,height:a.height,set:function(i,c){this.width=i,this.height=c,l.scale.set(this.width/a.width,this.height/a.height,1),y()}},this.position={x:a.x,y:a.y,set:function(i,c){this.x=i,this.y=c;const u=n.size.width,f=n.size.height;l.position.set(-window.innerWidth/2+u/2+this.x,window.innerHeight/2-f/2-this.y,0),r&&p.position.set(l.position.x,l.position.y-n.size.height/2+h.height/2,0)}},this.render=function(i){this.enabled&&(m.uniforms.tDiffuse.value=e.shadow.map.texture,s=i.autoClear,i.autoClear=!1,i.clearDepth(),i.render(w,d),i.autoClear=s)},this.updateForWindowResize=function(){this.enabled&&(d.left=window.innerWidth/-2,d.right=window.innerWidth/2,d.top=window.innerHeight/2,d.bottom=window.innerHeight/-2,d.updateProjectionMatrix(),this.update())},this.update=function(){this.position.set(this.position.x,this.position.y),this.size.set(this.size.width,this.size.height)},this.update()}}
});
