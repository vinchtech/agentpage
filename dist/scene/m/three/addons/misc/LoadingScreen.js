__scene.define("three/addons/misc/LoadingScreen.js",["three"],{},function(require,module,exports){var d=Object.defineProperty;var _=Object.getOwnPropertyDescriptor;var m=Object.getOwnPropertyNames;var g=Object.prototype.hasOwnProperty;var b=(s,e)=>{for(var t in e)d(s,t,{get:e[t],enumerable:!0})},v=(s,e,t,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of m(e))!g.call(s,r)&&r!==t&&d(s,r,{get:()=>e[r],enumerable:!(i=_(e,r))||i.enumerable});return s};var x=s=>v(d({},"__esModule",{value:!0}),s);var L={};b(L,{LoadingScreen:()=>f});module.exports=x(L);var u=require("three");const y=500,w=1e3,k=700,S={programs:"Programs",textures:"Textures",attributes:"Attributes",indexAttributes:"Index Attributes",storageAttributes:"Storage Buffers",indirectStorageAttributes:"Indirect Buffers",uniformBuffers:"Uniform Buffers",readbackBuffers:"Readback Buffers"},T=`
<div class="container" role="status">
	<div class="header">
		<div class="info">
			<div class="status-row">
				<span class="icon"><svg viewBox="0 0 12 12"><path d="M2.8 6.4 5.1 8.6 9.3 3.7" pathLength="100" /></svg></span>
				<span class="status"></span>
				<span class="count"></span>
			</div>
			<div class="asset"></div>
		</div>
		<div class="percent">0<span>%</span></div>
	</div>
	<div class="track"><div class="fill"></div></div>
</div>`,E=`
:host {
	all: initial;
	position: fixed !important;
	inset: 0 !important;
	z-index: 10 !important; /* above the canvas, below the page info and the inspector */
	pointer-events: none !important;
}

.overlay {
	all: initial;

	--accent: #00aaff;

	position: absolute;
	inset: 0;
	box-sizing: border-box;
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
	padding: clamp(28px, 5vw, 56px);
	background: radial-gradient(circle at 20% 85%, rgba(28, 32, 42, 0.45) 0%, #090a0d 65%) #090a0d;
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
	color: #ffffff;
	-webkit-font-smoothing: antialiased;
	-moz-osx-font-smoothing: grayscale;
	opacity: 0;
	transform: scale(1.015);
	visibility: hidden;
	transition: opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1), transform 0.7s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s linear 0.7s;
}

.overlay.visible {
	opacity: 1;
	transform: none;
	visibility: visible;
	transition: opacity 0.3s ease, transform 0.3s ease, visibility 0s;
}

.container {
	contain: layout;
	max-width: 440px;
	display: flex;
	flex-direction: column;
	gap: 18px;
}

.header {
	display: flex;
	justify-content: space-between;
	align-items: flex-end;
	align-items: last baseline; /* the percentage stands on the line of the file */
	gap: 24px;
}

.info {
	display: flex;
	flex-direction: column;
	gap: 8px;
	min-width: 0;
}

.status-row {
	display: flex;
	align-items: center;
	gap: 10px;
}

.status {
	font-size: 11px;
	font-weight: 600;
	text-transform: uppercase;
	letter-spacing: 0.16em;
	color: rgba(255, 255, 255, 0.85);
}

.count {
	flex-shrink: 0;
	font-size: 11px;
	font-variant-numeric: tabular-nums;
	color: rgba(255, 255, 255, 0.4);
}

.asset {
	min-width: 0;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	font: 12px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	color: rgba(255, 255, 255, 0.5);
}

.percent {
	flex-shrink: 0;
	font-size: clamp(40px, 12vw, 56px);
	font-weight: 200;
	line-height: 0.8;
	letter-spacing: -0.04em;
	font-variant-numeric: tabular-nums;
}

.percent span {
	margin-left: 4px;
	font-size: 18px;
	font-weight: 400;
	letter-spacing: 0;
	color: rgba(255, 255, 255, 0.4);
}

/* the icon: a spinning ring, when the loading ends a check draws itself in its place. The ring is an element of its
   own: the compositor keeps it spinning while the app blocks the main thread */

.icon {
	position: relative;
	flex-shrink: 0;
	width: 12px;
	height: 12px;
}

.icon::before {
	content: '';
	position: absolute;
	inset: 0;
	box-sizing: border-box;
	border: 1.5px solid rgba(0, 170, 255, 0.22);
	border-top-color: var(--accent);
	border-radius: 50%;
	animation: spin 0.8s linear infinite;
	transition: opacity 0.25s ease;
}

.icon svg {
	position: absolute;
	inset: 0;
	overflow: visible;
	fill: none;
	stroke: var(--accent);
	stroke-width: 1.5;
	stroke-linecap: round;
	stroke-linejoin: round;
	stroke-dasharray: 100;
	stroke-dashoffset: 100;
}

.done .icon::before {
	opacity: 0;
}

.done .icon svg {
	animation: draw 0.45s cubic-bezier(0.65, 0, 0.35, 1) 0.15s forwards;
}

/* the bar: its glow leaves the track above and below, not at its ends */

.track {
	position: relative;
	flex-shrink: 0;
	height: 3px;
	border-radius: 1.5px;
	background: rgba(255, 255, 255, 0.1);
	clip-path: inset(-16px 0);
}

.fill {
	position: absolute;
	inset: 0 auto 0 0;
	width: 0;
	border-radius: 1.5px;
	background: linear-gradient(90deg, var(--accent) 70%, #8fd8ff);
	box-shadow: 0 0 14px rgba(0, 170, 255, 0.55), 0 0 3px rgba(0, 170, 255, 0.6);
}

/* without files the progress is unknown: a light moves along the track */

.indeterminate .track {
	clip-path: inset(0 round 1.5px);
}

.indeterminate .fill {
	width: 30% !important;
	background: linear-gradient(90deg, transparent, var(--accent) 35%, #8fd8ff 50%, var(--accent) 65%, transparent);
	box-shadow: none;
	animation: indeterminate 1.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}

.indeterminate .percent {
	visibility: hidden;
}

@keyframes spin {
	to { transform: rotate(360deg); }
}

@keyframes draw {
	to { stroke-dashoffset: 0; }
}

@keyframes indeterminate {
	from { transform: translateX(-100%); }
	to { transform: translateX(340%); }
}
`;let h=null;const P=s=>/^(blob|data):/.test(s)===!1,R=(s,e)=>s===e||s.endsWith("/"+e)||e.endsWith("/"+s);function F(s){const e=s.split(/[?#]/)[0].split("/").filter(Boolean).pop()||"";try{return decodeURIComponent(e)}catch{return e}}function a(s,e){s.textContent!==e&&(s.textContent=e)}class f{constructor(e){this.renderer=e,this.domElement=document.createElement("div"),this.domElement.className="three-loading",this.visible=!1,this._disposed=!1,this._overlay=document.createElement("div"),this._overlay.className="overlay",this._overlay.innerHTML=T,this.domElement.attachShadow({mode:"open"}).append(this._overlay);const t=i=>this._overlay.querySelector(i);this._status=t(".status"),this._count=t(".count"),this._asset=t(".asset"),this._percent=t(".percent"),this._fill=t(".fill"),this._files=0,this._loadedFiles=0,this._resources=0,this._pending=[],this._startup=!1,this._resource="",this._seen=new WeakSet,this._endTimeout=null,this._hideTimeout=null,this._progress=0,this._targetProgress=0,this._time=0,this._parameters=null,this._untrack=()=>{}}show(){if(this.domElement.isConnected||this._disposed)return this;h===null&&(h=new CSSStyleSheet,h.replaceSync(E)),this.domElement.shadowRoot.adoptedStyleSheets=[h],document.body.appendChild(this.domElement),this.visible=!0,this._overlay.classList.add("visible"),this._startup=!0,this._resource="Preparing Scene",this._track(u.DefaultLoadingManager,this.renderer.info),this._update();const e=t=>{this._disposed||(this._tick(t),requestAnimationFrame(e))};return requestAnimationFrame(e),this}dispose(){this._disposed||(this._disposed=!0,this.visible=!1,this._untrack(),clearTimeout(this._endTimeout),clearTimeout(this._hideTimeout),this.domElement.remove(),this._showParameters())}_track(e,t){const i=(n,o,l)=>{const c=n[o];return n[o]=function(...p){c.apply(this,p),l(...p)},()=>n[o]=c},r=[i(e,"itemStart",n=>this._onStart(n)),i(e,"itemEnd",n=>this._onEnd(n)),i(t,"beginRender",(n,o,l)=>{(l===null||l.isPostProcessingRenderTarget===!0)&&this._finishStartup()})];this._untrack=()=>{for(const n of r)n();this._untrack=()=>{}}}_onStart(e){clearTimeout(this._endTimeout),this._files++,P(e)&&this._pending.push(e),this._update()}_onEnd(e){const t=this._pending.findIndex(i=>R(i,e));t!==-1&&this._pending.splice(t,1),this._loadedFiles=Math.min(this._loadedFiles+1,this._files),this._update(),this._checkEnd()}_updateResources(){let e=!1;for(const t of this.renderer.info.resources){if(this._seen.has(t))continue;this._seen.add(t);const i=S[t.type]||t.type;this._resource=t.name?`${i} \xB7 ${t.name}`:i,this._resources++,e=!0}e&&this._update()}_finishStartup(){this._startup!==!1&&(this._updateResources(),this._startup=!1,this._update(),this._checkEnd())}_checkEnd(){this._loadedFiles<this._files||this._startup===!0||(clearTimeout(this._endTimeout),this._endTimeout=setTimeout(()=>this._finish(),y))}_finish(){this.visible=!1,this._untrack(),this._overlay.classList.remove("indeterminate"),this._overlay.classList.add("done"),this._status.textContent="Ready",this._targetProgress=1,this._hideTimeout=setTimeout(()=>{this._overlay.classList.remove("visible"),this._showParameters(),this._hideTimeout=setTimeout(()=>this.dispose(),k)},w)}_tick(e){this._startup===!0&&this._updateResources(),this.visible&&this._hideParameters();const t=this._time>0?(e-this._time)/1e3:0;this._time=e,this._progress!==this._targetProgress&&(this._progress+=(this._targetProgress-this._progress)*(1-Math.exp(-t/.15)),this._targetProgress-this._progress<.001&&(this._progress=this._targetProgress),a(this._percent.firstChild,`${Math.round(this._progress*100)}`),this._fill.style.width=`${this._progress*100}%`)}_update(){const e=this._files>0;this._targetProgress=Math.max(this._targetProgress,e?Math.min(this._loadedFiles/this._files,.95):0),a(this._status,this._loadedFiles<this._files?"Loading":"Preparing"),a(this._count,e?`${this._loadedFiles} / ${this._files}`:`${this._resources} resources`),this._overlay.classList.toggle("indeterminate",e===!1),this._pending.length>0?a(this._asset,F(this._pending[this._pending.length-1])):this._startup===!0&&a(this._asset,this._resource)}_hideParameters(){const e=this.renderer.inspector.parameters;e===void 0||e.isVisible!==!0||(e.hide(),this._parameters=e)}_showParameters(){this._parameters!==null&&(this._parameters.show(),this._parameters=null)}}
});
