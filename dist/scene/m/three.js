__scene.define("three",["three/build/three.core.js"],{"./three.core.js":"three/build/three.core.js"},function(require,module,exports){var Wt=Object.defineProperty;var zn=Object.getOwnPropertyDescriptor;var Xn=Object.getOwnPropertyNames;var qn=Object.prototype.hasOwnProperty;var Kn=(t,i)=>{for(var n in i)Wt(t,n,{get:i[n],enumerable:!0})},Yn=(t,i,n,a)=>{if(i&&typeof i=="object"||typeof i=="function")for(let f of Xn(i))!qn.call(t,f)&&f!==n&&Wt(t,f,{get:()=>i[f],enumerable:!(a=zn(i,f))||a.enumerable});return t};var Zn=t=>Yn(Wt({},"__esModule",{value:!0}),t);var qs={};Kn(qs,{ACESFilmicToneMapping:()=>e.ACESFilmicToneMapping,AddEquation:()=>e.AddEquation,AddOperation:()=>e.AddOperation,AdditiveAnimationBlendMode:()=>r.AdditiveAnimationBlendMode,AdditiveBlending:()=>e.AdditiveBlending,AgXToneMapping:()=>e.AgXToneMapping,AlphaFormat:()=>e.AlphaFormat,AlwaysCompare:()=>e.AlwaysCompare,AlwaysDepth:()=>e.AlwaysDepth,AlwaysStencilFunc:()=>r.AlwaysStencilFunc,AmbientLight:()=>r.AmbientLight,AnimationAction:()=>r.AnimationAction,AnimationClip:()=>r.AnimationClip,AnimationLoader:()=>r.AnimationLoader,AnimationMixer:()=>r.AnimationMixer,AnimationObjectGroup:()=>r.AnimationObjectGroup,AnimationUtils:()=>r.AnimationUtils,ArcCurve:()=>r.ArcCurve,ArrayCamera:()=>e.ArrayCamera,ArrowHelper:()=>r.ArrowHelper,AttachedBindMode:()=>r.AttachedBindMode,Audio:()=>r.Audio,AudioAnalyser:()=>r.AudioAnalyser,AudioContext:()=>r.AudioContext,AudioListener:()=>r.AudioListener,AudioLoader:()=>r.AudioLoader,AxesHelper:()=>r.AxesHelper,BackSide:()=>e.BackSide,BasicDepthPacking:()=>r.BasicDepthPacking,BasicShadowMap:()=>r.BasicShadowMap,BatchedMesh:()=>r.BatchedMesh,BezierInterpolant:()=>r.BezierInterpolant,Bone:()=>r.Bone,BooleanKeyframeTrack:()=>r.BooleanKeyframeTrack,Box2:()=>r.Box2,Box3:()=>r.Box3,Box3Helper:()=>r.Box3Helper,BoxGeometry:()=>e.BoxGeometry,BoxHelper:()=>r.BoxHelper,BufferAttribute:()=>e.BufferAttribute,BufferGeometry:()=>e.BufferGeometry,BufferGeometryLoader:()=>r.BufferGeometryLoader,ByteType:()=>e.ByteType,Cache:()=>r.Cache,Camera:()=>r.Camera,CameraHelper:()=>r.CameraHelper,CanvasTexture:()=>r.CanvasTexture,CapsuleGeometry:()=>r.CapsuleGeometry,CatmullRomCurve3:()=>r.CatmullRomCurve3,CineonToneMapping:()=>e.CineonToneMapping,CircleGeometry:()=>r.CircleGeometry,ClampToEdgeWrapping:()=>e.ClampToEdgeWrapping,Clock:()=>r.Clock,Color:()=>e.Color,ColorKeyframeTrack:()=>r.ColorKeyframeTrack,ColorManagement:()=>e.ColorManagement,Compatibility:()=>r.Compatibility,CompressedArrayTexture:()=>r.CompressedArrayTexture,CompressedCubeTexture:()=>r.CompressedCubeTexture,CompressedTexture:()=>r.CompressedTexture,CompressedTextureLoader:()=>r.CompressedTextureLoader,ConeGeometry:()=>r.ConeGeometry,ConstantAlphaFactor:()=>e.ConstantAlphaFactor,ConstantColorFactor:()=>e.ConstantColorFactor,Controls:()=>r.Controls,CubeCamera:()=>e.CubeCamera,CubeDepthTexture:()=>e.CubeDepthTexture,CubeReflectionMapping:()=>e.CubeReflectionMapping,CubeRefractionMapping:()=>e.CubeRefractionMapping,CubeTexture:()=>e.CubeTexture,CubeTextureLoader:()=>r.CubeTextureLoader,CubicBezierCurve:()=>r.CubicBezierCurve,CubicBezierCurve3:()=>r.CubicBezierCurve3,CubicInterpolant:()=>r.CubicInterpolant,CullFaceBack:()=>e.CullFaceBack,CullFaceFront:()=>e.CullFaceFront,CullFaceFrontBack:()=>r.CullFaceFrontBack,CullFaceNone:()=>e.CullFaceNone,Curve:()=>r.Curve,CurvePath:()=>r.CurvePath,CustomBlending:()=>e.CustomBlending,CustomToneMapping:()=>e.CustomToneMapping,CylinderGeometry:()=>r.CylinderGeometry,Cylindrical:()=>r.Cylindrical,Data3DTexture:()=>e.Data3DTexture,DataArrayTexture:()=>e.DataArrayTexture,DataTexture:()=>e.DataTexture,DataTextureLoader:()=>r.DataTextureLoader,DataUtils:()=>r.DataUtils,DecrementStencilOp:()=>r.DecrementStencilOp,DecrementWrapStencilOp:()=>r.DecrementWrapStencilOp,DefaultLoadingManager:()=>r.DefaultLoadingManager,DepthFormat:()=>e.DepthFormat,DepthStencilFormat:()=>e.DepthStencilFormat,DepthTexture:()=>e.DepthTexture,DetachedBindMode:()=>r.DetachedBindMode,DirectionalLight:()=>r.DirectionalLight,DirectionalLightHelper:()=>r.DirectionalLightHelper,DiscreteInterpolant:()=>r.DiscreteInterpolant,DodecahedronGeometry:()=>r.DodecahedronGeometry,DoubleSide:()=>e.DoubleSide,DstAlphaFactor:()=>e.DstAlphaFactor,DstColorFactor:()=>e.DstColorFactor,DynamicCopyUsage:()=>r.DynamicCopyUsage,DynamicDrawUsage:()=>r.DynamicDrawUsage,DynamicReadUsage:()=>r.DynamicReadUsage,EdgesGeometry:()=>r.EdgesGeometry,EllipseCurve:()=>r.EllipseCurve,EqualCompare:()=>e.EqualCompare,EqualDepth:()=>e.EqualDepth,EqualStencilFunc:()=>r.EqualStencilFunc,EquirectangularReflectionMapping:()=>e.EquirectangularReflectionMapping,EquirectangularRefractionMapping:()=>e.EquirectangularRefractionMapping,Euler:()=>r.Euler,EventDispatcher:()=>e.EventDispatcher,ExternalTexture:()=>e.ExternalTexture,ExtrudeGeometry:()=>r.ExtrudeGeometry,FileLoader:()=>r.FileLoader,Float16BufferAttribute:()=>r.Float16BufferAttribute,Float32BufferAttribute:()=>e.Float32BufferAttribute,FloatType:()=>e.FloatType,Fog:()=>r.Fog,FogExp2:()=>r.FogExp2,FramebufferTexture:()=>r.FramebufferTexture,FrontSide:()=>e.FrontSide,Frustum:()=>e.Frustum,FrustumArray:()=>e.FrustumArray,GLBufferAttribute:()=>r.GLBufferAttribute,GLSL1:()=>r.GLSL1,GLSL3:()=>e.GLSL3,GreaterCompare:()=>e.GreaterCompare,GreaterDepth:()=>e.GreaterDepth,GreaterEqualCompare:()=>e.GreaterEqualCompare,GreaterEqualDepth:()=>e.GreaterEqualDepth,GreaterEqualStencilFunc:()=>r.GreaterEqualStencilFunc,GreaterStencilFunc:()=>r.GreaterStencilFunc,GridHelper:()=>r.GridHelper,Group:()=>r.Group,HTMLTexture:()=>r.HTMLTexture,HalfFloatType:()=>e.HalfFloatType,HemisphereLight:()=>r.HemisphereLight,HemisphereLightHelper:()=>r.HemisphereLightHelper,IcosahedronGeometry:()=>r.IcosahedronGeometry,ImageBitmapLoader:()=>r.ImageBitmapLoader,ImageLoader:()=>r.ImageLoader,ImageUtils:()=>r.ImageUtils,IncrementStencilOp:()=>r.IncrementStencilOp,IncrementWrapStencilOp:()=>r.IncrementWrapStencilOp,InstancedBufferAttribute:()=>r.InstancedBufferAttribute,InstancedBufferGeometry:()=>r.InstancedBufferGeometry,InstancedInterleavedBuffer:()=>r.InstancedInterleavedBuffer,InstancedMesh:()=>r.InstancedMesh,Int16BufferAttribute:()=>r.Int16BufferAttribute,Int32BufferAttribute:()=>r.Int32BufferAttribute,Int8BufferAttribute:()=>r.Int8BufferAttribute,IntType:()=>e.IntType,InterleavedBuffer:()=>r.InterleavedBuffer,InterleavedBufferAttribute:()=>r.InterleavedBufferAttribute,Interpolant:()=>r.Interpolant,InterpolateBezier:()=>r.InterpolateBezier,InterpolateDiscrete:()=>r.InterpolateDiscrete,InterpolateLinear:()=>r.InterpolateLinear,InterpolateSmooth:()=>r.InterpolateSmooth,InterpolationSamplingMode:()=>r.InterpolationSamplingMode,InterpolationSamplingType:()=>r.InterpolationSamplingType,InvertStencilOp:()=>r.InvertStencilOp,KeepStencilOp:()=>r.KeepStencilOp,KeyframeTrack:()=>r.KeyframeTrack,LOD:()=>r.LOD,LatheGeometry:()=>r.LatheGeometry,Layers:()=>e.Layers,LessCompare:()=>e.LessCompare,LessDepth:()=>e.LessDepth,LessEqualCompare:()=>e.LessEqualCompare,LessEqualDepth:()=>e.LessEqualDepth,LessEqualStencilFunc:()=>r.LessEqualStencilFunc,LessStencilFunc:()=>r.LessStencilFunc,Light:()=>r.Light,LightProbe:()=>r.LightProbe,LightShadow:()=>r.LightShadow,Line:()=>r.Line,Line3:()=>r.Line3,LineBasicMaterial:()=>r.LineBasicMaterial,LineCurve:()=>r.LineCurve,LineCurve3:()=>r.LineCurve3,LineDashedMaterial:()=>r.LineDashedMaterial,LineLoop:()=>r.LineLoop,LineSegments:()=>r.LineSegments,LinearFilter:()=>e.LinearFilter,LinearInterpolant:()=>r.LinearInterpolant,LinearMipMapLinearFilter:()=>r.LinearMipMapLinearFilter,LinearMipMapNearestFilter:()=>r.LinearMipMapNearestFilter,LinearMipmapLinearFilter:()=>e.LinearMipmapLinearFilter,LinearMipmapNearestFilter:()=>e.LinearMipmapNearestFilter,LinearSRGBColorSpace:()=>e.LinearSRGBColorSpace,LinearToneMapping:()=>e.LinearToneMapping,LinearTransfer:()=>e.LinearTransfer,Loader:()=>r.Loader,LoaderUtils:()=>r.LoaderUtils,LoadingManager:()=>r.LoadingManager,LoopOnce:()=>r.LoopOnce,LoopPingPong:()=>r.LoopPingPong,LoopRepeat:()=>r.LoopRepeat,MOUSE:()=>r.MOUSE,Material:()=>r.Material,MaterialBlending:()=>r.MaterialBlending,MaterialLoader:()=>r.MaterialLoader,MathUtils:()=>r.MathUtils,Matrix2:()=>r.Matrix2,Matrix3:()=>e.Matrix3,Matrix4:()=>e.Matrix4,MaxEquation:()=>e.MaxEquation,Mesh:()=>e.Mesh,MeshBasicMaterial:()=>r.MeshBasicMaterial,MeshDepthMaterial:()=>e.MeshDepthMaterial,MeshDistanceMaterial:()=>e.MeshDistanceMaterial,MeshLambertMaterial:()=>r.MeshLambertMaterial,MeshMatcapMaterial:()=>r.MeshMatcapMaterial,MeshNormalMaterial:()=>r.MeshNormalMaterial,MeshPhongMaterial:()=>r.MeshPhongMaterial,MeshPhysicalMaterial:()=>r.MeshPhysicalMaterial,MeshStandardMaterial:()=>r.MeshStandardMaterial,MeshToonMaterial:()=>r.MeshToonMaterial,MinEquation:()=>e.MinEquation,MirroredRepeatWrapping:()=>e.MirroredRepeatWrapping,MixOperation:()=>e.MixOperation,MultiplyBlending:()=>e.MultiplyBlending,MultiplyOperation:()=>e.MultiplyOperation,NearestFilter:()=>e.NearestFilter,NearestMipMapLinearFilter:()=>r.NearestMipMapLinearFilter,NearestMipMapNearestFilter:()=>r.NearestMipMapNearestFilter,NearestMipmapLinearFilter:()=>e.NearestMipmapLinearFilter,NearestMipmapNearestFilter:()=>e.NearestMipmapNearestFilter,NeutralToneMapping:()=>e.NeutralToneMapping,NeverCompare:()=>e.NeverCompare,NeverDepth:()=>e.NeverDepth,NeverStencilFunc:()=>r.NeverStencilFunc,NoBlending:()=>e.NoBlending,NoColorSpace:()=>e.NoColorSpace,NoNormalPacking:()=>r.NoNormalPacking,NoToneMapping:()=>e.NoToneMapping,NormalAnimationBlendMode:()=>r.NormalAnimationBlendMode,NormalBlending:()=>e.NormalBlending,NormalGAPacking:()=>r.NormalGAPacking,NormalRGPacking:()=>r.NormalRGPacking,NotEqualCompare:()=>e.NotEqualCompare,NotEqualDepth:()=>e.NotEqualDepth,NotEqualStencilFunc:()=>r.NotEqualStencilFunc,NumberKeyframeTrack:()=>r.NumberKeyframeTrack,Object3D:()=>r.Object3D,ObjectLoader:()=>r.ObjectLoader,ObjectSpaceNormalMap:()=>e.ObjectSpaceNormalMap,OctahedronGeometry:()=>r.OctahedronGeometry,OneFactor:()=>e.OneFactor,OneMinusConstantAlphaFactor:()=>e.OneMinusConstantAlphaFactor,OneMinusConstantColorFactor:()=>e.OneMinusConstantColorFactor,OneMinusDstAlphaFactor:()=>e.OneMinusDstAlphaFactor,OneMinusDstColorFactor:()=>e.OneMinusDstColorFactor,OneMinusSrcAlphaFactor:()=>e.OneMinusSrcAlphaFactor,OneMinusSrcColorFactor:()=>e.OneMinusSrcColorFactor,OrthographicCamera:()=>e.OrthographicCamera,PCFShadowMap:()=>e.PCFShadowMap,PCFSoftShadowMap:()=>e.PCFSoftShadowMap,PMREMGenerator:()=>Ct,Path:()=>r.Path,PerspectiveCamera:()=>e.PerspectiveCamera,Plane:()=>e.Plane,PlaneGeometry:()=>e.PlaneGeometry,PlaneHelper:()=>r.PlaneHelper,PointLight:()=>r.PointLight,PointLightHelper:()=>r.PointLightHelper,Points:()=>r.Points,PointsMaterial:()=>r.PointsMaterial,PolarGridHelper:()=>r.PolarGridHelper,PolyhedronGeometry:()=>r.PolyhedronGeometry,PositionalAudio:()=>r.PositionalAudio,PropertyBinding:()=>r.PropertyBinding,PropertyMixer:()=>r.PropertyMixer,QuadraticBezierCurve:()=>r.QuadraticBezierCurve,QuadraticBezierCurve3:()=>r.QuadraticBezierCurve3,Quaternion:()=>r.Quaternion,QuaternionKeyframeTrack:()=>r.QuaternionKeyframeTrack,QuaternionLinearInterpolant:()=>r.QuaternionLinearInterpolant,R11_EAC_Format:()=>e.R11_EAC_Format,RED_GREEN_RGTC2_Format:()=>e.RED_GREEN_RGTC2_Format,RED_RGTC1_Format:()=>e.RED_RGTC1_Format,REVISION:()=>e.REVISION,RG11_EAC_Format:()=>e.RG11_EAC_Format,RGBADepthPacking:()=>r.RGBADepthPacking,RGBAFormat:()=>e.RGBAFormat,RGBAIntegerFormat:()=>e.RGBAIntegerFormat,RGBA_ASTC_10x10_Format:()=>e.RGBA_ASTC_10x10_Format,RGBA_ASTC_10x5_Format:()=>e.RGBA_ASTC_10x5_Format,RGBA_ASTC_10x6_Format:()=>e.RGBA_ASTC_10x6_Format,RGBA_ASTC_10x8_Format:()=>e.RGBA_ASTC_10x8_Format,RGBA_ASTC_12x10_Format:()=>e.RGBA_ASTC_12x10_Format,RGBA_ASTC_12x12_Format:()=>e.RGBA_ASTC_12x12_Format,RGBA_ASTC_4x4_Format:()=>e.RGBA_ASTC_4x4_Format,RGBA_ASTC_5x4_Format:()=>e.RGBA_ASTC_5x4_Format,RGBA_ASTC_5x5_Format:()=>e.RGBA_ASTC_5x5_Format,RGBA_ASTC_6x5_Format:()=>e.RGBA_ASTC_6x5_Format,RGBA_ASTC_6x6_Format:()=>e.RGBA_ASTC_6x6_Format,RGBA_ASTC_8x5_Format:()=>e.RGBA_ASTC_8x5_Format,RGBA_ASTC_8x6_Format:()=>e.RGBA_ASTC_8x6_Format,RGBA_ASTC_8x8_Format:()=>e.RGBA_ASTC_8x8_Format,RGBA_BPTC_Format:()=>e.RGBA_BPTC_Format,RGBA_ETC2_EAC_Format:()=>e.RGBA_ETC2_EAC_Format,RGBA_PVRTC_2BPPV1_Format:()=>e.RGBA_PVRTC_2BPPV1_Format,RGBA_PVRTC_4BPPV1_Format:()=>e.RGBA_PVRTC_4BPPV1_Format,RGBA_S3TC_DXT1_Format:()=>e.RGBA_S3TC_DXT1_Format,RGBA_S3TC_DXT3_Format:()=>e.RGBA_S3TC_DXT3_Format,RGBA_S3TC_DXT5_Format:()=>e.RGBA_S3TC_DXT5_Format,RGBDepthPacking:()=>r.RGBDepthPacking,RGBFormat:()=>e.RGBFormat,RGBIntegerFormat:()=>r.RGBIntegerFormat,RGB_BPTC_SIGNED_Format:()=>e.RGB_BPTC_SIGNED_Format,RGB_BPTC_UNSIGNED_Format:()=>e.RGB_BPTC_UNSIGNED_Format,RGB_ETC1_Format:()=>e.RGB_ETC1_Format,RGB_ETC2_Format:()=>e.RGB_ETC2_Format,RGB_PVRTC_2BPPV1_Format:()=>e.RGB_PVRTC_2BPPV1_Format,RGB_PVRTC_4BPPV1_Format:()=>e.RGB_PVRTC_4BPPV1_Format,RGB_S3TC_DXT1_Format:()=>e.RGB_S3TC_DXT1_Format,RGDepthPacking:()=>r.RGDepthPacking,RGFormat:()=>e.RGFormat,RGIntegerFormat:()=>e.RGIntegerFormat,RawShaderMaterial:()=>e.RawShaderMaterial,Ray:()=>r.Ray,Raycaster:()=>r.Raycaster,RectAreaLight:()=>r.RectAreaLight,RedFormat:()=>e.RedFormat,RedIntegerFormat:()=>e.RedIntegerFormat,ReinhardToneMapping:()=>e.ReinhardToneMapping,RenderObjectRefreshType:()=>r.RenderObjectRefreshType,RenderTarget:()=>r.RenderTarget,RenderTarget3D:()=>r.RenderTarget3D,RepeatWrapping:()=>e.RepeatWrapping,ReplaceStencilOp:()=>r.ReplaceStencilOp,ReverseSubtractEquation:()=>e.ReverseSubtractEquation,RingGeometry:()=>r.RingGeometry,SIGNED_R11_EAC_Format:()=>e.SIGNED_R11_EAC_Format,SIGNED_RED_GREEN_RGTC2_Format:()=>e.SIGNED_RED_GREEN_RGTC2_Format,SIGNED_RED_RGTC1_Format:()=>e.SIGNED_RED_RGTC1_Format,SIGNED_RG11_EAC_Format:()=>e.SIGNED_RG11_EAC_Format,SRGBColorSpace:()=>e.SRGBColorSpace,SRGBTransfer:()=>e.SRGBTransfer,Scene:()=>r.Scene,ShaderChunk:()=>Ue,ShaderLib:()=>mt,ShaderMaterial:()=>e.ShaderMaterial,ShadowMaterial:()=>r.ShadowMaterial,Shape:()=>r.Shape,ShapeGeometry:()=>r.ShapeGeometry,ShapePath:()=>r.ShapePath,ShapeUtils:()=>r.ShapeUtils,ShortType:()=>e.ShortType,Skeleton:()=>r.Skeleton,SkeletonHelper:()=>r.SkeletonHelper,SkinnedMesh:()=>r.SkinnedMesh,Source:()=>r.Source,Sphere:()=>r.Sphere,SphereGeometry:()=>r.SphereGeometry,Spherical:()=>r.Spherical,SphericalHarmonics3:()=>r.SphericalHarmonics3,SplineCurve:()=>r.SplineCurve,SpotLight:()=>r.SpotLight,SpotLightHelper:()=>r.SpotLightHelper,Sprite:()=>r.Sprite,SpriteMaterial:()=>r.SpriteMaterial,SrcAlphaFactor:()=>e.SrcAlphaFactor,SrcAlphaSaturateFactor:()=>e.SrcAlphaSaturateFactor,SrcColorFactor:()=>e.SrcColorFactor,StaticCopyUsage:()=>r.StaticCopyUsage,StaticDrawUsage:()=>r.StaticDrawUsage,StaticReadUsage:()=>r.StaticReadUsage,StereoCamera:()=>r.StereoCamera,StreamCopyUsage:()=>r.StreamCopyUsage,StreamDrawUsage:()=>r.StreamDrawUsage,StreamReadUsage:()=>r.StreamReadUsage,StringKeyframeTrack:()=>r.StringKeyframeTrack,SubtractEquation:()=>e.SubtractEquation,SubtractiveBlending:()=>e.SubtractiveBlending,TOUCH:()=>r.TOUCH,TangentSpaceNormalMap:()=>e.TangentSpaceNormalMap,TetrahedronGeometry:()=>r.TetrahedronGeometry,Texture:()=>e.Texture,TextureLoader:()=>r.TextureLoader,TextureSource:()=>r.TextureSource,TextureUtils:()=>r.TextureUtils,Timer:()=>r.Timer,TimestampQuery:()=>r.TimestampQuery,TorusGeometry:()=>r.TorusGeometry,TorusKnotGeometry:()=>r.TorusKnotGeometry,Triangle:()=>r.Triangle,TriangleFanDrawMode:()=>r.TriangleFanDrawMode,TriangleStripDrawMode:()=>r.TriangleStripDrawMode,TrianglesDrawMode:()=>r.TrianglesDrawMode,TubeGeometry:()=>r.TubeGeometry,UVMapping:()=>r.UVMapping,Uint16BufferAttribute:()=>e.Uint16BufferAttribute,Uint32BufferAttribute:()=>e.Uint32BufferAttribute,Uint8BufferAttribute:()=>r.Uint8BufferAttribute,Uint8ClampedBufferAttribute:()=>r.Uint8ClampedBufferAttribute,Uniform:()=>r.Uniform,UniformsGroup:()=>r.UniformsGroup,UniformsLib:()=>de,UniformsUtils:()=>e.UniformsUtils,UnsignedByteType:()=>e.UnsignedByteType,UnsignedInt101111Type:()=>e.UnsignedInt101111Type,UnsignedInt248Type:()=>e.UnsignedInt248Type,UnsignedInt5999Type:()=>e.UnsignedInt5999Type,UnsignedIntType:()=>e.UnsignedIntType,UnsignedShort4444Type:()=>e.UnsignedShort4444Type,UnsignedShort5551Type:()=>e.UnsignedShort5551Type,UnsignedShortType:()=>e.UnsignedShortType,VSMShadowMap:()=>e.VSMShadowMap,Vector2:()=>e.Vector2,Vector3:()=>e.Vector3,Vector4:()=>e.Vector4,VectorKeyframeTrack:()=>r.VectorKeyframeTrack,VideoFrameTexture:()=>r.VideoFrameTexture,VideoTexture:()=>r.VideoTexture,WebGL3DRenderTarget:()=>r.WebGL3DRenderTarget,WebGLArrayRenderTarget:()=>r.WebGLArrayRenderTarget,WebGLCoordinateSystem:()=>e.WebGLCoordinateSystem,WebGLCubeRenderTarget:()=>wt,WebGLRenderTarget:()=>e.WebGLRenderTarget,WebGLRenderer:()=>Bn,WebGLUtils:()=>qt,WebGPUCoordinateSystem:()=>r.WebGPUCoordinateSystem,WebXRController:()=>e.WebXRController,WireframeGeometry:()=>r.WireframeGeometry,WrapAroundEnding:()=>r.WrapAroundEnding,ZeroCurvatureEnding:()=>r.ZeroCurvatureEnding,ZeroFactor:()=>e.ZeroFactor,ZeroSlopeEnding:()=>r.ZeroSlopeEnding,ZeroStencilOp:()=>r.ZeroStencilOp,createCanvasElement:()=>e.createCanvasElement,error:()=>e.error,getConsoleFunction:()=>r.getConsoleFunction,log:()=>e.log,setConsoleFunction:()=>r.setConsoleFunction,warn:()=>e.warn,warnOnce:()=>e.warnOnce});module.exports=Zn(qs);var e=require("./three.core.js"),r=require("./three.core.js");function an(){let t=null,i=!1,n=null,a=null;function f(c,h){a=t.requestAnimationFrame(f),n(c,h)}return{start:function(){i!==!0&&n!==null&&t!==null&&(a=t.requestAnimationFrame(f),i=!0)},stop:function(){t!==null&&t.cancelAnimationFrame(a),i=!1},setAnimationLoop:function(c){n=c},setContext:function(c){t=c}}}function $n(t){const i=new WeakMap;function n(b,N){const O=b.array,F=b.usage,S=O.byteLength,T=t.createBuffer();t.bindBuffer(N,T),t.bufferData(N,O,F),b.onUploadCallback();let A;if(O instanceof Float32Array)A=t.FLOAT;else if(typeof Float16Array<"u"&&O instanceof Float16Array)A=t.HALF_FLOAT;else if(O instanceof Uint16Array)A=t.UNSIGNED_SHORT;else if(O instanceof Int16Array)A=t.SHORT;else if(O instanceof Uint32Array)A=t.UNSIGNED_INT;else if(O instanceof Int32Array)A=t.INT;else if(O instanceof Int8Array)A=t.BYTE;else if(O instanceof Uint8Array)A=t.UNSIGNED_BYTE;else if(O instanceof Uint8ClampedArray)A=t.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+O);return{buffer:T,type:A,bytesPerElement:O.BYTES_PER_ELEMENT,version:b.version,size:S}}function a(b,N,O){const F=N.array,S=N.updateRanges;if(t.bindBuffer(O,b),S.length===0)t.bufferSubData(O,0,F);else{S.sort(f);let T=0;for(let A=1;A<S.length;A++){const H=S[T],u=S[A];u.start<=H.start+H.count+1?H.count=Math.max(H.count,u.start+u.count-H.start):(++T,S[T]=u)}S.length=T+1;for(let A=0,H=S.length;A<H;A++){const u=S[A];t.bufferSubData(O,u.start*F.BYTES_PER_ELEMENT,F,u.start,u.count)}N.clearUpdateRanges()}N.onUploadCallback()}function f(b,N){return b.start-N.start}function c(b){return b.isInterleavedBufferAttribute&&(b=b.data),i.get(b)}function h(b){b.isInterleavedBufferAttribute&&(b=b.data);const N=i.get(b);N&&(t.deleteBuffer(N.buffer),i.delete(b))}function x(b,N){if(b.isInterleavedBufferAttribute&&(b=b.data),b.isGLBufferAttribute){const F=i.get(b);(!F||F.version<b.version)&&i.set(b,{buffer:b.buffer,type:b.type,bytesPerElement:b.elementSize,version:b.version});return}const O=i.get(b);if(O===void 0)i.set(b,n(b,N));else if(O.version<b.version){if(O.size!==b.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");a(O.buffer,b,N),O.version=b.version}}return{get:c,remove:h,update:x}}var Qn=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Jn=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,jn=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,ei=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,ti=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,ni=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,ii=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,ri=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ai=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,oi=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,si=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,li=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,ci=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,fi=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,di=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,ui=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,pi=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,hi=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,mi=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,_i=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,gi=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,vi=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Si=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Ei=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Mi=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,xi=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ti=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Ri=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Ai=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,bi="gl_FragColor = linearToOutputTexel( gl_FragColor );",Ci=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Li=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Pi=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Di=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,wi=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Ui=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Ni=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Ii=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,yi=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Fi=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Oi=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Bi=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Gi=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Hi=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Vi=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,Wi=`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,ki=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,zi=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Xi=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,qi=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Ki=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Yi=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,Zi=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,$i=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Qi=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ji=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,ji=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,er=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,tr=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,nr=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,ir=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,rr=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,ar=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,or=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,sr=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,lr=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,cr=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,fr=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,dr=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ur=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,pr=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,hr=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,mr=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,_r=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,gr=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,vr=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Sr=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Er=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Mr=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,xr=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Tr=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Rr=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ar=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,br=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Cr=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Lr=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Pr=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Dr=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,wr=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Ur=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Nr=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Ir=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,yr=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Fr=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Or=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Br=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Gr=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Hr=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Vr=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Wr=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,kr=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,zr=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Xr=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,qr=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Kr=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Yr=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Zr=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const $r=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Qr=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Jr=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,jr=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ea=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ta=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,na=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,ia=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,ra=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,aa=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,oa=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,sa=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,la=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,ca=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,fa=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,da=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ua=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,pa=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ha=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,ma=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,_a=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,ga=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,va=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Sa=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ea=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Ma=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,xa=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ta=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ra=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Aa=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ba=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ca=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,La=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Pa=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Ue={alphahash_fragment:Qn,alphahash_pars_fragment:Jn,alphamap_fragment:jn,alphamap_pars_fragment:ei,alphatest_fragment:ti,alphatest_pars_fragment:ni,aomap_fragment:ii,aomap_pars_fragment:ri,batching_pars_vertex:ai,batching_vertex:oi,begin_vertex:si,beginnormal_vertex:li,bsdfs:ci,iridescence_fragment:fi,bumpmap_pars_fragment:di,clipping_planes_fragment:ui,clipping_planes_pars_fragment:pi,clipping_planes_pars_vertex:hi,clipping_planes_vertex:mi,color_fragment:_i,color_pars_fragment:gi,color_pars_vertex:vi,color_vertex:Si,common:Ei,defaultnormal_vertex:Mi,displacementmap_pars_vertex:xi,displacementmap_vertex:Ti,emissivemap_fragment:Ri,emissivemap_pars_fragment:Ai,colorspace_fragment:bi,colorspace_pars_fragment:Ci,envmap_fragment:Li,envmap_common_pars_fragment:Pi,envmap_pars_fragment:Di,envmap_pars_vertex:wi,envmap_physical_pars_fragment:Wi,envmap_vertex:Ui,fog_vertex:Ni,fog_pars_vertex:Ii,fog_fragment:yi,fog_pars_fragment:Fi,gradientmap_pars_fragment:Oi,lightmap_pars_fragment:Bi,lights_lambert_fragment:Gi,lights_lambert_pars_fragment:Hi,lights_pars_begin:Vi,lights_toon_fragment:ki,lights_toon_pars_fragment:zi,lights_phong_fragment:Xi,lights_phong_pars_fragment:qi,lights_physical_fragment:Ki,lights_physical_pars_fragment:Yi,lights_fragment_begin:Zi,lights_fragment_maps:$i,lights_fragment_end:Qi,lightprobes_pars_fragment:Ji,logdepthbuf_fragment:ji,logdepthbuf_pars_fragment:er,logdepthbuf_pars_vertex:tr,logdepthbuf_vertex:nr,map_fragment:ir,map_pars_fragment:rr,map_particle_fragment:ar,map_particle_pars_fragment:or,metalnessmap_fragment:sr,metalnessmap_pars_fragment:lr,morphinstance_vertex:cr,morphcolor_vertex:fr,morphnormal_vertex:dr,morphtarget_pars_vertex:ur,morphtarget_vertex:pr,normal_fragment_begin:hr,normal_fragment_maps:mr,normal_pars_fragment:_r,normal_pars_vertex:gr,normal_vertex:vr,normalmap_pars_fragment:Sr,clearcoat_normal_fragment_begin:Er,clearcoat_normal_fragment_maps:Mr,clearcoat_pars_fragment:xr,iridescence_pars_fragment:Tr,opaque_fragment:Rr,packing:Ar,premultiplied_alpha_fragment:br,project_vertex:Cr,dithering_fragment:Lr,dithering_pars_fragment:Pr,roughnessmap_fragment:Dr,roughnessmap_pars_fragment:wr,shadowmap_pars_fragment:Ur,shadowmap_pars_vertex:Nr,shadowmap_vertex:Ir,shadowmask_pars_fragment:yr,skinbase_vertex:Fr,skinning_pars_vertex:Or,skinning_vertex:Br,skinnormal_vertex:Gr,specularmap_fragment:Hr,specularmap_pars_fragment:Vr,tonemapping_fragment:Wr,tonemapping_pars_fragment:kr,transmission_fragment:zr,transmission_pars_fragment:Xr,uv_pars_fragment:qr,uv_pars_vertex:Kr,uv_vertex:Yr,worldpos_vertex:Zr,background_vert:$r,background_frag:Qr,backgroundCube_vert:Jr,backgroundCube_frag:jr,cube_vert:ea,cube_frag:ta,depth_vert:na,depth_frag:ia,distance_vert:ra,distance_frag:aa,equirect_vert:oa,equirect_frag:sa,linedashed_vert:la,linedashed_frag:ca,meshbasic_vert:fa,meshbasic_frag:da,meshlambert_vert:ua,meshlambert_frag:pa,meshmatcap_vert:ha,meshmatcap_frag:ma,meshnormal_vert:_a,meshnormal_frag:ga,meshphong_vert:va,meshphong_frag:Sa,meshphysical_vert:Ea,meshphysical_frag:Ma,meshtoon_vert:xa,meshtoon_frag:Ta,points_vert:Ra,points_frag:Aa,shadow_vert:ba,shadow_frag:Ca,sprite_vert:La,sprite_frag:Pa};class wt extends e.WebGLRenderTarget{constructor(i=1,n={}){super(i,i,n),this.isWebGLCubeRenderTarget=!0;const a={width:i,height:i,depth:1},f=[a,a,a,a,a,a];this.texture=new e.CubeTexture(f),this._setTextureOptions(n),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(i,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;const a={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},f=new e.BoxGeometry(5,5,5),c=new e.ShaderMaterial({name:"CubemapFromEquirect",uniforms:(0,e.cloneUniforms)(a.uniforms),vertexShader:a.vertexShader,fragmentShader:a.fragmentShader,side:e.BackSide,blending:e.NoBlending});c.uniforms.tEquirect.value=n;const h=new e.Mesh(f,c),x=n.minFilter;return n.minFilter===e.LinearMipmapLinearFilter&&(n.minFilter=e.LinearFilter),new e.CubeCamera(1,10,this).update(i,h),n.minFilter=x,h.geometry.dispose(),h.material.dispose(),this}clear(i,n=!0,a=!0,f=!0){const c=i.getRenderTarget();for(let h=0;h<6;h++)i.setRenderTarget(this,h),i.clear(n,a,f);i.setRenderTarget(c)}}class on{constructor(i,n){this._renderer=i,this._name=n,this._cubeCamera=new e.CubeCamera(1,10,null),this._boxMesh=new e.Mesh(new e.BoxGeometry(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(i,n){let a;return i.mapping===e.CubeReflectionMapping||i.mapping===e.CubeRefractionMapping?(this._cubemapMaterial===null&&(this._cubemapMaterial=ln(this._name)),a=this._cubemapMaterial,a.uniforms.flipEnvMap.value=i.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=sn(this._name)),a=this._equirectMaterial),a.uniforms.envMap.value=i,this.render(n,0,a),n}render(i,n,a){const f=this._boxMesh,c=this._cubeCamera;f.material=a,c.renderTarget=i,c.activeMipmapLevel=n;const h=i.width>>n;i.viewport.set(0,0,h,h),c.update(this._renderer,f),i.viewport.set(0,0,i.width,i.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ln(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=sn(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(i){this._boxMesh.material=i,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}}function It(t,i,n){return new wt(t,{minFilter:e.LinearMipmapLinearFilter,generateMipmaps:i,type:e.HalfFloatType,colorSpace:e.LinearSRGBColorSpace,depthBuffer:n})}function At(t,i,n){return new e.ShaderMaterial({name:t,uniforms:i,vertexShader:Ue.cube_vert,fragmentShader:n,side:e.BackSide,blending:e.NoBlending,depthTest:!1,depthWrite:!1})}function sn(t){return At(t+"EquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function ln(t){return At(t+"CubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}const Da=256,cn=256,wa=512;class Ua{constructor(i){this._cubeMapGenerator=new on(i,"BackgroundBlur"),this._sourceTarget=null,this._blurMaterial=null}fromTexture(i,n,a=null){const f=n*9-1,c=(f<0?Math.max(f+1,0):Math.pow(2,f))/64,h=Math.min(Math.max((0,e.floorPowerOfTwo)(6/c),16),Da),x=Math.min(2*h,cn),b=2/x,N=2/h,O=Math.max(Math.sqrt(Math.max(c*c-N*N/3-b*b/6,0)),.25*N);a!==null&&a.width!==h&&(a.dispose(),a=null),a===null&&(a=It(h,!1,!1),a.texture.minFilter=e.LinearFilter);const F=this._getSourceTarget(i);this._blurMaterial===null&&(this._blurMaterial=Na());const S=this._blurMaterial.uniforms;return S.envMap.value=F.texture,S.falloff.value=-.5/(O*O),S.level.value=Math.log2(F.width/x),S.sourceSize.value=x,S.radius.value=h>16?Math.ceil(4*O/b):0,this._cubeMapGenerator.render(a,0,this._blurMaterial),a}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(i){const n=i.image,f=i.mapping===e.CubeReflectionMapping||i.mapping===e.CubeRefractionMapping?n[0].width||n[0].image.width:n.width/8,c=Math.min(Math.max((0,e.floorPowerOfTwo)(f),cn),wa);return this._sourceTarget!==null&&this._sourceTarget.width!==c&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=It(c,!0,!1)),this._cubeMapGenerator.fromTexture(i,this._sourceTarget),this._sourceTarget}}function Na(){return At("BackgroundBlur",{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}const de={common:{diffuse:{value:new e.Color(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new e.Matrix3},alphaMap:{value:null},alphaMapTransform:{value:new e.Matrix3},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new e.Matrix3}},envmap:{envMap:{value:null},envMapRotation:{value:new e.Matrix3},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new e.Matrix3}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new e.Matrix3}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new e.Matrix3},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new e.Matrix3},normalScale:{value:new e.Vector2(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new e.Matrix3},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new e.Matrix3}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new e.Matrix3}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new e.Matrix3}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new e.Color(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new e.Color(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new e.Matrix3},alphaTest:{value:0},uvTransform:{value:new e.Matrix3}},sprite:{diffuse:{value:new e.Color(16777215)},opacity:{value:1},center:{value:new e.Vector2(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new e.Matrix3},alphaMap:{value:null},alphaMapTransform:{value:new e.Matrix3},alphaTest:{value:0}}},mt={basic:{uniforms:(0,e.mergeUniforms)([de.common,de.specularmap,de.envmap,de.aomap,de.lightmap,de.fog]),vertexShader:Ue.meshbasic_vert,fragmentShader:Ue.meshbasic_frag},lambert:{uniforms:(0,e.mergeUniforms)([de.common,de.specularmap,de.envmap,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.fog,de.lights,{emissive:{value:new e.Color(0)},envMapIntensity:{value:1}}]),vertexShader:Ue.meshlambert_vert,fragmentShader:Ue.meshlambert_frag},phong:{uniforms:(0,e.mergeUniforms)([de.common,de.specularmap,de.envmap,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.fog,de.lights,{emissive:{value:new e.Color(0)},specular:{value:new e.Color(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Ue.meshphong_vert,fragmentShader:Ue.meshphong_frag},standard:{uniforms:(0,e.mergeUniforms)([de.common,de.envmap,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.roughnessmap,de.metalnessmap,de.fog,de.lights,{emissive:{value:new e.Color(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ue.meshphysical_vert,fragmentShader:Ue.meshphysical_frag},toon:{uniforms:(0,e.mergeUniforms)([de.common,de.aomap,de.lightmap,de.emissivemap,de.bumpmap,de.normalmap,de.displacementmap,de.gradientmap,de.fog,de.lights,{emissive:{value:new e.Color(0)}}]),vertexShader:Ue.meshtoon_vert,fragmentShader:Ue.meshtoon_frag},matcap:{uniforms:(0,e.mergeUniforms)([de.common,de.bumpmap,de.normalmap,de.displacementmap,de.fog,{matcap:{value:null}}]),vertexShader:Ue.meshmatcap_vert,fragmentShader:Ue.meshmatcap_frag},points:{uniforms:(0,e.mergeUniforms)([de.points,de.fog]),vertexShader:Ue.points_vert,fragmentShader:Ue.points_frag},dashed:{uniforms:(0,e.mergeUniforms)([de.common,de.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ue.linedashed_vert,fragmentShader:Ue.linedashed_frag},depth:{uniforms:(0,e.mergeUniforms)([de.common,de.displacementmap]),vertexShader:Ue.depth_vert,fragmentShader:Ue.depth_frag},normal:{uniforms:(0,e.mergeUniforms)([de.common,de.bumpmap,de.normalmap,de.displacementmap,{opacity:{value:1}}]),vertexShader:Ue.meshnormal_vert,fragmentShader:Ue.meshnormal_frag},sprite:{uniforms:(0,e.mergeUniforms)([de.sprite,de.fog]),vertexShader:Ue.sprite_vert,fragmentShader:Ue.sprite_frag},background:{uniforms:{uvTransform:{value:new e.Matrix3},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ue.background_vert,fragmentShader:Ue.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new e.Matrix3}},vertexShader:Ue.backgroundCube_vert,fragmentShader:Ue.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ue.cube_vert,fragmentShader:Ue.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ue.equirect_vert,fragmentShader:Ue.equirect_frag},distance:{uniforms:(0,e.mergeUniforms)([de.common,de.displacementmap,{referencePosition:{value:new e.Vector3},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ue.distance_vert,fragmentShader:Ue.distance_frag},shadow:{uniforms:(0,e.mergeUniforms)([de.lights,de.fog,{color:{value:new e.Color(0)},opacity:{value:1}}]),vertexShader:Ue.shadow_vert,fragmentShader:Ue.shadow_frag}};mt.physical={uniforms:(0,e.mergeUniforms)([mt.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new e.Matrix3},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new e.Matrix3},clearcoatNormalScale:{value:new e.Vector2(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new e.Matrix3},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new e.Matrix3},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new e.Matrix3},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new e.Matrix3},sheen:{value:0},sheenColor:{value:new e.Color(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new e.Matrix3},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new e.Matrix3},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new e.Matrix3},transmissionSamplerSize:{value:new e.Vector2},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new e.Matrix3},attenuationDistance:{value:0},attenuationColor:{value:new e.Color(0)},specularColor:{value:new e.Color(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new e.Matrix3},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new e.Matrix3},anisotropyVector:{value:new e.Vector2},anisotropyMap:{value:null},anisotropyMapTransform:{value:new e.Matrix3}}]),vertexShader:Ue.meshphysical_vert,fragmentShader:Ue.meshphysical_frag};const yt={r:0,b:0,g:0},Ia=new e.Matrix4,fn=new e.Matrix3;fn.set(-1,0,0,0,1,0,0,0,1);function ya(t,i,n,a,f,c){const h=new e.Color(0);let x=f===!0?0:1,b,N,O=null,F=0,S=null,T=new WeakMap,A=null;function H(D){let g=D.isScene===!0?D.background:null;if(g&&g.isTexture){const o=g.mapping;(o===e.CubeReflectionMapping||o===e.CubeRefractionMapping||o===e.EquirectangularReflectionMapping||o===e.EquirectangularRefractionMapping)&&D.backgroundBlurriness>0&&g.isPMREMTexture===!1?g=u(D):g=i.get(g)}return g}function u(D){const g=D.background;let o=T.get(D);o===void 0&&(o={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){o.texture.removeEventListener("dispose",o.onTextureDispose),o.texture=null,o.renderTarget.dispose(),o.renderTarget=null}},T.set(D,o));const m=D.backgroundBlurriness;if(o.texture!==g||o.version!==g.pmremVersion||o.blurriness!==m){const X=g.image;if(!(X&&(g.isCubeTexture===!0?X.length===6&&X.includes(void 0)===!1:X.height>0)))return null;A===null&&(A=new Ua(t)),o.renderTarget=A.fromTexture(g,m,o.renderTarget),o.texture!==g&&(o.texture!==null&&o.texture.removeEventListener("dispose",o.onTextureDispose),g.addEventListener("dispose",o.onTextureDispose),o.texture=g),o.version=g.pmremVersion,o.blurriness=m}return o.renderTarget.texture}function d(D){let g=!1;const o=H(D);o===null?y(h,x):o&&o.isColor&&(y(o,1),g=!0);const m=t.xr.getEnvironmentBlendMode();m==="additive"?n.buffers.color.setClear(0,0,0,1,c):m==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,c),(t.autoClear||g)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil))}function M(D,g){const o=H(g);o&&o.isCubeTexture?(N===void 0&&(N=new e.Mesh(new e.BoxGeometry(1,1,1),new e.ShaderMaterial({name:"BackgroundCubeMaterial",uniforms:(0,e.cloneUniforms)(mt.backgroundCube.uniforms),vertexShader:mt.backgroundCube.vertexShader,fragmentShader:mt.backgroundCube.fragmentShader,side:e.BackSide,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),N.geometry.deleteAttribute("normal"),N.geometry.deleteAttribute("uv"),N.onBeforeRender=function(m,X,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(N.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),a.update(N)),N.material.uniforms.envMap.value=o,N.material.uniforms.backgroundBlurriness.value=g.backgroundBlurriness,N.material.uniforms.backgroundIntensity.value=g.backgroundIntensity,N.material.uniforms.backgroundRotation.value.setFromMatrix4(Ia.makeRotationFromEuler(g.backgroundRotation)).transpose(),o.isRenderTargetTexture===!1&&N.material.uniforms.backgroundRotation.value.premultiply(fn),N.material.toneMapped=e.ColorManagement.getTransfer(o.colorSpace)!==e.SRGBTransfer,(O!==o||F!==o.version||S!==t.toneMapping)&&(N.material.needsUpdate=!0,O=o,F=o.version,S=t.toneMapping),N.layers.enableAll(),D.unshift(N,N.geometry,N.material,0,0,null)):o&&o.isTexture&&(b===void 0&&(b=new e.Mesh(new e.PlaneGeometry(2,2),new e.ShaderMaterial({name:"BackgroundMaterial",uniforms:(0,e.cloneUniforms)(mt.background.uniforms),vertexShader:mt.background.vertexShader,fragmentShader:mt.background.fragmentShader,side:e.FrontSide,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),b.geometry.deleteAttribute("normal"),Object.defineProperty(b.material,"map",{get:function(){return this.uniforms.t2D.value}}),a.update(b)),b.material.uniforms.t2D.value=o,b.material.uniforms.backgroundIntensity.value=g.backgroundIntensity,b.material.toneMapped=e.ColorManagement.getTransfer(o.colorSpace)!==e.SRGBTransfer,o.matrixAutoUpdate===!0&&o.updateMatrix(),b.material.uniforms.uvTransform.value.copy(o.matrix),(O!==o||F!==o.version||S!==t.toneMapping)&&(b.material.needsUpdate=!0,O=o,F=o.version,S=t.toneMapping),b.layers.enableAll(),D.unshift(b,b.geometry,b.material,0,0,null))}function y(D,g){D.getRGB(yt,(0,e.getUnlitUniformColorSpace)(t)),n.buffers.color.setClear(yt.r,yt.g,yt.b,g,c)}function C(){N!==void 0&&(N.geometry.dispose(),N.material.dispose(),N=void 0),b!==void 0&&(b.geometry.dispose(),b.material.dispose(),b=void 0),T=new WeakMap,A!==null&&(A.dispose(),A=null)}return{getClearColor:function(){return h},setClearColor:function(D,g=1){h.set(D),x=g,y(h,x)},getClearAlpha:function(){return x},setClearAlpha:function(D){x=D,y(h,x)},render:d,addToRenderList:M,dispose:C}}function Fa(t,i){const n=t.getParameter(t.MAX_VERTEX_ATTRIBS),a={},f=S(null);let c=f,h=!1;function x(B,Y,w,z,ee){let j=!1;const V=F(B,z,w,Y);c!==V&&(c=V,N(c.object)),j=T(B,z,w,ee),j&&A(B,z,w,ee),ee!==null&&i.update(ee,t.ELEMENT_ARRAY_BUFFER),(j||h)&&(h=!1,C(B,Y,w,z),ee!==null&&t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,i.get(ee).buffer))}function b(){return t.createVertexArray()}function N(B){return t.bindVertexArray(B)}function O(B){return t.deleteVertexArray(B)}function F(B,Y,w,z){const ee=z.wireframe===!0;let j=a[Y.id];j===void 0&&(j={},a[Y.id]=j);const V=B.isInstancedMesh===!0?B.id:0;let te=j[V];te===void 0&&(te={},j[V]=te);let Z=te[w.id];Z===void 0&&(Z={},te[w.id]=Z);let ie=Z[ee];return ie===void 0&&(ie=S(b()),Z[ee]=ie),ie}function S(B){const Y=[],w=[],z=[];for(let ee=0;ee<n;ee++)Y[ee]=0,w[ee]=0,z[ee]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:Y,enabledAttributes:w,attributeDivisors:z,object:B,attributes:{},index:null}}function T(B,Y,w,z){const ee=c.attributes,j=Y.attributes;let V=0;const te=w.getAttributes();for(const Z in te)if(te[Z].location>=0){const Te=ee[Z];let Re=j[Z];if(Re===void 0&&(Z==="instanceMatrix"&&B.instanceMatrix&&(Re=B.instanceMatrix),Z==="instanceColor"&&B.instanceColor&&(Re=B.instanceColor)),Te===void 0||Te.attribute!==Re||Re&&Te.data!==Re.data)return!0;V++}return c.attributesNum!==V||c.index!==z}function A(B,Y,w,z){const ee={},j=Y.attributes;let V=0;const te=w.getAttributes();for(const Z in te)if(te[Z].location>=0){let Te=j[Z];Te===void 0&&(Z==="instanceMatrix"&&B.instanceMatrix&&(Te=B.instanceMatrix),Z==="instanceColor"&&B.instanceColor&&(Te=B.instanceColor));const Re={};Re.attribute=Te,Te&&Te.data&&(Re.data=Te.data),ee[Z]=Re,V++}c.attributes=ee,c.attributesNum=V,c.index=z}function H(){const B=c.newAttributes;for(let Y=0,w=B.length;Y<w;Y++)B[Y]=0}function u(B){d(B,0)}function d(B,Y){const w=c.newAttributes,z=c.enabledAttributes,ee=c.attributeDivisors;w[B]=1,z[B]===0&&(t.enableVertexAttribArray(B),z[B]=1),ee[B]!==Y&&(t.vertexAttribDivisor(B,Y),ee[B]=Y)}function M(){const B=c.newAttributes,Y=c.enabledAttributes;for(let w=0,z=Y.length;w<z;w++)Y[w]!==B[w]&&(t.disableVertexAttribArray(w),Y[w]=0)}function y(B,Y,w,z,ee,j,V){V===!0?t.vertexAttribIPointer(B,Y,w,ee,j):t.vertexAttribPointer(B,Y,w,z,ee,j)}function C(B,Y,w,z){H();const ee=z.attributes,j=w.getAttributes(),V=Y.defaultAttributeValues;for(const te in j){const Z=j[te];if(Z.location>=0){let ie=ee[te];if(ie===void 0&&(te==="instanceMatrix"&&B.instanceMatrix&&(ie=B.instanceMatrix),te==="instanceColor"&&B.instanceColor&&(ie=B.instanceColor)),ie!==void 0){const Te=ie.normalized,Re=ie.itemSize,Ve=i.get(ie);if(Ve===void 0)continue;const K=Ve.buffer,me=Ve.type,Ee=Ve.bytesPerElement,Le=me===t.INT||me===t.UNSIGNED_INT||ie.gpuType===e.IntType;if(ie.isInterleavedBufferAttribute){const _e=ie.data,Fe=_e.isInterleavedBuffer===!0?_e.stride:_e.itemSize,ct=ie.offset;if(_e.isInstancedInterleavedBuffer||_e.isInstancedBufferAttribute){for(let De=0;De<Z.locationSize;De++)d(Z.location+De,_e.meshPerAttribute);B.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=_e.meshPerAttribute*_e.count)}else for(let De=0;De<Z.locationSize;De++)u(Z.location+De);t.bindBuffer(t.ARRAY_BUFFER,K);for(let De=0;De<Z.locationSize;De++)y(Z.location+De,Re/Z.locationSize,me,Te,Fe*Ee,(ct+Re/Z.locationSize*De)*Ee,Le)}else{if(ie.isInstancedBufferAttribute){for(let _e=0;_e<Z.locationSize;_e++)d(Z.location+_e,ie.meshPerAttribute);B.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=ie.meshPerAttribute*ie.count)}else for(let _e=0;_e<Z.locationSize;_e++)u(Z.location+_e);t.bindBuffer(t.ARRAY_BUFFER,K);for(let _e=0;_e<Z.locationSize;_e++)y(Z.location+_e,Re/Z.locationSize,me,Te,Re*Ee,Re/Z.locationSize*_e*Ee,Le)}}else if(V!==void 0){const Te=V[te];if(Te!==void 0)switch(Te.length){case 2:t.vertexAttrib2fv(Z.location,Te);break;case 3:t.vertexAttrib3fv(Z.location,Te);break;case 4:t.vertexAttrib4fv(Z.location,Te);break;default:t.vertexAttrib1fv(Z.location,Te)}}}}M()}function D(){X();for(const B in a){const Y=a[B];for(const w in Y){const z=Y[w];for(const ee in z){const j=z[ee];for(const V in j)O(j[V].object),delete j[V];delete z[ee]}}delete a[B]}}function g(B){if(a[B.id]===void 0)return;const Y=a[B.id];for(const w in Y){const z=Y[w];for(const ee in z){const j=z[ee];for(const V in j)O(j[V].object),delete j[V];delete z[ee]}}delete a[B.id]}function o(B){for(const Y in a){const w=a[Y];for(const z in w){const ee=w[z];if(ee[B.id]===void 0)continue;const j=ee[B.id];for(const V in j)O(j[V].object),delete j[V];delete ee[B.id]}}}function m(B){for(const Y in a){const w=a[Y],z=B.isInstancedMesh===!0?B.id:0,ee=w[z];if(ee!==void 0){for(const j in ee){const V=ee[j];for(const te in V)O(V[te].object),delete V[te];delete ee[j]}delete w[z],Object.keys(w).length===0&&delete a[Y]}}}function X(){R(),h=!0,c!==f&&(c=f,N(c.object))}function R(){f.geometry=null,f.program=null,f.wireframe=!1}return{setup:x,reset:X,resetDefaultState:R,dispose:D,releaseStatesOfGeometry:g,releaseStatesOfObject:m,releaseStatesOfProgram:o,initAttributes:H,enableAttribute:u,disableUnusedAttributes:M}}function Oa(t,i,n){let a;function f(b){a=b}function c(b,N){t.drawArrays(a,b,N),n.update(N,a,1)}function h(b,N,O){O!==0&&(t.drawArraysInstanced(a,b,N,O),n.update(N,a,O))}function x(b,N,O){if(O===0)return;i.get("WEBGL_multi_draw").multiDrawArraysWEBGL(a,b,0,N,0,O);let S=0;for(let T=0;T<O;T++)S+=N[T];n.update(S,a,1)}this.setMode=f,this.render=c,this.renderInstances=h,this.renderMultiDraw=x}function Ba(t,i,n,a){let f;function c(){if(f!==void 0)return f;if(i.has("EXT_texture_filter_anisotropic")===!0){const o=i.get("EXT_texture_filter_anisotropic");f=t.getParameter(o.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else f=0;return f}function h(o){return!(o!==e.RGBAFormat&&a.convert(o)!==t.getParameter(t.IMPLEMENTATION_COLOR_READ_FORMAT))}function x(o){const m=o===e.HalfFloatType&&(i.has("EXT_color_buffer_half_float")||i.has("EXT_color_buffer_float"));return!(o!==e.UnsignedByteType&&o!==e.FloatType&&!m&&a.convert(o)!==t.getParameter(t.IMPLEMENTATION_COLOR_READ_TYPE))}function b(o){if(o==="highp"){if(t.getShaderPrecisionFormat(t.VERTEX_SHADER,t.HIGH_FLOAT).precision>0&&t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.HIGH_FLOAT).precision>0)return"highp";o="mediump"}return o==="mediump"&&t.getShaderPrecisionFormat(t.VERTEX_SHADER,t.MEDIUM_FLOAT).precision>0&&t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let N=n.precision!==void 0?n.precision:"highp";const O=b(N);O!==N&&((0,e.warn)("WebGLRenderer:",N,"not supported, using",O,"instead."),N=O);const F=n.reversedDepthBuffer===!0&&i.has("EXT_clip_control"),S=n.logarithmicDepthBuffer===!0&&F===!1;n.reversedDepthBuffer===!0&&F===!1&&(0,e.warn)("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),n.logarithmicDepthBuffer===!0&&F===!0&&(0,e.warn)("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");const T=t.getParameter(t.MAX_TEXTURE_IMAGE_UNITS),A=t.getParameter(t.MAX_VERTEX_TEXTURE_IMAGE_UNITS),H=t.getParameter(t.MAX_TEXTURE_SIZE),u=t.getParameter(t.MAX_CUBE_MAP_TEXTURE_SIZE),d=t.getParameter(t.MAX_VERTEX_ATTRIBS),M=t.getParameter(t.MAX_VERTEX_UNIFORM_VECTORS),y=t.getParameter(t.MAX_VARYING_VECTORS),C=t.getParameter(t.MAX_FRAGMENT_UNIFORM_VECTORS),D=t.getParameter(t.MAX_SAMPLES),g=t.getParameter(t.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:c,getMaxPrecision:b,textureFormatReadable:h,textureTypeReadable:x,precision:N,logarithmicDepthBuffer:S,reversedDepthBuffer:F,maxTextures:T,maxVertexTextures:A,maxTextureSize:H,maxCubemapSize:u,maxAttributes:d,maxVertexUniforms:M,maxVaryings:y,maxFragmentUniforms:C,maxSamples:D,samples:g}}function Ga(t){const i=this;let n=null,a=0,f=!1,c=!1;const h=new e.Plane,x=new e.Matrix3,b={value:null,needsUpdate:!1};this.uniform=b,this.numPlanes=0,this.numIntersection=0,this.init=function(F,S){const T=F.length!==0||S||a!==0||f;return f=S,a=F.length,T},this.beginShadows=function(){c=!0,O(null)},this.endShadows=function(){c=!1},this.setGlobalState=function(F,S){n=O(F,S,0)},this.setState=function(F,S,T){const A=F.clippingPlanes,H=F.clipIntersection,u=F.clipShadows,d=t.get(F);if(!f||A===null||A.length===0||c&&!u)c?O(null):N();else{const M=c?0:a,y=M*4;let C=d.clippingState||null;b.value=C,C=O(A,S,y,T);for(let D=0;D!==y;++D)C[D]=n[D];d.clippingState=C,this.numIntersection=H?this.numPlanes:0,this.numPlanes+=M}};function N(){b.value!==n&&(b.value=n,b.needsUpdate=a>0),i.numPlanes=a,i.numIntersection=0}function O(F,S,T,A){const H=F!==null?F.length:0;let u=null;if(H!==0){if(u=b.value,A!==!0||u===null){const d=T+H*4,M=S.matrixWorldInverse;x.getNormalMatrix(M),(u===null||u.length<d)&&(u=new Float32Array(d));for(let y=0,C=T;y!==H;++y,C+=4)h.copy(F[y]).applyMatrix4(M,x),h.normal.toArray(u,C),u[C+3]=h.constant}b.value=u,b.needsUpdate=!0}return i.numPlanes=H,i.numIntersection=0,u}}const dn=256,Ha=3,Va=20,un=256,pn=16,Wa=3,ka=new e.Vector3,za=new e.Color;class Ct{constructor(i){this._renderer=i,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new on(i,"PMREM"),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(i,n=0,a=.1,f=100,c={}){const{size:h=256,position:x=ka}=c,b=this._renderer;this._setSize(h);const N=this._allocateTarget(),O=this._getSourceTarget(!0);n>0&&(O.texture.mipmapsAutoUpdate=!1);const F=b.autoClear,S=b.autoClearColor,T=b.autoClearDepth,A=b.autoClearStencil,H=i.background;b.autoClear=!0,b.autoClearColor=!0,b.autoClearDepth=!0,b.autoClearStencil=!0,H===null&&(i.background=b.getClearColor(za));const u=new e.CubeCamera(a,f,O);return u.position.copy(x),u.update(b,i),b.autoClear=F,b.autoClearColor=S,b.autoClearDepth=T,b.autoClearStencil=A,i.background=H,n>0&&(O.texture.mipmapsAutoUpdate=!0,this._blur(N,n)),this._applyPMREM(N),N}fromEquirectangular(i,n=null){return this._fromTexture(i,n)}fromCubemap(i,n=null){return this._fromTexture(i,n)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(i,n){return n>0?1-Math.sqrt(1-i/n):0}_setSize(i){this._cubeSize=Math.max(dn,(0,e.floorPowerOfTwo)(i))}_fromTexture(i,n){i.mapping===e.CubeReflectionMapping||i.mapping===e.CubeRefractionMapping?this._setSize(i.image.length===0?dn:i.image[0].width||i.image[0].image.width):this._setSize(i.image.width/4);const a=n||this._allocateTarget();return this._cubeMapGenerator.fromTexture(i,this._getSourceTarget()),this._applyPMREM(a),a}_allocateTarget(){const i=this._cubeSize,n=It(i,!1,!1),a=Math.log2(i)-Ha;for(let f=0;f<=a;f++)n.texture.mipmaps.push({width:i>>f,height:i>>f});return n.texture.name="PMREM",n.texture.isPMREMTexture=!0,n}_getSourceTarget(i=!1){const n=this._cubeSize,a=this._sourceTarget;return(a===null||a.width!==n||i&&a.depthBuffer===!1)&&(a!==null&&a.dispose(),this._sourceTarget=It(n,!0,i)),this._sourceTarget}_applyPMREM(i){this._ggxMaterial===null&&(this._ggxMaterial=Xa(),this._integrationMaterial=qa());const n=this._cubeSize,a=i.texture.mipmaps.length-1,f=this._ggxMaterial.uniforms;f.envMap.value=this._sourceTarget.texture;const c=this._integrationMaterial.uniforms;c.envMap.value=this._sourceTarget.texture,c.sourceLod.value=Math.log2(n/pn);for(let h=0;h<=a;h++){const x=Ct.lodToRoughness(h,a);if(h>a-Wa)c.roughness.value=x,this._cubeMapGenerator.render(i,h,this._integrationMaterial);else{const b=x>0?Math.log2(n)+.5*Math.log2(6/(un*Math.pow(x,4)))+.5:0;f.roughness.value=x,f.lodBias.value=b,this._cubeMapGenerator.render(i,h,this._ggxMaterial)}}}_blur(i,n){this._blurMaterial===null&&(this._blurMaterial=Ka());const a=this._blurMaterial,f=a.uniforms,c=this._sourceTarget;f.sigma.value=Math.min(n,Math.PI)/Math.SQRT2,f.envMap.value=c.texture,this._cubeMapGenerator.render(i,0,a),f.envMap.value=i.texture,this._cubeMapGenerator.render(c,0,a)}}function Xa(){return At("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${un}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function qa(){return At("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:pn}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Ka(){return At("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Va}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Ya(t){let i=new WeakMap,n=new WeakMap,a=null;function f(S,T=!1){return S==null?null:T?h(S):c(S)}function c(S){if(S&&S.isTexture){const T=S.mapping;if(T===e.EquirectangularReflectionMapping||T===e.EquirectangularRefractionMapping)if(i.has(S)){const A=i.get(S).texture;return x(A,S.mapping)}else{const A=S.image;if(A&&A.height>0){const H=new wt(A.height);return H.fromEquirectangularTexture(t,S),i.set(S,H),S.addEventListener("dispose",N),x(H.texture,S.mapping)}else return null}}return S}function h(S){if(S&&S.isTexture&&S.isPMREMTexture!==!0){const T=S.mapping,A=T===e.EquirectangularReflectionMapping||T===e.EquirectangularRefractionMapping,H=T===e.CubeReflectionMapping||T===e.CubeRefractionMapping;if(A||H){let u=n.get(S);const d=u!==void 0?u.texture.pmremVersion:0;if(S.isRenderTargetTexture&&S.pmremVersion!==d)return a===null&&(a=new Ct(t)),u=A?a.fromEquirectangular(S,u):a.fromCubemap(S,u),u.texture.pmremVersion=S.pmremVersion,n.set(S,u),u.texture;if(u!==void 0)return u.texture;{const M=S.image;return A&&M&&M.height>0||H&&M&&b(M)?(a===null&&(a=new Ct(t)),u=A?a.fromEquirectangular(S):a.fromCubemap(S),u.texture.pmremVersion=S.pmremVersion,n.set(S,u),S.addEventListener("dispose",O),u.texture):null}}}return S}function x(S,T){return T===e.EquirectangularReflectionMapping?S.mapping=e.CubeReflectionMapping:T===e.EquirectangularRefractionMapping&&(S.mapping=e.CubeRefractionMapping),S}function b(S){let T=0;const A=6;for(let H=0;H<A;H++)S[H]!==void 0&&T++;return T===A}function N(S){const T=S.target;T.removeEventListener("dispose",N);const A=i.get(T);A!==void 0&&(i.delete(T),A.dispose())}function O(S){const T=S.target;T.removeEventListener("dispose",O);const A=n.get(T);A!==void 0&&(n.delete(T),A.dispose())}function F(){i=new WeakMap,n=new WeakMap,a!==null&&(a.dispose(),a=null)}return{get:f,dispose:F}}function Za(t){const i={};function n(a){if(i[a]!==void 0)return i[a];const f=t.getExtension(a);return i[a]=f,f}return{has:function(a){return n(a)!==null},init:function(){n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance"),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture"),n("WEBGL_render_shared_exponent")},get:function(a){const f=n(a);return f===null&&(0,e.warnOnce)("WebGLRenderer: "+a+" extension not supported."),f}}}function $a(t,i,n,a){const f={},c=new WeakMap,h=new FinalizationRegistry(A=>delete f[A]);function x(A){b(A.target)}function b(A){A.index!==null&&i.remove(A.index);for(const u in A.attributes)i.remove(A.attributes[u]);A.removeEventListener("dispose",x),delete f[A.id],h.unregister(A);const H=c.get(A);H&&(i.remove(H),c.delete(A)),a.releaseStatesOfGeometry(A),A.isInstancedBufferGeometry===!0&&delete A._maxInstanceCount,n.memory.geometries--}function N(A,H){return f[H.id]!==void 0||(H.addEventListener("dispose",x),f[H.id]=new WeakRef(H),h.register(H,H.id,H),n.memory.geometries++),H}function O(A){const H=A.attributes;for(const u in H)i.update(H[u],t.ARRAY_BUFFER)}function F(A){const H=A.index,u=A.attributes.position;let d=0;if(u===void 0)return;const M=H!==null?H.count:u.count-1,y=u.count>=65535?e.Uint32BufferAttribute:e.Uint16BufferAttribute,C=new y(Math.ceil(M/3)*6,1),D=C.array;if(H!==null){const o=H.array;d=H.version;for(let m=0,X=0;m<M;m+=3){const R=o[m+0],B=o[m+1],Y=o[m+2];D[X++]=R,D[X++]=B,D[X++]=B,D[X++]=Y,D[X++]=Y,D[X++]=R}}else{d=u.version;for(let o=0,m=0;o<M;o+=3){const X=o+0,R=o+1,B=o+2;D[m++]=X,D[m++]=R,D[m++]=R,D[m++]=B,D[m++]=B,D[m++]=X}}C.version=d;const g=c.get(A);g&&i.remove(g),c.set(A,C)}function S(A){const H=c.get(A);if(H){const u=A.index;u!==null&&H.version<u.version&&F(A)}else F(A);return c.get(A)}function T(){for(const A in f){const H=f[A].deref();H!==void 0&&b(H)}}return{get:N,update:O,getWireframeAttribute:S,dispose:T}}function Qa(t,i,n){let a;function f(F){a=F}let c,h;function x(F){c=F.type,h=F.bytesPerElement}function b(F,S){t.drawElements(a,S,c,F*h),n.update(S,a,1)}function N(F,S,T){T!==0&&(t.drawElementsInstanced(a,S,c,F*h,T),n.update(S,a,T))}function O(F,S,T){if(T===0)return;i.get("WEBGL_multi_draw").multiDrawElementsWEBGL(a,S,0,c,F,0,T);let H=0;for(let u=0;u<T;u++)H+=S[u];n.update(H,a,1)}this.setMode=f,this.setIndex=x,this.render=b,this.renderInstances=N,this.renderMultiDraw=O}function Ja(t){const i={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function a(c,h,x){switch(n.calls++,h){case t.TRIANGLES:n.triangles+=x*(c/3);break;case t.LINES:n.lines+=x*(c/2);break;case t.LINE_STRIP:n.lines+=x*(c-1);break;case t.LINE_LOOP:n.lines+=x*c;break;case t.POINTS:n.points+=x*c;break;default:(0,e.error)("WebGLInfo: Unknown draw mode:",h);break}}function f(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:i,render:n,programs:null,autoReset:!0,reset:f,update:a}}function ja(t,i,n){const a=new WeakMap,f=new e.Vector4;function c(h,x,b){const N=h.morphTargetInfluences,O=x.morphAttributes.position||x.morphAttributes.normal||x.morphAttributes.color,F=O!==void 0?O.length:0;let S=a.get(x);if(S===void 0||S.count!==F){let X=function(){o.dispose(),a.delete(x),x.removeEventListener("dispose",X)};S!==void 0&&S.texture.dispose();const T=x.morphAttributes.position!==void 0,A=x.morphAttributes.normal!==void 0,H=x.morphAttributes.color!==void 0,u=x.morphAttributes.position||[],d=x.morphAttributes.normal||[],M=x.morphAttributes.color||[];let y=0;T===!0&&(y=1),A===!0&&(y=2),H===!0&&(y=3);let C=x.attributes.position.count*y,D=1;C>i.maxTextureSize&&(D=Math.ceil(C/i.maxTextureSize),C=i.maxTextureSize);const g=new Float32Array(C*D*4*F),o=new e.DataArrayTexture(g,C,D,F);o.type=e.FloatType,o.needsUpdate=!0;const m=y*4;for(let R=0;R<F;R++){const B=u[R],Y=d[R],w=M[R],z=C*D*4*R;for(let ee=0;ee<B.count;ee++){const j=ee*m;T===!0&&(f.fromBufferAttribute(B,ee),g[z+j+0]=f.x,g[z+j+1]=f.y,g[z+j+2]=f.z,g[z+j+3]=0),A===!0&&(f.fromBufferAttribute(Y,ee),g[z+j+4]=f.x,g[z+j+5]=f.y,g[z+j+6]=f.z,g[z+j+7]=0),H===!0&&(f.fromBufferAttribute(w,ee),g[z+j+8]=f.x,g[z+j+9]=f.y,g[z+j+10]=f.z,g[z+j+11]=w.itemSize===4?f.w:1)}}S={count:F,texture:o,size:new e.Vector2(C,D)},a.set(x,S),x.addEventListener("dispose",X)}if(h.isInstancedMesh===!0&&h.morphTexture!==null)b.getUniforms().setValue(t,"morphTexture",h.morphTexture,n);else{let T=0;for(let H=0;H<N.length;H++)T+=N[H];const A=x.morphTargetsRelative?1:1-T;b.getUniforms().setValue(t,"morphTargetBaseInfluence",A),b.getUniforms().setValue(t,"morphTargetInfluences",N)}b.getUniforms().setValue(t,"morphTargetsTexture",S.texture,n),b.getUniforms().setValue(t,"morphTargetsTextureSize",S.size)}return{update:c}}function eo(t,i,n,a,f){let c=new WeakMap;function h(N){const O=f.render.frame,F=N.geometry,S=i.get(N,F);if(c.get(S)!==O&&(i.update(S),c.set(S,O)),N.isInstancedMesh&&(N.hasEventListener("dispose",b)===!1&&N.addEventListener("dispose",b),c.get(N)!==O&&(n.update(N.instanceMatrix,t.ARRAY_BUFFER),N.instanceColor!==null&&n.update(N.instanceColor,t.ARRAY_BUFFER),c.set(N,O))),N.isSkinnedMesh){const T=N.skeleton;c.get(T)!==O&&(T.update(),c.set(T,O))}return S}function x(){c=new WeakMap}function b(N){const O=N.target;O.removeEventListener("dispose",b),a.releaseStatesOfObject(O),n.remove(O.instanceMatrix),O.instanceColor!==null&&n.remove(O.instanceColor)}return{update:h,dispose:x}}const to={[e.LinearToneMapping]:"LINEAR_TONE_MAPPING",[e.ReinhardToneMapping]:"REINHARD_TONE_MAPPING",[e.CineonToneMapping]:"CINEON_TONE_MAPPING",[e.ACESFilmicToneMapping]:"ACES_FILMIC_TONE_MAPPING",[e.AgXToneMapping]:"AGX_TONE_MAPPING",[e.NeutralToneMapping]:"NEUTRAL_TONE_MAPPING",[e.CustomToneMapping]:"CUSTOM_TONE_MAPPING"};function no(t,i,n,a,f,c){const h=new e.WebGLRenderTarget(i,n,{type:t,depthBuffer:f,stencilBuffer:c,samples:a?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1});let x=null,b=null,N=null;const O=new e.BufferGeometry;O.setAttribute("position",new e.Float32BufferAttribute([-1,3,0,-1,-1,0,3,-1,0],3)),O.setAttribute("uv",new e.Float32BufferAttribute([0,2,0,0,2,0],2));const F=new e.RawShaderMaterial({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),S=new e.Mesh(O,F),T=new e.OrthographicCamera(-1,1,1,-1,0,1);let A=null,H=null,u=!1,d,M=null,y=[],C=!1,D=performance.now();this.setSize=function(g,o){h.setSize(g,o),x!==null&&x.setSize(g,o),b!==null&&b.setSize(g,o);for(let m=0;m<y.length;m++){const X=y[m];X.setSize&&X.setSize(g,o)}},this.setEffects=function(g){y=g,C=y.length>0&&y[0].isRenderPass===!0;const o=h.width,m=h.height;y.length>0&&x===null&&(x=new e.WebGLRenderTarget(o,m,{type:e.HalfFloatType,depthBuffer:!1,stencilBuffer:!1}),b=new e.WebGLRenderTarget(o,m,{type:e.HalfFloatType,depthBuffer:!1,stencilBuffer:!1}));const X=f===!0&&y.some(R=>R.needsDepthTexture===!0);X!==(h.depthTexture!==null)&&(X===!0&&N===null&&(N=new e.DepthTexture(o,m),c===!0&&(N.format=e.DepthStencilFormat,N.type=e.UnsignedInt248Type)),h.dispose(),h.depthTexture=X?N:null,h.resolveDepthBuffer=X,h.storeMultisampledDepthBuffer=X);for(let R=0;R<y.length;R++){const B=y[R];B.setSize&&B.setSize(o,m),X&&B.needsDepthTexture===!0&&B.setDepthTexture&&B.setDepthTexture(N)}},this.begin=function(g,o){if(u||g.toneMapping===e.NoToneMapping&&y.length===0)return!1;if(M=o,o!==null){const m=o.width,X=o.height;(h.width!==m||h.height!==X)&&this.setSize(m,X)}return C===!1&&g.setRenderTarget(h),d=g.toneMapping,g.toneMapping=e.NoToneMapping,!0},this.hasRenderPass=function(){return C},this.end=function(g){g.toneMapping=d,u=!0;const o=performance.now(),m=(o-D)/1e3;D=o;let X=h,R=x;for(let B=0;B<y.length;B++){const Y=y[B];Y.enabled!==!1&&(Y.render(g,R,X,m),Y.needsSwap!==!1&&(X=R,R=R===x?b:x))}if(A!==g.outputColorSpace||H!==g.toneMapping){A=g.outputColorSpace,H=g.toneMapping,F.defines={},e.ColorManagement.getTransfer(A)===e.SRGBTransfer&&(F.defines.SRGB_TRANSFER="");const B=to[H];B&&(F.defines[B]=""),F.needsUpdate=!0}F.uniforms.tDiffuse.value=X.texture,g.setRenderTarget(M),g.render(S,T),M=null,u=!1},this.isCompositing=function(){return u},this.dispose=function(){h.dispose(),x!==null&&x.dispose(),b!==null&&b.dispose(),N!==null&&N.dispose(),O.dispose(),F.dispose()}}const hn=new e.Texture,mn=new e.DepthTexture(1,1),_n=new e.CubeDepthTexture(1),gn=new e.DataArrayTexture,vn=new e.Data3DTexture,Sn=new e.CubeTexture,En=[],Mn=[],xn=new Float32Array(16),Tn=new Float32Array(9),Rn=new Float32Array(4);function bt(t,i,n){const a=t[0];if(a<=0||a>0)return t;const f=i*n;let c=En[f];if(c===void 0&&(c=new Float32Array(f),En[f]=c),i!==0){a.toArray(c,0);for(let h=1,x=0;h!==i;++h)x+=n,t[h].toArray(c,x)}return c}function tt(t,i){if(t.length!==i.length)return!1;for(let n=0,a=t.length;n<a;n++)if(t[n]!==i[n])return!1;return!0}function nt(t,i){for(let n=0,a=i.length;n<a;n++)t[n]=i[n]}function Ft(t,i){let n=Mn[i];n===void 0&&(n=new Int32Array(i),Mn[i]=n);for(let a=0;a!==i;++a)n[a]=t.allocateTextureUnit();return n}function io(t,i){const n=this.cache;n[0]!==i&&(t.uniform1f(this.addr,i),n[0]=i)}function ro(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y)&&(t.uniform2f(this.addr,i.x,i.y),n[0]=i.x,n[1]=i.y);else{if(tt(n,i))return;t.uniform2fv(this.addr,i),nt(n,i)}}function ao(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y||n[2]!==i.z)&&(t.uniform3f(this.addr,i.x,i.y,i.z),n[0]=i.x,n[1]=i.y,n[2]=i.z);else if(i.r!==void 0)(n[0]!==i.r||n[1]!==i.g||n[2]!==i.b)&&(t.uniform3f(this.addr,i.r,i.g,i.b),n[0]=i.r,n[1]=i.g,n[2]=i.b);else{if(tt(n,i))return;t.uniform3fv(this.addr,i),nt(n,i)}}function oo(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y||n[2]!==i.z||n[3]!==i.w)&&(t.uniform4f(this.addr,i.x,i.y,i.z,i.w),n[0]=i.x,n[1]=i.y,n[2]=i.z,n[3]=i.w);else{if(tt(n,i))return;t.uniform4fv(this.addr,i),nt(n,i)}}function so(t,i){const n=this.cache,a=i.elements;if(a===void 0){if(tt(n,i))return;t.uniformMatrix2fv(this.addr,!1,i),nt(n,i)}else{if(tt(n,a))return;Rn.set(a),t.uniformMatrix2fv(this.addr,!1,Rn),nt(n,a)}}function lo(t,i){const n=this.cache,a=i.elements;if(a===void 0){if(tt(n,i))return;t.uniformMatrix3fv(this.addr,!1,i),nt(n,i)}else{if(tt(n,a))return;Tn.set(a),t.uniformMatrix3fv(this.addr,!1,Tn),nt(n,a)}}function co(t,i){const n=this.cache,a=i.elements;if(a===void 0){if(tt(n,i))return;t.uniformMatrix4fv(this.addr,!1,i),nt(n,i)}else{if(tt(n,a))return;xn.set(a),t.uniformMatrix4fv(this.addr,!1,xn),nt(n,a)}}function fo(t,i){const n=this.cache;i=Number(i),n[0]!==i&&(t.uniform1i(this.addr,i),n[0]=i)}function uo(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y)&&(t.uniform2i(this.addr,i.x,i.y),n[0]=i.x,n[1]=i.y);else{if(tt(n,i))return;t.uniform2iv(this.addr,i),nt(n,i)}}function po(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y||n[2]!==i.z)&&(t.uniform3i(this.addr,i.x,i.y,i.z),n[0]=i.x,n[1]=i.y,n[2]=i.z);else{if(tt(n,i))return;t.uniform3iv(this.addr,i),nt(n,i)}}function ho(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y||n[2]!==i.z||n[3]!==i.w)&&(t.uniform4i(this.addr,i.x,i.y,i.z,i.w),n[0]=i.x,n[1]=i.y,n[2]=i.z,n[3]=i.w);else{if(tt(n,i))return;t.uniform4iv(this.addr,i),nt(n,i)}}function mo(t,i){const n=this.cache;n[0]!==i&&(t.uniform1ui(this.addr,i),n[0]=i)}function _o(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y)&&(t.uniform2ui(this.addr,i.x,i.y),n[0]=i.x,n[1]=i.y);else{if(tt(n,i))return;t.uniform2uiv(this.addr,i),nt(n,i)}}function go(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y||n[2]!==i.z)&&(t.uniform3ui(this.addr,i.x,i.y,i.z),n[0]=i.x,n[1]=i.y,n[2]=i.z);else{if(tt(n,i))return;t.uniform3uiv(this.addr,i),nt(n,i)}}function vo(t,i){const n=this.cache;if(i.x!==void 0)(n[0]!==i.x||n[1]!==i.y||n[2]!==i.z||n[3]!==i.w)&&(t.uniform4ui(this.addr,i.x,i.y,i.z,i.w),n[0]=i.x,n[1]=i.y,n[2]=i.z,n[3]=i.w);else{if(tt(n,i))return;t.uniform4uiv(this.addr,i),nt(n,i)}}function Ot(t){return t.version===0&&(t.compareFunction=e.AlwaysCompare,t.needsUpdate=!0),t}function So(t,i,n){const a=this.cache,f=n.allocateTextureUnit();a[0]!==f&&(t.uniform1i(this.addr,f),a[0]=f);let c;this.type===t.SAMPLER_2D_SHADOW?c=Ot(mn):c=hn,n.setTexture2D(i||c,f)}function Eo(t,i,n){const a=this.cache,f=n.allocateTextureUnit();a[0]!==f&&(t.uniform1i(this.addr,f),a[0]=f),n.setTexture3D(i||vn,f)}function Mo(t,i,n){const a=this.cache,f=n.allocateTextureUnit();a[0]!==f&&(t.uniform1i(this.addr,f),a[0]=f);let c;this.type===t.SAMPLER_CUBE_SHADOW?c=Ot(_n):c=Sn,n.setTextureCube(i||c,f)}function xo(t,i,n){const a=this.cache,f=n.allocateTextureUnit();a[0]!==f&&(t.uniform1i(this.addr,f),a[0]=f),n.setTexture2DArray(i||gn,f)}function To(t){switch(t){case 5126:return io;case 35664:return ro;case 35665:return ao;case 35666:return oo;case 35674:return so;case 35675:return lo;case 35676:return co;case 5124:case 35670:return fo;case 35667:case 35671:return uo;case 35668:case 35672:return po;case 35669:case 35673:return ho;case 5125:return mo;case 36294:return _o;case 36295:return go;case 36296:return vo;case 35678:case 36198:case 36298:case 36306:case 35682:return So;case 35679:case 36299:case 36307:return Eo;case 35680:case 36300:case 36308:case 36293:return Mo;case 36289:case 36303:case 36311:case 36292:return xo}}function Ro(t,i){t.uniform1fv(this.addr,i)}function Ao(t,i){const n=bt(i,this.size,2);t.uniform2fv(this.addr,n)}function bo(t,i){const n=bt(i,this.size,3);t.uniform3fv(this.addr,n)}function Co(t,i){const n=bt(i,this.size,4);t.uniform4fv(this.addr,n)}function Lo(t,i){const n=bt(i,this.size,4);t.uniformMatrix2fv(this.addr,!1,n)}function Po(t,i){const n=bt(i,this.size,9);t.uniformMatrix3fv(this.addr,!1,n)}function Do(t,i){const n=bt(i,this.size,16);t.uniformMatrix4fv(this.addr,!1,n)}function wo(t,i){t.uniform1iv(this.addr,i)}function Uo(t,i){t.uniform2iv(this.addr,i)}function No(t,i){t.uniform3iv(this.addr,i)}function Io(t,i){t.uniform4iv(this.addr,i)}function yo(t,i){t.uniform1uiv(this.addr,i)}function Fo(t,i){t.uniform2uiv(this.addr,i)}function Oo(t,i){t.uniform3uiv(this.addr,i)}function Bo(t,i){t.uniform4uiv(this.addr,i)}function Go(t,i,n){const a=this.cache,f=i.length,c=Ft(n,f);tt(a,c)||(t.uniform1iv(this.addr,c),nt(a,c));let h;this.type===t.SAMPLER_2D_SHADOW?h=Ot(mn):h=hn;for(let x=0;x!==f;++x)n.setTexture2D(i[x]||h,c[x])}function Ho(t,i,n){const a=this.cache,f=i.length,c=Ft(n,f);tt(a,c)||(t.uniform1iv(this.addr,c),nt(a,c));for(let h=0;h!==f;++h)n.setTexture3D(i[h]||vn,c[h])}function Vo(t,i,n){const a=this.cache,f=i.length,c=Ft(n,f);tt(a,c)||(t.uniform1iv(this.addr,c),nt(a,c));let h;this.type===t.SAMPLER_CUBE_SHADOW?h=Ot(_n):h=Sn;for(let x=0;x!==f;++x)n.setTextureCube(i[x]||h,c[x])}function Wo(t,i,n){const a=this.cache,f=i.length,c=Ft(n,f);tt(a,c)||(t.uniform1iv(this.addr,c),nt(a,c));for(let h=0;h!==f;++h)n.setTexture2DArray(i[h]||gn,c[h])}function ko(t){switch(t){case 5126:return Ro;case 35664:return Ao;case 35665:return bo;case 35666:return Co;case 35674:return Lo;case 35675:return Po;case 35676:return Do;case 5124:case 35670:return wo;case 35667:case 35671:return Uo;case 35668:case 35672:return No;case 35669:case 35673:return Io;case 5125:return yo;case 36294:return Fo;case 36295:return Oo;case 36296:return Bo;case 35678:case 36198:case 36298:case 36306:case 35682:return Go;case 35679:case 36299:case 36307:return Ho;case 35680:case 36300:case 36308:case 36293:return Vo;case 36289:case 36303:case 36311:case 36292:return Wo}}class zo{constructor(i,n,a){this.id=i,this.addr=a,this.cache=[],this.type=n.type,this.setValue=To(n.type)}}class Xo{constructor(i,n,a){this.id=i,this.addr=a,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=ko(n.type)}}class qo{constructor(i){this.id=i,this.seq=[],this.map={}}setValue(i,n,a){const f=this.seq;for(let c=0,h=f.length;c!==h;++c){const x=f[c];x.setValue(i,n[x.id],a)}}}const kt=/(\w+)(\])?(\[|\.)?/g;function An(t,i){t.seq.push(i),t.map[i.id]=i}function Ko(t,i,n){const a=t.name,f=a.length;for(kt.lastIndex=0;;){const c=kt.exec(a),h=kt.lastIndex;let x=c[1];const b=c[2]==="]",N=c[3];if(b&&(x=x|0),N===void 0||N==="["&&h+2===f){An(n,N===void 0?new zo(x,t,i):new Xo(x,t,i));break}else{let F=n.map[x];F===void 0&&(F=new qo(x),An(n,F)),n=F}}}class Bt{constructor(i,n){this.seq=[],this.map={};const a=i.getProgramParameter(n,i.ACTIVE_UNIFORMS);for(let h=0;h<a;++h){const x=i.getActiveUniform(n,h),b=i.getUniformLocation(n,x.name);Ko(x,b,this)}const f=[],c=[];for(const h of this.seq)h.type===i.SAMPLER_2D_SHADOW||h.type===i.SAMPLER_CUBE_SHADOW||h.type===i.SAMPLER_2D_ARRAY_SHADOW?f.push(h):c.push(h);f.length>0&&(this.seq=f.concat(c))}setValue(i,n,a,f){const c=this.map[n];c!==void 0&&c.setValue(i,a,f)}setOptional(i,n,a){const f=n[a];f!==void 0&&this.setValue(i,a,f)}static upload(i,n,a,f){for(let c=0,h=n.length;c!==h;++c){const x=n[c],b=a[x.id];b.needsUpdate!==!1&&x.setValue(i,b.value,f)}}static seqWithValue(i,n){const a=[];for(let f=0,c=i.length;f!==c;++f){const h=i[f];h.id in n&&a.push(h)}return a}}function bn(t,i,n){const a=t.createShader(i);return t.shaderSource(a,n),t.compileShader(a),a}const Yo=37297;let Zo=0;function $o(t,i){const n=t.split(`
`),a=[],f=Math.max(i-6,0),c=Math.min(i+6,n.length);for(let h=f;h<c;h++){const x=h+1;a.push(`${x===i?">":" "} ${x}: ${n[h]}`)}return a.join(`
`)}const Cn=new e.Matrix3;function Qo(t){e.ColorManagement._getMatrix(Cn,e.ColorManagement.workingColorSpace,t);const i=`mat3( ${Cn.elements.map(n=>n.toFixed(4))} )`;switch(e.ColorManagement.getTransfer(t)){case e.LinearTransfer:return[i,"LinearTransferOETF"];case e.SRGBTransfer:return[i,"sRGBTransferOETF"];default:return(0,e.warn)("WebGLProgram: Unsupported color space: ",t),[i,"LinearTransferOETF"]}}function Ln(t,i,n){const a=t.getShaderParameter(i,t.COMPILE_STATUS),c=(t.getShaderInfoLog(i)||"").trim();if(a&&c==="")return"";const h=/ERROR: 0:(\d+)/.exec(c);if(h){const x=parseInt(h[1]);return n.toUpperCase()+`

`+c+`

`+$o(t.getShaderSource(i),x)}else return c}function Jo(t,i){const n=Qo(i);return[`vec4 ${t}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}const jo={[e.LinearToneMapping]:"Linear",[e.ReinhardToneMapping]:"Reinhard",[e.CineonToneMapping]:"Cineon",[e.ACESFilmicToneMapping]:"ACESFilmic",[e.AgXToneMapping]:"AgX",[e.NeutralToneMapping]:"Neutral",[e.CustomToneMapping]:"Custom"};function es(t,i){const n=jo[i];return n===void 0?((0,e.warn)("WebGLProgram: Unsupported toneMapping:",i),"vec3 "+t+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+t+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}const Gt=new e.Vector3;function ts(){e.ColorManagement.getLuminanceCoefficients(Gt);const t=Gt.x.toFixed(4),i=Gt.y.toFixed(4),n=Gt.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${t}, ${i}, ${n} );`,"	return dot( weights, rgb );","}"].join(`
`)}function ns(t){return[t.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",t.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Pt).join(`
`)}function is(t){const i=[];for(const n in t){const a=t[n];a!==!1&&i.push("#define "+n+" "+a)}return i.join(`
`)}function rs(t,i){const n={},a=t.getProgramParameter(i,t.ACTIVE_ATTRIBUTES);for(let f=0;f<a;f++){const c=t.getActiveAttrib(i,f),h=c.name;let x=1;c.type===t.FLOAT_MAT2&&(x=2),c.type===t.FLOAT_MAT3&&(x=3),c.type===t.FLOAT_MAT4&&(x=4),n[h]={type:c.type,location:t.getAttribLocation(i,h),locationSize:x}}return n}function Pt(t){return t!==""}function Pn(t,i){const n=i.numSpotLightShadows+i.numSpotLightMaps-i.numSpotLightShadowsWithMaps;return t.replace(/NUM_SUN_LIGHTS/g,i.numSunLights).replace(/NUM_DIR_LIGHTS/g,i.numDirLights).replace(/NUM_SPOT_LIGHTS/g,i.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,i.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,i.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,i.numPointLights).replace(/NUM_HEMI_LIGHTS/g,i.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,i.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,i.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,i.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,i.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,i.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,i.numLightProbeGrids)}function Dn(t,i){return t.replace(/NUM_CLIPPING_PLANES/g,i.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,i.numClippingPlanes-i.numClipIntersection)}const as=/^[ \t]*#include +<([\w\d./]+)>/gm;function zt(t){return t.replace(as,os)}function os(t,i){const n=Ue[i];if(n===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+i+">");return zt(n)}const ss=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function wn(t){return t.replace(ss,ls)}function ls(t,i,n,a){let f="";for(let c=parseInt(i);c<parseInt(n);c++)f+=a.replace(/\[\s*i\s*\]/g,"[ "+c+" ]").replace(/UNROLLED_LOOP_INDEX/g,c);return f}function Un(t){let i=`precision ${t.precision} float;
	precision ${t.precision} int;
	precision ${t.precision} sampler2D;
	precision ${t.precision} samplerCube;
	precision ${t.precision} sampler3D;
	precision ${t.precision} sampler2DArray;
	precision ${t.precision} sampler2DShadow;
	precision ${t.precision} samplerCubeShadow;
	precision ${t.precision} sampler2DArrayShadow;
	precision ${t.precision} isampler2D;
	precision ${t.precision} isampler3D;
	precision ${t.precision} isamplerCube;
	precision ${t.precision} isampler2DArray;
	precision ${t.precision} usampler2D;
	precision ${t.precision} usampler3D;
	precision ${t.precision} usamplerCube;
	precision ${t.precision} usampler2DArray;
	`;return t.precision==="highp"?i+=`
#define HIGH_PRECISION`:t.precision==="mediump"?i+=`
#define MEDIUM_PRECISION`:t.precision==="lowp"&&(i+=`
#define LOW_PRECISION`),i}const cs={[e.PCFShadowMap]:"SHADOWMAP_TYPE_PCF",[e.VSMShadowMap]:"SHADOWMAP_TYPE_VSM"};function fs(t){return cs[t.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const ds={[e.CubeRefractionMapping]:"ENVMAP_MODE_REFRACTION"};function us(t){return t.envMap===!1?"ENVMAP_MODE_REFLECTION":ds[t.envMapMode]||"ENVMAP_MODE_REFLECTION"}const ps={[e.MultiplyOperation]:"ENVMAP_BLENDING_MULTIPLY",[e.MixOperation]:"ENVMAP_BLENDING_MIX",[e.AddOperation]:"ENVMAP_BLENDING_ADD"};function hs(t){return t.envMap===!1?"ENVMAP_BLENDING_NONE":ps[t.combine]||"ENVMAP_BLENDING_NONE"}function ms(t,i,n,a){const f=t.getContext(),c=n.defines;let h=n.vertexShader,x=n.fragmentShader;const b=fs(n),N=n.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",O=us(n),F=hs(n),S=ns(n),T=is(c),A=f.createProgram();let H,u,d=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(H=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T].filter(Pt).join(`
`),H.length>0&&(H+=`
`),u=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T].filter(Pt).join(`
`),u.length>0&&(u+=`
`)):(H=[Un(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.batchingColor?"#define USE_BATCHING_COLOR":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.instancingMorph?"#define USE_INSTANCING_MORPH":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+O:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+n.diffuseRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexNormals?"#define HAS_NORMAL":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+b:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",n.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Pt).join(`
`),u=[Un(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,T,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+N:"",n.envMap?"#define "+O:"",n.envMap?"#define "+F:"",n.envMapPMREM?"#define ENVMAP_MAX_LOD "+n.envMapMaxLod+".0":"",n.envMapPMREM?"#define ENVMAP_SIZE "+n.envMapSize+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",n.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",n.dispersion?"#define USE_DISPERSION":"",n.retroreflection?"#define USE_RETROREFLECTION":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor?"#define USE_COLOR":"",n.vertexAlphas||n.batchingColor?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+b:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",n.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",n.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==e.NoToneMapping?"#define TONE_MAPPING":"",n.toneMapping!==e.NoToneMapping?Ue.tonemapping_pars_fragment:"",n.toneMapping!==e.NoToneMapping?es("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",Ue.colorspace_pars_fragment,Jo("linearToOutputTexel",n.outputColorSpace),ts(),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(Pt).join(`
`)),h=zt(h),h=Pn(h,n),h=Dn(h,n),x=zt(x),x=Pn(x,n),x=Dn(x,n),h=wn(h),x=wn(x),n.isRawShaderMaterial!==!0&&(d=`#version 300 es
`,H=[S,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+H,u=["#define varying in",n.glslVersion===e.GLSL3?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===e.GLSL3?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+u);const M=d+H+h,y=d+u+x,C=bn(f,f.VERTEX_SHADER,M),D=bn(f,f.FRAGMENT_SHADER,y);f.attachShader(A,C),f.attachShader(A,D),n.index0AttributeName!==void 0?f.bindAttribLocation(A,0,n.index0AttributeName):n.hasPositionAttribute===!0&&f.bindAttribLocation(A,0,"position"),f.linkProgram(A);function g(R){if(t.debug.checkShaderErrors){const B=f.getProgramInfoLog(A)||"",Y=f.getShaderInfoLog(C)||"",w=f.getShaderInfoLog(D)||"",z=B.trim(),ee=Y.trim(),j=w.trim();let V=!0,te=!0;if(f.getProgramParameter(A,f.LINK_STATUS)===!1)if(V=!1,typeof t.debug.onShaderError=="function")t.debug.onShaderError(f,A,C,D);else{const Z=Ln(f,C,"vertex"),ie=Ln(f,D,"fragment");(0,e.error)("WebGLProgram: Shader Error "+f.getError()+" - VALIDATE_STATUS "+f.getProgramParameter(A,f.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+z+`
`+Z+`
`+ie)}else z!==""?(0,e.warn)("WebGLProgram: Program Info Log:",z):(ee===""||j==="")&&(te=!1);te&&(R.diagnostics={runnable:V,programLog:z,vertexShader:{log:ee,prefix:H},fragmentShader:{log:j,prefix:u}})}f.deleteShader(C),f.deleteShader(D),o=new Bt(f,A),m=rs(f,A)}let o;this.getUniforms=function(){return o===void 0&&g(this),o};let m;this.getAttributes=function(){return m===void 0&&g(this),m};let X=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return X===!1&&(X=f.getProgramParameter(A,Yo)),X},this.destroy=function(){a.releaseStatesOfProgram(this),f.deleteProgram(A),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Zo++,this.cacheKey=i,this.usedTimes=1,this.program=A,this.vertexShader=C,this.fragmentShader=D,this}let _s=0;class gs{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(i,n,a){const f=this._getShaderCacheForMaterial(i);return f.has(n)===!1&&(f.add(n),n.usedTimes++),f.has(a)===!1&&(f.add(a),a.usedTimes++),this}remove(i){const n=this.materialCache.get(i);for(const a of n)a.usedTimes--,a.usedTimes===0&&this.shaderCache.delete(a.code);return this.materialCache.delete(i),this}getVertexShaderStage(i){return this._getShaderStage(i.vertexShader)}getFragmentShaderStage(i){return this._getShaderStage(i.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(i){const n=this.materialCache;let a=n.get(i);return a===void 0&&(a=new Set,n.set(i,a)),a}_getShaderStage(i){const n=this.shaderCache;let a=n.get(i);return a===void 0&&(a=new vs(i),n.set(i,a)),a}}class vs{constructor(i){this.id=_s++,this.code=i,this.usedTimes=0}}function Ss(t){return t===e.RGFormat||t===e.RG11_EAC_Format||t===e.RED_GREEN_RGTC2_Format}function Es(t,i,n,a,f,c){const h=new e.Layers,x=new gs,b=new Set,N=[],O=new Map,F=a.logarithmicDepthBuffer,S={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function T(o){return b.add(o),o===0?"uv":`uv${o}`}function A(o,m,X,R,B,Y){const w=R.fog,z=B.geometry,ee=o.isMeshStandardMaterial||o.isMeshLambertMaterial||o.isMeshPhongMaterial?R.environment:null,j=o.isMeshStandardMaterial||o.isMeshLambertMaterial&&!o.envMap||o.isMeshPhongMaterial&&!o.envMap,V=i.get(o.envMap||ee,j),te=S[o.type];let Z=a.precision;o.precision!==null&&(Z=a.getMaxPrecision(o.precision),Z!==o.precision&&(0,e.warn)("WebGLProgram.getParameters:",o.precision,"not supported, using",Z,"instead."));const ie=z.morphAttributes.position||z.morphAttributes.normal||z.morphAttributes.color,Te=ie!==void 0?ie.length:0;let Re=0;z.morphAttributes.position!==void 0&&(Re=1),z.morphAttributes.normal!==void 0&&(Re=2),z.morphAttributes.color!==void 0&&(Re=3);let Ve,K,me,Ee;if(te){const pe=mt[te];Ve=pe.vertexShader,K=pe.fragmentShader}else{Ve=o.vertexShader,K=o.fragmentShader;const pe=x.getVertexShaderStage(o),Ie=x.getFragmentShaderStage(o);x.update(o,pe,Ie),me=pe.id,Ee=Ie.id}const Le=t.getRenderTarget(),_e=t.state.buffers.depth.getReversed(),Fe=B.isInstancedMesh===!0,ct=B.isBatchedMesh===!0,De=!!o.map,ze=!!o.matcap,qe=!!V,Oe=qe&&V.isPMREMTexture===!0,rt=!!o.aoMap,$e=!!o.lightMap,dt=!!o.bumpMap&&o.wireframe===!1,Ke=!!o.normalMap,_t=!!o.displacementMap,at=!!o.emissiveMap,ft=!!o.metalnessMap,ut=!!o.roughnessMap,pt=o.anisotropy>0,E=o.clearcoat>0,ht=o.diffuseRoughness>0,Ye=o.dispersion>0,Ze=o.retroreflectivity>0,oe=o.iridescence>0,je=o.sheen>0,be=o.transmission>0,we=pt&&!!o.anisotropyMap,p=E&&!!o.clearcoatMap,s=E&&!!o.clearcoatNormalMap,L=E&&!!o.clearcoatRoughnessMap,$=ht&&!!o.diffuseRoughnessMap,q=oe&&!!o.iridescenceMap,re=oe&&!!o.iridescenceThicknessMap,se=je&&!!o.sheenColorMap,W=je&&!!o.sheenRoughnessMap,k=!!o.specularMap,ae=!!o.specularColorMap,ge=!!o.specularIntensityMap,_=be&&!!o.transmissionMap,G=be&&!!o.thicknessMap,Q=!!o.gradientMap,ne=!!o.alphaMap,fe=o.alphaTest>0,ue=!!o.alphaHash,Ce=!!o.extensions;let J=e.NoToneMapping;o.toneMapped&&(Le===null||Le.isXRRenderTarget===!0)&&(J=t.toneMapping);const Ne=Oe?V.isCompressedCubeTexture?V.image[0].mipmaps:V.mipmaps:null,xe={shaderID:te,shaderType:o.type,shaderName:o.name,vertexShader:Ve,fragmentShader:K,defines:o.defines,customVertexShaderID:me,customFragmentShaderID:Ee,isRawShaderMaterial:o.isRawShaderMaterial===!0,glslVersion:o.glslVersion,precision:Z,batching:ct,batchingColor:ct&&B._colorsTexture!==null,instancing:Fe,instancingColor:Fe&&B.instanceColor!==null,instancingMorph:Fe&&B.morphTexture!==null,outputColorSpace:Le===null?t.outputColorSpace:Le.isXRRenderTarget===!0?Le.texture.colorSpace:e.ColorManagement.workingColorSpace,alphaToCoverage:!!o.alphaToCoverage,map:De,matcap:ze,envMap:qe,envMapMode:qe&&V.mapping,envMapPMREM:Oe,envMapMaxLod:Oe?Ne.length-1:null,envMapSize:Oe?Ne[0].width:null,aoMap:rt,lightMap:$e,bumpMap:dt,normalMap:Ke,displacementMap:_t,emissiveMap:at,normalMapObjectSpace:Ke&&o.normalMapType===e.ObjectSpaceNormalMap,normalMapTangentSpace:Ke&&o.normalMapType===e.TangentSpaceNormalMap,packedNormalMap:Ke&&o.normalMapType===e.TangentSpaceNormalMap&&Ss(o.normalMap.format),metalnessMap:ft,roughnessMap:ut,anisotropy:pt,anisotropyMap:we,clearcoat:E,clearcoatMap:p,clearcoatNormalMap:s,clearcoatRoughnessMap:L,diffuseRoughness:ht,diffuseRoughnessMap:$,dispersion:Ye,retroreflection:Ze,iridescence:oe,iridescenceMap:q,iridescenceThicknessMap:re,sheen:je,sheenColorMap:se,sheenRoughnessMap:W,specularMap:k,specularColorMap:ae,specularIntensityMap:ge,transmission:be,transmissionMap:_,thicknessMap:G,gradientMap:Q,opaque:o.transparent===!1&&o.blending===e.NormalBlending&&o.alphaToCoverage===!1,alphaMap:ne,alphaTest:fe,alphaHash:ue,combine:o.combine,mapUv:De&&T(o.map.channel),aoMapUv:rt&&T(o.aoMap.channel),lightMapUv:$e&&T(o.lightMap.channel),bumpMapUv:dt&&T(o.bumpMap.channel),normalMapUv:Ke&&T(o.normalMap.channel),displacementMapUv:_t&&T(o.displacementMap.channel),emissiveMapUv:at&&T(o.emissiveMap.channel),metalnessMapUv:ft&&T(o.metalnessMap.channel),roughnessMapUv:ut&&T(o.roughnessMap.channel),anisotropyMapUv:we&&T(o.anisotropyMap.channel),clearcoatMapUv:p&&T(o.clearcoatMap.channel),clearcoatNormalMapUv:s&&T(o.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:L&&T(o.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:$&&T(o.diffuseRoughnessMap.channel),iridescenceMapUv:q&&T(o.iridescenceMap.channel),iridescenceThicknessMapUv:re&&T(o.iridescenceThicknessMap.channel),sheenColorMapUv:se&&T(o.sheenColorMap.channel),sheenRoughnessMapUv:W&&T(o.sheenRoughnessMap.channel),specularMapUv:k&&T(o.specularMap.channel),specularColorMapUv:ae&&T(o.specularColorMap.channel),specularIntensityMapUv:ge&&T(o.specularIntensityMap.channel),transmissionMapUv:_&&T(o.transmissionMap.channel),thicknessMapUv:G&&T(o.thicknessMap.channel),alphaMapUv:ne&&T(o.alphaMap.channel),vertexTangents:!!z.attributes.tangent&&(Ke||pt),vertexNormals:!!z.attributes.normal,vertexColors:o.vertexColors,vertexAlphas:o.vertexColors===!0&&!!z.attributes.color&&z.attributes.color.itemSize===4,pointsUvs:B.isPoints===!0&&!!z.attributes.uv&&(De||ne),fog:!!w,useFog:o.fog===!0,fogExp2:!!w&&w.isFogExp2,flatShading:o.wireframe===!1&&(o.flatShading===!0||z.attributes.normal===void 0&&Ke===!1&&(o.isMeshLambertMaterial||o.isMeshPhongMaterial||o.isMeshStandardMaterial||o.isMeshPhysicalMaterial)),sizeAttenuation:o.sizeAttenuation===!0,logarithmicDepthBuffer:F,reversedDepthBuffer:_e,skinning:B.isSkinnedMesh===!0,hasPositionAttribute:z.attributes.position!==void 0,morphTargets:z.morphAttributes.position!==void 0,morphNormals:z.morphAttributes.normal!==void 0,morphColors:z.morphAttributes.color!==void 0,morphTargetsCount:Te,morphTextureStride:Re,numSunLights:m.sun.length,numDirLights:m.directional.length,numPointLights:m.point.length,numSpotLights:m.spot.length,numSpotLightMaps:m.spotLightMap.length,numRectAreaLights:m.rectArea.length,numHemiLights:m.hemi.length,numSunLightShadows:m.sunShadowMap.length,numDirLightShadows:m.directionalShadowMap.length,numPointLightShadows:m.pointShadowMap.length,numSpotLightShadows:m.spotShadowMap.length,numSpotLightShadowsWithMaps:m.numSpotLightShadowsWithMaps,numLightProbeGrids:Y.filter(pe=>pe.texture!==null).length,numClippingPlanes:c.numPlanes,numClipIntersection:c.numIntersection,dithering:o.dithering,shadowMapEnabled:t.shadowMap.enabled&&X.length>0,shadowMapType:t.shadowMap.type,toneMapping:J,decodeVideoTexture:De&&o.map.isVideoTexture===!0&&e.ColorManagement.getTransfer(o.map.colorSpace)===e.SRGBTransfer,decodeVideoTextureEmissive:at&&o.emissiveMap.isVideoTexture===!0&&e.ColorManagement.getTransfer(o.emissiveMap.colorSpace)===e.SRGBTransfer,premultipliedAlpha:o.premultipliedAlpha,doubleSided:o.side===e.DoubleSide,flipSided:o.side===e.BackSide,useDepthPacking:o.depthPacking>=0,depthPacking:o.depthPacking||0,index0AttributeName:o.index0AttributeName,extensionClipCullDistance:Ce&&o.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ce&&o.extensions.multiDraw===!0||ct)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:o.customProgramCacheKey()};return xe.vertexUv1s=b.has(1),xe.vertexUv2s=b.has(2),xe.vertexUv3s=b.has(3),b.clear(),xe}function H(o){const m=[];if(o.shaderID?m.push(o.shaderID):(m.push(o.customVertexShaderID),m.push(o.customFragmentShaderID)),o.defines!==void 0)for(const X in o.defines)m.push(X),m.push(o.defines[X]);return o.isRawShaderMaterial===!1&&(u(m,o),d(m,o)),m.push(o.customProgramCacheKey),m.join()}function u(o,m){o.push(m.precision),o.push(m.outputColorSpace),o.push(m.envMapMode),o.push(m.envMapPMREM),o.push(m.envMapMaxLod),o.push(m.envMapSize),o.push(m.mapUv),o.push(m.alphaMapUv),o.push(m.lightMapUv),o.push(m.aoMapUv),o.push(m.bumpMapUv),o.push(m.normalMapUv),o.push(m.displacementMapUv),o.push(m.emissiveMapUv),o.push(m.metalnessMapUv),o.push(m.roughnessMapUv),o.push(m.anisotropyMapUv),o.push(m.clearcoatMapUv),o.push(m.clearcoatNormalMapUv),o.push(m.clearcoatRoughnessMapUv),o.push(m.diffuseRoughnessMapUv),o.push(m.iridescenceMapUv),o.push(m.iridescenceThicknessMapUv),o.push(m.sheenColorMapUv),o.push(m.sheenRoughnessMapUv),o.push(m.specularMapUv),o.push(m.specularColorMapUv),o.push(m.specularIntensityMapUv),o.push(m.transmissionMapUv),o.push(m.thicknessMapUv),o.push(m.combine),o.push(m.fogExp2),o.push(m.sizeAttenuation),o.push(m.morphTargetsCount),o.push(m.numSunLights),o.push(m.numDirLights),o.push(m.numPointLights),o.push(m.numSpotLights),o.push(m.numSpotLightMaps),o.push(m.numHemiLights),o.push(m.numRectAreaLights),o.push(m.numSunLightShadows),o.push(m.numDirLightShadows),o.push(m.numPointLightShadows),o.push(m.numSpotLightShadows),o.push(m.numSpotLightShadowsWithMaps),o.push(m.numLightProbeGrids),o.push(m.shadowMapType),o.push(m.toneMapping),o.push(m.numClippingPlanes),o.push(m.numClipIntersection),o.push(m.depthPacking)}function d(o,m){h.disableAll(),m.instancing&&h.enable(0),m.instancingColor&&h.enable(1),m.instancingMorph&&h.enable(2),m.matcap&&h.enable(3),m.envMap&&h.enable(4),m.normalMapObjectSpace&&h.enable(5),m.normalMapTangentSpace&&h.enable(6),m.clearcoat&&h.enable(7),m.iridescence&&h.enable(8),m.alphaTest&&h.enable(9),m.vertexColors&&h.enable(10),m.vertexAlphas&&h.enable(11),m.vertexUv1s&&h.enable(12),m.vertexUv2s&&h.enable(13),m.vertexUv3s&&h.enable(14),m.vertexTangents&&h.enable(15),m.anisotropy&&h.enable(16),m.alphaHash&&h.enable(17),m.batching&&h.enable(18),m.dispersion&&h.enable(19),m.retroreflection&&h.enable(24),m.diffuseRoughness&&h.enable(25),m.batchingColor&&h.enable(20),m.gradientMap&&h.enable(21),m.packedNormalMap&&h.enable(22),m.vertexNormals&&h.enable(23),o.push(h.mask),h.disableAll(),m.fog&&h.enable(0),m.useFog&&h.enable(1),m.flatShading&&h.enable(2),m.logarithmicDepthBuffer&&h.enable(3),m.reversedDepthBuffer&&h.enable(4),m.skinning&&h.enable(5),m.morphTargets&&h.enable(6),m.morphNormals&&h.enable(7),m.morphColors&&h.enable(8),m.premultipliedAlpha&&h.enable(9),m.shadowMapEnabled&&h.enable(10),m.doubleSided&&h.enable(11),m.flipSided&&h.enable(12),m.useDepthPacking&&h.enable(13),m.dithering&&h.enable(14),m.transmission&&h.enable(15),m.sheen&&h.enable(16),m.opaque&&h.enable(17),m.pointsUvs&&h.enable(18),m.decodeVideoTexture&&h.enable(19),m.decodeVideoTextureEmissive&&h.enable(20),m.alphaToCoverage&&h.enable(21),m.numLightProbeGrids>0&&h.enable(22),m.hasPositionAttribute&&h.enable(23),o.push(h.mask)}function M(o){const m=S[o.type];let X;if(m){const R=mt[m];X=e.UniformsUtils.clone(R.uniforms)}else X=o.uniforms;return X}function y(o,m){let X=O.get(m);return X!==void 0?++X.usedTimes:(X=new ms(t,m,o,f),N.push(X),O.set(m,X)),X}function C(o){if(--o.usedTimes===0){const m=N.indexOf(o);N[m]=N[N.length-1],N.pop(),O.delete(o.cacheKey),o.destroy()}}function D(o){x.remove(o)}function g(){x.dispose()}return{getParameters:A,getProgramCacheKey:H,getUniforms:M,acquireProgram:y,releaseProgram:C,releaseShaderCache:D,programs:N,dispose:g}}function Ms(){let t=new WeakMap;function i(h){return t.has(h)}function n(h){let x=t.get(h);return x===void 0&&(x={},t.set(h,x)),x}function a(h){t.delete(h)}function f(h,x,b){t.get(h)[x]=b}function c(){t=new WeakMap}return{has:i,get:n,remove:a,update:f,dispose:c}}function xs(t,i){return t.groupOrder!==i.groupOrder?t.groupOrder-i.groupOrder:t.renderOrder!==i.renderOrder?t.renderOrder-i.renderOrder:t.material.id!==i.material.id?t.material.id-i.material.id:t.materialVariant!==i.materialVariant?t.materialVariant-i.materialVariant:t.z!==i.z?t.z-i.z:t.id-i.id}function Nn(t,i){return t.groupOrder!==i.groupOrder?t.groupOrder-i.groupOrder:t.renderOrder!==i.renderOrder?t.renderOrder-i.renderOrder:t.z!==i.z?i.z-t.z:t.id-i.id}function In(){const t=[];let i=0;const n=[],a=[],f=[];function c(){i=0,n.length=0,a.length=0,f.length=0}function h(S){let T=0;return S.isInstancedMesh&&(T+=2),S.isSkinnedMesh&&(T+=1),T}function x(S,T,A,H,u,d){let M=t[i];return M===void 0?(M={id:S.id,object:S,geometry:T,material:A,materialVariant:h(S),groupOrder:H,renderOrder:S.renderOrder,z:u,group:d},t[i]=M):(M.id=S.id,M.object=S,M.geometry=T,M.material=A,M.materialVariant=h(S),M.groupOrder=H,M.renderOrder=S.renderOrder,M.z=u,M.group=d),i++,M}function b(S,T,A,H,u,d,M){M.reversedDepth===!0&&(u=-u);const y=x(S,T,A,H,u,d);A.transmission>0?a.push(y):A.transparent===!0?f.push(y):n.push(y)}function N(S,T,A,H,u,d){const M=x(S,T,A,H,u,d);A.transmission>0?a.unshift(M):A.transparent===!0?f.unshift(M):n.unshift(M)}function O(S,T){n.length>1&&n.sort(S||xs),a.length>1&&a.sort(T||Nn),f.length>1&&f.sort(T||Nn)}function F(){for(let S=i,T=t.length;S<T;S++){const A=t[S];if(A.id===null)break;A.id=null,A.object=null,A.geometry=null,A.material=null,A.group=null}}return{opaque:n,transmissive:a,transparent:f,init:c,push:b,unshift:N,finish:F,sort:O}}function Ts(){let t=new WeakMap;function i(a,f){const c=t.get(a);let h;return c===void 0?(h=new In,t.set(a,[h])):f>=c.length?(h=new In,c.push(h)):h=c[f],h}function n(){t=new WeakMap}return{get:i,dispose:n}}function Rs(){const t={};return{get:function(i){if(t[i.id]!==void 0)return t[i.id];let n;switch(i.type){case"SunLight":case"DirectionalLight":n={direction:new e.Vector3,color:new e.Color};break;case"SpotLight":n={position:new e.Vector3,direction:new e.Vector3,color:new e.Color,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new e.Vector3,color:new e.Color,distance:0,decay:0};break;case"HemisphereLight":n={direction:new e.Vector3,skyColor:new e.Color,groundColor:new e.Color};break;case"RectAreaLight":n={color:new e.Color,position:new e.Vector3,halfWidth:new e.Vector3,halfHeight:new e.Vector3};break}return t[i.id]=n,n}}}function As(){const t={};return{get:function(i){if(t[i.id]!==void 0)return t[i.id];let n;switch(i.type){case"SunLight":case"DirectionalLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new e.Vector2};break;case"SpotLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new e.Vector2};break;case"PointLight":n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new e.Vector2,shadowCameraNear:1,shadowCameraFar:1e3};break}return t[i.id]=n,n}}}let bs=0;function Cs(t,i){return(i.castShadow?2:0)-(t.castShadow?2:0)+(i.map?1:0)-(t.map?1:0)}function Ls(t){const i=new Rs,n=As(),a={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},f=new e.Vector3,c=new e.Matrix4,h=new e.Matrix4;function x(N){let O=0,F=0,S=0,T=0,A=0,H=0,u=0,d=0,M=0,y=0,C=0,D=0,g=0,o=0,m=0,X=0;N.sort(Cs);for(let B=0,Y=N.length;B<Y;B++){const w=N[B],z=w.color,ee=w.intensity,j=w.distance;let V=null;if(w.shadow&&w.shadow.map&&(w.shadow.map.texture.format===e.RGFormat?V=w.shadow.map.texture:V=w.shadow.map.depthTexture||w.shadow.map.texture),w.isAmbientLight)O+=z.r*ee,F+=z.g*ee,S+=z.b*ee;else if(w.isSunLight){const te=i.get(w);if(te.color.copy(w.color).multiplyScalar(w.intensity),w.castShadow){const Z=w.shadow,ie=n.get(w);ie.shadowIntensity=Z.intensity,ie.shadowBias=Z.bias,ie.shadowNormalBias=Z.normalBias,ie.shadowRadius=Z.radius,ie.shadowMapSize.copy(Z.mapSize).multiply(Z.getFrameExtents()),a.sunShadow[A]=ie,a.sunShadowMap[A]=V;const Te=Z.getViewportCount();for(let Re=0;Re<Te;Re++)a.sunShadowMatrix[H+Re]=Z.getMatrix(Re),a.sunShadowCascade[H+Re]=Z._cascadeData[Re];H+=Te,A++}a.sun[T]=te,T++}else if(w.isDirectionalLight){const te=i.get(w);if(te.color.copy(w.color).multiplyScalar(w.intensity),w.castShadow){const Z=w.shadow,ie=n.get(w);ie.shadowIntensity=Z.intensity,ie.shadowBias=Z.bias,ie.shadowNormalBias=Z.normalBias,ie.shadowRadius=Z.radius,ie.shadowMapSize=Z.mapSize,a.directionalShadow[u]=ie,a.directionalShadowMap[u]=V,a.directionalShadowMatrix[u]=w.shadow.matrix,D++}a.directional[u]=te,u++}else if(w.isSpotLight){const te=i.get(w);te.position.setFromMatrixPosition(w.matrixWorld),te.color.copy(z).multiplyScalar(ee),te.distance=j,te.coneCos=Math.cos(w.angle),te.penumbraCos=Math.cos(w.angle*(1-w.penumbra)),te.decay=w.decay,a.spot[M]=te;const Z=w.shadow;if(w.map&&(a.spotLightMap[m]=w.map,m++,Z.updateMatrices(w),w.castShadow&&X++),a.spotLightMatrix[M]=Z.matrix,w.castShadow){const ie=n.get(w);ie.shadowIntensity=Z.intensity,ie.shadowBias=Z.bias,ie.shadowNormalBias=Z.normalBias,ie.shadowRadius=Z.radius,ie.shadowMapSize=Z.mapSize,a.spotShadow[M]=ie,a.spotShadowMap[M]=V,o++}M++}else if(w.isRectAreaLight){const te=i.get(w);te.color.copy(z).multiplyScalar(ee),te.halfWidth.set(w.width*.5,0,0),te.halfHeight.set(0,w.height*.5,0),a.rectArea[y]=te,y++}else if(w.isPointLight){const te=i.get(w);if(te.color.copy(w.color).multiplyScalar(w.intensity),te.distance=w.distance,te.decay=w.decay,w.castShadow){const Z=w.shadow,ie=n.get(w);ie.shadowIntensity=Z.intensity,ie.shadowBias=Z.bias,ie.shadowNormalBias=Z.normalBias,ie.shadowRadius=Z.radius,ie.shadowMapSize=Z.mapSize,ie.shadowCameraNear=Z.camera.near,ie.shadowCameraFar=Z.camera.far,a.pointShadow[d]=ie,a.pointShadowMap[d]=V,a.pointShadowMatrix[d]=w.shadow.matrix,g++}a.point[d]=te,d++}else if(w.isHemisphereLight){const te=i.get(w);te.skyColor.copy(w.color).multiplyScalar(ee),te.groundColor.copy(w.groundColor).multiplyScalar(ee),a.hemi[C]=te,C++}}y>0&&(t.has("OES_texture_float_linear")===!0?(a.rectAreaLTC1=de.LTC_FLOAT_1,a.rectAreaLTC2=de.LTC_FLOAT_2):(a.rectAreaLTC1=de.LTC_HALF_1,a.rectAreaLTC2=de.LTC_HALF_2)),a.ambient[0]=O,a.ambient[1]=F,a.ambient[2]=S;const R=a.hash;(R.sunLength!==T||R.directionalLength!==u||R.pointLength!==d||R.spotLength!==M||R.rectAreaLength!==y||R.hemiLength!==C||R.numSunShadows!==A||R.numDirectionalShadows!==D||R.numPointShadows!==g||R.numSpotShadows!==o||R.numSpotMaps!==m)&&(a.sun.length=T,a.directional.length=u,a.spot.length=M,a.rectArea.length=y,a.point.length=d,a.hemi.length=C,a.sunShadow.length=A,a.sunShadowMap.length=A,a.sunShadowMatrix.length=H,a.sunShadowCascade.length=H,a.directionalShadow.length=D,a.directionalShadowMap.length=D,a.directionalShadowMatrix.length=D,a.pointShadow.length=g,a.pointShadowMap.length=g,a.pointShadowMatrix.length=g,a.spotShadow.length=o,a.spotShadowMap.length=o,a.spotLightMatrix.length=o+m-X,a.spotLightMap.length=m,a.numSpotLightShadowsWithMaps=X,R.sunLength=T,R.directionalLength=u,R.pointLength=d,R.spotLength=M,R.rectAreaLength=y,R.hemiLength=C,R.numSunShadows=A,R.numDirectionalShadows=D,R.numPointShadows=g,R.numSpotShadows=o,R.numSpotMaps=m,a.version=bs++)}function b(N,O){let F=0,S=0,T=0,A=0,H=0,u=0;const d=O.matrixWorldInverse;for(let M=0,y=N.length;M<y;M++){const C=N[M];if(C.isSunLight){const D=a.sun[F];D.direction.setFromMatrixPosition(C.matrixWorld),D.direction.transformDirection(d),F++}else if(C.isDirectionalLight){const D=a.directional[S];D.direction.setFromMatrixPosition(C.matrixWorld),f.setFromMatrixPosition(C.target.matrixWorld),D.direction.sub(f),D.direction.transformDirection(d),S++}else if(C.isSpotLight){const D=a.spot[A];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(d),D.direction.setFromMatrixPosition(C.matrixWorld),f.setFromMatrixPosition(C.target.matrixWorld),D.direction.sub(f),D.direction.transformDirection(d),A++}else if(C.isRectAreaLight){const D=a.rectArea[H];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(d),h.identity(),c.copy(C.matrixWorld),c.premultiply(d),h.extractRotation(c),D.halfWidth.set(C.width*.5,0,0),D.halfHeight.set(0,C.height*.5,0),D.halfWidth.applyMatrix4(h),D.halfHeight.applyMatrix4(h),H++}else if(C.isPointLight){const D=a.point[T];D.position.setFromMatrixPosition(C.matrixWorld),D.position.applyMatrix4(d),T++}else if(C.isHemisphereLight){const D=a.hemi[u];D.direction.setFromMatrixPosition(C.matrixWorld),D.direction.transformDirection(d),u++}}}return{setup:x,setupView:b,state:a}}function yn(t){const i=new Ls(t),n=[],a=[],f=[];function c(F){O.camera=F,n.length=0,a.length=0,f.length=0}function h(F){F.isLightProbeGrid?f.push(F):n.push(F)}function x(F){a.push(F)}function b(){i.setup(n),f.sort((F,S)=>F.priority-S.priority||F.id-S.id)}function N(F){i.setupView(n,F)}const O={lightsArray:n,shadowsArray:a,lightProbeGridArray:f,camera:null,lights:i,transmissionRenderTarget:{},textureUnits:0};return{init:c,state:O,setupLights:b,setupLightsView:N,pushLight:h,pushShadow:x}}function Ps(t){let i=new WeakMap;function n(f,c=0){const h=i.get(f);let x;return h===void 0?(x=new yn(t),i.set(f,[x])):c>=h.length?(x=new yn(t),h.push(x)):x=h[c],x}function a(){i=new WeakMap}return{get:n,dispose:a}}const Ds=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ws=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Us=[new e.Vector3(1,0,0),new e.Vector3(-1,0,0),new e.Vector3(0,1,0),new e.Vector3(0,-1,0),new e.Vector3(0,0,1),new e.Vector3(0,0,-1)],Ns=[new e.Vector3(0,-1,0),new e.Vector3(0,-1,0),new e.Vector3(0,0,1),new e.Vector3(0,0,-1),new e.Vector3(0,-1,0),new e.Vector3(0,-1,0)],Fn=new e.Matrix4,Dt=new e.Vector3,Xt=new e.Vector3;function Is(t,i,n){let a=new e.Frustum;const f=new e.Vector2,c=new e.Vector2,h=new e.Vector4,x=new e.MeshDepthMaterial,b=new e.MeshDistanceMaterial,N={},O=n.maxTextureSize,F={[e.FrontSide]:e.BackSide,[e.BackSide]:e.FrontSide,[e.DoubleSide]:e.DoubleSide},S=new e.ShaderMaterial({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new e.Vector2},radius:{value:4}},vertexShader:Ds,fragmentShader:ws}),T=S.clone();T.defines.HORIZONTAL_PASS=1;const A=new e.BufferGeometry;A.setAttribute("position",new e.BufferAttribute(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const H=new e.Mesh(A,S),u=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=e.PCFShadowMap;let d=this.type;this.render=function(g,o,m){if(u.enabled===!1||u.autoUpdate===!1&&u.needsUpdate===!1||g.length===0)return;this.type===e.PCFSoftShadowMap&&((0,e.warn)("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=e.PCFShadowMap);const X=t.getRenderTarget(),R=t.getActiveCubeFace(),B=t.getActiveMipmapLevel(),Y=t.state;Y.setBlending(e.NoBlending),Y.buffers.depth.getReversed()===!0?Y.buffers.color.setClear(0,0,0,0):Y.buffers.color.setClear(1,1,1,1),Y.buffers.depth.setTest(!0),Y.setScissorTest(!1);const w=d!==this.type;w&&o.traverse(function(z){z.material&&(Array.isArray(z.material)?z.material.forEach(ee=>ee.needsUpdate=!0):z.material.needsUpdate=!0)});for(let z=0,ee=g.length;z<ee;z++){const j=g[z],V=j.shadow;if(V===void 0){(0,e.warn)("WebGLShadowMap:",j,"has no shadow.");continue}if(V.autoUpdate===!1&&V.needsUpdate===!1)continue;f.copy(V.mapSize);const te=V.getFrameExtents();f.multiply(te),c.copy(V.mapSize),(f.x>O||f.y>O)&&(f.x>O&&(c.x=Math.floor(O/te.x),f.x=c.x*te.x,V.mapSize.x=c.x),f.y>O&&(c.y=Math.floor(O/te.y),f.y=c.y*te.y,V.mapSize.y=c.y));const Z=t.state.buffers.depth.getReversed();if(V.camera._reversedDepth=Z,V.map===null||w===!0){if(V.map!==null&&(V.map.depthTexture!==null&&(V.map.depthTexture.dispose(),V.map.depthTexture=null),V.map.dispose()),this.type===e.VSMShadowMap){if(j.isPointLight){(0,e.warn)("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}V.map=new e.WebGLRenderTarget(f.x,f.y,{format:e.RGFormat,type:e.HalfFloatType,minFilter:e.LinearFilter,magFilter:e.LinearFilter,generateMipmaps:!1}),V.map.texture.name=j.name+".shadowMap",V.map.depthTexture=new e.DepthTexture(f.x,f.y,e.FloatType),V.map.depthTexture.name=j.name+".shadowMapDepth",V.map.depthTexture.format=e.DepthFormat,V.map.depthTexture.compareFunction=null,V.map.depthTexture.minFilter=e.NearestFilter,V.map.depthTexture.magFilter=e.NearestFilter}else j.isPointLight?(V.map=new wt(f.x),V.map.depthTexture=new e.CubeDepthTexture(f.x,e.UnsignedIntType)):(V.map=new e.WebGLRenderTarget(f.x,f.y),V.map.depthTexture=new e.DepthTexture(f.x,f.y,e.UnsignedIntType)),V.map.depthTexture.name=j.name+".shadowMap",V.map.depthTexture.format=e.DepthFormat,this.type===e.PCFShadowMap?(V.map.depthTexture.compareFunction=Z?e.GreaterEqualCompare:e.LessEqualCompare,V.map.depthTexture.minFilter=e.LinearFilter,V.map.depthTexture.magFilter=e.LinearFilter):(V.map.depthTexture.compareFunction=null,V.map.depthTexture.minFilter=e.NearestFilter,V.map.depthTexture.magFilter=e.NearestFilter);V.camera.updateProjectionMatrix()}V.map.isWebGLCubeRenderTarget!==!0&&(V.map.width!==f.x||V.map.height!==f.y)&&V.map.setSize(f.x,f.y);const ie=V.map.isWebGLCubeRenderTarget?6:V.getViewportCount();j.isPointLight!==!0&&V.updateMatrices(j,m);const Te=(V.camera.layers.mask&4294967294)!==0?V.camera.layers:m.layers;for(let Re=0;Re<ie;Re++){const Ve=V.getCamera(Re);if(j.isPointLight){const K=V.camera,me=V.matrix,Ee=j.distance||K.far;Ee!==K.far&&(K.far=Ee,K.updateProjectionMatrix()),Dt.setFromMatrixPosition(j.matrixWorld),K.position.copy(Dt),Xt.copy(K.position),Xt.add(Us[Re]),K.up.copy(Ns[Re]),K.lookAt(Xt),K.updateMatrixWorld(),me.makeTranslation(-Dt.x,-Dt.y,-Dt.z),Fn.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),V._frustum.setFromProjectionMatrix(Fn,K.coordinateSystem,K.reversedDepth)}if(V.map.isWebGLCubeRenderTarget)t.setRenderTarget(V.map,Re),t.clear();else{Re===0&&(t.setRenderTarget(V.map),t.clear());const K=V.getViewport(Re);h.set(c.x*K.x,c.y*K.y,c.x*K.z,c.y*K.w),Y.viewport(h)}a=V.getFrustum(Re),C(o,m,Ve,j,Te,this.type)}V.isPointLightShadow!==!0&&this.type===e.VSMShadowMap&&M(V,m),V.needsUpdate=!1}d=this.type,u.needsUpdate=!1,t.setRenderTarget(X,R,B)};function M(g,o){const m=i.update(H);S.defines.VSM_SAMPLES!==g.blurSamples&&(S.defines.VSM_SAMPLES=g.blurSamples,T.defines.VSM_SAMPLES=g.blurSamples,S.needsUpdate=!0,T.needsUpdate=!0),g.mapPass===null?g.mapPass=new e.WebGLRenderTarget(f.x,f.y,{format:e.RGFormat,type:e.HalfFloatType}):(g.mapPass.width!==g.map.width||g.mapPass.height!==g.map.height)&&g.mapPass.setSize(g.map.width,g.map.height),S.uniforms.shadow_pass.value=g.map.depthTexture,S.uniforms.resolution.value.set(g.map.width,g.map.height),S.uniforms.radius.value=g.radius,t.setRenderTarget(g.mapPass),t.clear(),t.renderBufferDirect(o,null,m,S,H,null),T.uniforms.shadow_pass.value=g.mapPass.texture,T.uniforms.resolution.value.set(g.map.width,g.map.height),T.uniforms.radius.value=g.radius,t.setRenderTarget(g.map),t.clear(),t.renderBufferDirect(o,null,m,T,H,null)}function y(g,o,m,X){let R=null;const B=m.isPointLight===!0?g.customDistanceMaterial:g.customDepthMaterial;if(B!==void 0)R=B;else if(R=m.isPointLight===!0?b:x,t.localClippingEnabled&&o.clipShadows===!0&&Array.isArray(o.clippingPlanes)&&o.clippingPlanes.length!==0||o.displacementMap&&o.displacementScale!==0||o.alphaMap&&o.alphaTest>0||o.map&&o.alphaTest>0||o.alphaToCoverage===!0){const Y=R.uuid,w=o.uuid;let z=N[Y];z===void 0&&(z={},N[Y]=z);let ee=z[w];ee===void 0&&(ee=R.clone(),z[w]=ee,o.addEventListener("dispose",D)),R=ee}if(R.visible=o.visible,R.wireframe=o.wireframe,X===e.VSMShadowMap?R.side=o.shadowSide!==null?o.shadowSide:o.side:R.side=o.shadowSide!==null?o.shadowSide:F[o.side],R.alphaMap=o.alphaMap,R.alphaTest=o.alphaToCoverage===!0?.5:o.alphaTest,R.map=o.map,R.clipShadows=o.clipShadows,R.clippingPlanes=o.clippingPlanes,R.clipIntersection=o.clipIntersection,R.displacementMap=o.displacementMap,R.displacementScale=o.displacementScale,R.displacementBias=o.displacementBias,R.wireframeLinewidth=o.wireframeLinewidth,R.linewidth=o.linewidth,m.isPointLight===!0&&R.isMeshDistanceMaterial===!0){const Y=t.properties.get(R);Y.light=m}return R}function C(g,o,m,X,R,B){if(g.visible===!1)return;if(g.layers.test(R)&&(g.isMesh||g.isLine||g.isPoints)&&(g.castShadow||g.receiveShadow&&B===e.VSMShadowMap)&&(!g.frustumCulled||g.intersectsFrustum(a))){g.modelViewMatrix.multiplyMatrices(m.matrixWorldInverse,g.matrixWorld);const z=i.update(g),ee=g.material;if(Array.isArray(ee)){const j=z.groups;for(let V=0,te=j.length;V<te;V++){const Z=j[V],ie=ee[Z.materialIndex];if(ie&&ie.visible){const Te=y(g,ie,X,B);g.onBeforeShadow(t,g,o,m,z,Te,Z),t.renderBufferDirect(m,null,z,Te,g,Z),g.onAfterShadow(t,g,o,m,z,Te,Z)}}}else if(ee.visible){const j=y(g,ee,X,B);g.onBeforeShadow(t,g,o,m,z,j,null),t.renderBufferDirect(m,null,z,j,g,null),g.onAfterShadow(t,g,o,m,z,j,null)}}const w=g.children;for(let z=0,ee=w.length;z<ee;z++)C(w[z],o,m,X,R,B)}function D(g){g.target.removeEventListener("dispose",D);for(const m in N){const X=N[m],R=g.target.uuid;R in X&&(X[R].dispose(),delete X[R])}}}function ys(t,i){function n(){let _=!1;const G=new e.Vector4;let Q=null;const ne=new e.Vector4(0,0,0,0);return{setMask:function(fe){Q!==fe&&!_&&(t.colorMask(fe,fe,fe,fe),Q=fe)},setLocked:function(fe){_=fe},setClear:function(fe,ue,Ce,J,Ne){Ne===!0&&(fe*=J,ue*=J,Ce*=J),G.set(fe,ue,Ce,J),ne.equals(G)===!1&&(t.clearColor(fe,ue,Ce,J),ne.copy(G))},reset:function(){_=!1,Q=null,ne.set(-1,0,0,0)}}}function a(){let _=!1,G=!1,Q=null,ne=null,fe=null;return{setReversed:function(ue){if(G!==ue){const Ce=i.get("EXT_clip_control");ue?Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.ZERO_TO_ONE_EXT):Ce.clipControlEXT(Ce.LOWER_LEFT_EXT,Ce.NEGATIVE_ONE_TO_ONE_EXT),G=ue;const J=fe;fe=null,this.setClear(J)}},getReversed:function(){return G},setTest:function(ue){ue?_e(t.DEPTH_TEST):Fe(t.DEPTH_TEST)},setMask:function(ue){Q!==ue&&!_&&(t.depthMask(ue),Q=ue)},setFunc:function(ue){if(G&&(ue=e.ReversedDepthFuncs[ue]),ne!==ue){switch(ue){case e.NeverDepth:t.depthFunc(t.NEVER);break;case e.AlwaysDepth:t.depthFunc(t.ALWAYS);break;case e.LessDepth:t.depthFunc(t.LESS);break;case e.LessEqualDepth:t.depthFunc(t.LEQUAL);break;case e.EqualDepth:t.depthFunc(t.EQUAL);break;case e.GreaterEqualDepth:t.depthFunc(t.GEQUAL);break;case e.GreaterDepth:t.depthFunc(t.GREATER);break;case e.NotEqualDepth:t.depthFunc(t.NOTEQUAL);break;default:t.depthFunc(t.LEQUAL)}ne=ue}},setLocked:function(ue){_=ue},setClear:function(ue){fe!==ue&&(fe=ue,G&&(ue=1-ue),t.clearDepth(ue))},reset:function(){_=!1,Q=null,ne=null,fe=null,G=!1}}}function f(){let _=!1,G=null,Q=null,ne=null,fe=null,ue=null,Ce=null,J=null,Ne=null;return{setTest:function(xe){_||(xe?_e(t.STENCIL_TEST):Fe(t.STENCIL_TEST))},setMask:function(xe){G!==xe&&!_&&(t.stencilMask(xe),G=xe)},setFunc:function(xe,pe,Ie){(Q!==xe||ne!==pe||fe!==Ie)&&(t.stencilFunc(xe,pe,Ie),Q=xe,ne=pe,fe=Ie)},setOp:function(xe,pe,Ie){(ue!==xe||Ce!==pe||J!==Ie)&&(t.stencilOp(xe,pe,Ie),ue=xe,Ce=pe,J=Ie)},setLocked:function(xe){_=xe},setClear:function(xe){Ne!==xe&&(t.clearStencil(xe),Ne=xe)},reset:function(){_=!1,G=null,Q=null,ne=null,fe=null,ue=null,Ce=null,J=null,Ne=null}}}const c=new n,h=new a,x=new f;let b={};const N=new WeakMap;let O={},F={},S={},T=new WeakMap,A=[],H=null,u=!1,d=null,M=null,y=null,C=null,D=null,g=null,o=null,m=new e.Color(0,0,0),X=0,R=!1,B=null,Y=null,w=null,z=null,ee=null;const j=t.getParameter(t.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let V=!1,te=0;const Z=t.getParameter(t.VERSION);Z.indexOf("WebGL")!==-1?(te=parseFloat(/^WebGL (\d)/.exec(Z)[1]),V=te>=1):Z.indexOf("OpenGL ES")!==-1&&(te=parseFloat(/^OpenGL ES (\d)/.exec(Z)[1]),V=te>=2);let ie=null,Te={};const Re=t.getParameter(t.SCISSOR_BOX),Ve=t.getParameter(t.VIEWPORT),K=new e.Vector4().fromArray(Re),me=new e.Vector4().fromArray(Ve);function Ee(_,G,Q,ne){const fe=new Uint8Array(4),ue=t.createTexture();t.bindTexture(_,ue),t.texParameteri(_,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(_,t.TEXTURE_MAG_FILTER,t.NEAREST);for(let Ce=0;Ce<Q;Ce++)_===t.TEXTURE_3D||_===t.TEXTURE_2D_ARRAY?t.texImage3D(G,0,t.RGBA,1,1,ne,0,t.RGBA,t.UNSIGNED_BYTE,fe):t.texImage2D(G+Ce,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,fe);return ue}const Le={};Le[t.TEXTURE_2D]=Ee(t.TEXTURE_2D,t.TEXTURE_2D,1),Le[t.TEXTURE_CUBE_MAP]=Ee(t.TEXTURE_CUBE_MAP,t.TEXTURE_CUBE_MAP_POSITIVE_X,6),Le[t.TEXTURE_2D_ARRAY]=Ee(t.TEXTURE_2D_ARRAY,t.TEXTURE_2D_ARRAY,1,1),Le[t.TEXTURE_3D]=Ee(t.TEXTURE_3D,t.TEXTURE_3D,1,1),c.setClear(0,0,0,1),h.setClear(1),x.setClear(0),_e(t.DEPTH_TEST),h.setFunc(e.LessEqualDepth),Ke(!1),_t(e.CullFaceBack),_e(t.CULL_FACE),$e(e.NoBlending);function _e(_){O[_]!==!0&&(t.enable(_),O[_]=!0)}function Fe(_){O[_]!==!1&&(t.disable(_),O[_]=!1)}function ct(_,G){return _===t.FRAMEBUFFER?S[t.DRAW_FRAMEBUFFER]===G&&S[t.READ_FRAMEBUFFER]===G?!1:(t.bindFramebuffer(t.FRAMEBUFFER,G),S[t.DRAW_FRAMEBUFFER]=G,S[t.READ_FRAMEBUFFER]=G,!0):S[_]===G?!1:(t.bindFramebuffer(_,G),S[_]=G,!0)}function De(_){return _===t.FRAMEBUFFER&&(_=t.DRAW_FRAMEBUFFER),S[_]||null}function ze(_,G){let Q=A,ne=!1;if(_){Q=T.get(G),Q===void 0&&(Q=[],T.set(G,Q));const fe=_.textures;if(Q.length!==fe.length||Q[0]!==t.COLOR_ATTACHMENT0){for(let ue=0,Ce=fe.length;ue<Ce;ue++)Q[ue]=t.COLOR_ATTACHMENT0+ue;Q.length=fe.length,ne=!0}}else Q[0]!==t.BACK&&(Q[0]=t.BACK,ne=!0);ne&&t.drawBuffers(Q)}function qe(_){return H!==_?(t.useProgram(_),H=_,!0):!1}const Oe={[e.AddEquation]:t.FUNC_ADD,[e.SubtractEquation]:t.FUNC_SUBTRACT,[e.ReverseSubtractEquation]:t.FUNC_REVERSE_SUBTRACT};Oe[e.MinEquation]=t.MIN,Oe[e.MaxEquation]=t.MAX;const rt={[e.ZeroFactor]:t.ZERO,[e.OneFactor]:t.ONE,[e.SrcColorFactor]:t.SRC_COLOR,[e.SrcAlphaFactor]:t.SRC_ALPHA,[e.SrcAlphaSaturateFactor]:t.SRC_ALPHA_SATURATE,[e.DstColorFactor]:t.DST_COLOR,[e.DstAlphaFactor]:t.DST_ALPHA,[e.OneMinusSrcColorFactor]:t.ONE_MINUS_SRC_COLOR,[e.OneMinusSrcAlphaFactor]:t.ONE_MINUS_SRC_ALPHA,[e.OneMinusDstColorFactor]:t.ONE_MINUS_DST_COLOR,[e.OneMinusDstAlphaFactor]:t.ONE_MINUS_DST_ALPHA,[e.ConstantColorFactor]:t.CONSTANT_COLOR,[e.OneMinusConstantColorFactor]:t.ONE_MINUS_CONSTANT_COLOR,[e.ConstantAlphaFactor]:t.CONSTANT_ALPHA,[e.OneMinusConstantAlphaFactor]:t.ONE_MINUS_CONSTANT_ALPHA};function $e(_,G,Q,ne,fe,ue,Ce,J,Ne,xe){if(_===e.NoBlending){u===!0&&(Fe(t.BLEND),u=!1);return}if(u===!1&&(_e(t.BLEND),u=!0),_!==e.CustomBlending){if(_!==d||xe!==R){if((M!==e.AddEquation||D!==e.AddEquation)&&(t.blendEquation(t.FUNC_ADD),M=e.AddEquation,D=e.AddEquation),xe)switch(_){case e.NormalBlending:t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA);break;case e.AdditiveBlending:t.blendFunc(t.ONE,t.ONE);break;case e.SubtractiveBlending:t.blendFuncSeparate(t.ZERO,t.ONE_MINUS_SRC_COLOR,t.ZERO,t.ONE);break;case e.MultiplyBlending:t.blendFuncSeparate(t.DST_COLOR,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);break;default:(0,e.error)("WebGLState: Invalid blending: ",_);break}else switch(_){case e.NormalBlending:t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA);break;case e.AdditiveBlending:t.blendFuncSeparate(t.SRC_ALPHA,t.ONE,t.ONE,t.ONE);break;case e.SubtractiveBlending:(0,e.error)("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case e.MultiplyBlending:(0,e.error)("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:(0,e.error)("WebGLState: Invalid blending: ",_);break}y=null,C=null,g=null,o=null,m.set(0,0,0),X=0,d=_,R=xe}return}fe=fe||G,ue=ue||Q,Ce=Ce||ne,(G!==M||fe!==D)&&(t.blendEquationSeparate(Oe[G],Oe[fe]),M=G,D=fe),(Q!==y||ne!==C||ue!==g||Ce!==o)&&(t.blendFuncSeparate(rt[Q],rt[ne],rt[ue],rt[Ce]),y=Q,C=ne,g=ue,o=Ce),(J.equals(m)===!1||Ne!==X)&&(t.blendColor(J.r,J.g,J.b,Ne),m.copy(J),X=Ne),d=_,R=!1}function dt(_,G){_.side===e.DoubleSide?Fe(t.CULL_FACE):_e(t.CULL_FACE);let Q=_.side===e.BackSide;G&&(Q=!Q),Ke(Q),_.blending===e.NormalBlending&&_.transparent===!1?$e(e.NoBlending):$e(_.blending,_.blendEquation,_.blendSrc,_.blendDst,_.blendEquationAlpha,_.blendSrcAlpha,_.blendDstAlpha,_.blendColor,_.blendAlpha,_.premultipliedAlpha),h.setFunc(_.depthFunc),h.setTest(_.depthTest),h.setMask(_.depthWrite),c.setMask(_.colorWrite);const ne=_.stencilWrite;x.setTest(ne),ne&&(x.setMask(_.stencilWriteMask),x.setFunc(_.stencilFunc,_.stencilRef,_.stencilFuncMask),x.setOp(_.stencilFail,_.stencilZFail,_.stencilZPass)),ft(_.polygonOffset,_.polygonOffsetFactor,_.polygonOffsetUnits),_.alphaToCoverage===!0?_e(t.SAMPLE_ALPHA_TO_COVERAGE):Fe(t.SAMPLE_ALPHA_TO_COVERAGE)}function Ke(_){B!==_&&(_?t.frontFace(t.CW):t.frontFace(t.CCW),B=_)}function _t(_){_!==e.CullFaceNone?(_e(t.CULL_FACE),_!==Y&&(_===e.CullFaceBack?t.cullFace(t.BACK):_===e.CullFaceFront?t.cullFace(t.FRONT):t.cullFace(t.FRONT_AND_BACK))):Fe(t.CULL_FACE),Y=_}function at(_){_!==w&&(V&&t.lineWidth(_),w=_)}function ft(_,G,Q){_?(_e(t.POLYGON_OFFSET_FILL),(z!==G||ee!==Q)&&(z=G,ee=Q,h.getReversed()&&(G=-G,Q=-Q),t.polygonOffset(G,Q))):Fe(t.POLYGON_OFFSET_FILL)}function ut(_){_?_e(t.SCISSOR_TEST):Fe(t.SCISSOR_TEST)}function pt(_){_===void 0&&(_=t.TEXTURE0+j-1),ie!==_&&(t.activeTexture(_),ie=_)}function E(_,G,Q){Q===void 0&&(ie===null?Q=t.TEXTURE0+j-1:Q=ie);let ne=Te[Q];ne===void 0&&(ne={type:void 0,texture:void 0},Te[Q]=ne),(ne.type!==_||ne.texture!==G)&&(ie!==Q&&(t.activeTexture(Q),ie=Q),t.bindTexture(_,G||Le[_]),ne.type=_,ne.texture=G)}function ht(){const _=Te[ie];_!==void 0&&_.type!==void 0&&(t.bindTexture(_.type,null),_.type=void 0,_.texture=void 0)}function Ye(){try{t.compressedTexImage2D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function Ze(){try{t.compressedTexImage3D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function oe(){try{t.texSubImage2D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function je(){try{t.texSubImage3D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function be(){try{t.compressedTexSubImage2D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function we(){try{t.compressedTexSubImage3D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function p(){try{t.texStorage2D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function s(){try{t.texStorage3D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function L(){try{t.texImage2D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function $(){try{t.texImage3D(...arguments)}catch(_){(0,e.error)("WebGLState:",_)}}function q(_){return F[_]!==void 0?F[_]:t.getParameter(_)}function re(_,G){F[_]!==G&&(t.pixelStorei(_,G),F[_]=G)}function se(_){K.equals(_)===!1&&(t.scissor(_.x,_.y,_.z,_.w),K.copy(_))}function W(_){me.equals(_)===!1&&(t.viewport(_.x,_.y,_.z,_.w),me.copy(_))}function k(_,G){let Q=N.get(G);Q===void 0&&(Q=new WeakMap,N.set(G,Q));let ne=Q.get(_);ne===void 0&&(ne=t.getUniformBlockIndex(G,_.name),t.uniformBlockBinding(G,ne,ne),Q.set(_,ne))}function ae(_,G,Q){const fe=N.get(G).get(_);b[fe]!==Q&&(t.bindBufferBase(t.UNIFORM_BUFFER,fe,Q),b[fe]=Q)}function ge(){t.disable(t.BLEND),t.disable(t.CULL_FACE),t.disable(t.DEPTH_TEST),t.disable(t.POLYGON_OFFSET_FILL),t.disable(t.SCISSOR_TEST),t.disable(t.STENCIL_TEST),t.disable(t.SAMPLE_ALPHA_TO_COVERAGE),t.blendEquation(t.FUNC_ADD),t.blendFunc(t.ONE,t.ZERO),t.blendFuncSeparate(t.ONE,t.ZERO,t.ONE,t.ZERO),t.blendColor(0,0,0,0),t.colorMask(!0,!0,!0,!0),t.clearColor(0,0,0,0),t.depthMask(!0),t.depthFunc(t.LESS),h.setReversed(!1),t.clearDepth(1),t.stencilMask(4294967295),t.stencilFunc(t.ALWAYS,0,4294967295),t.stencilOp(t.KEEP,t.KEEP,t.KEEP),t.clearStencil(0),t.cullFace(t.BACK),t.frontFace(t.CCW),t.polygonOffset(0,0),t.activeTexture(t.TEXTURE0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,null),t.bindFramebuffer(t.READ_FRAMEBUFFER,null),t.useProgram(null),t.lineWidth(1),t.scissor(0,0,t.canvas.width,t.canvas.height),t.viewport(0,0,t.canvas.width,t.canvas.height),t.pixelStorei(t.PACK_ALIGNMENT,4),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,t.BROWSER_DEFAULT_WEBGL),t.pixelStorei(t.PACK_ROW_LENGTH,0),t.pixelStorei(t.PACK_SKIP_PIXELS,0),t.pixelStorei(t.PACK_SKIP_ROWS,0),t.pixelStorei(t.UNPACK_ROW_LENGTH,0),t.pixelStorei(t.UNPACK_IMAGE_HEIGHT,0),t.pixelStorei(t.UNPACK_SKIP_PIXELS,0),t.pixelStorei(t.UNPACK_SKIP_ROWS,0),t.pixelStorei(t.UNPACK_SKIP_IMAGES,0),O={},F={},ie=null,Te={},S={},b={},T=new WeakMap,A=[],H=null,u=!1,d=null,M=null,y=null,C=null,D=null,g=null,o=null,m=new e.Color(0,0,0),X=0,R=!1,B=null,Y=null,w=null,z=null,ee=null,K.set(0,0,t.canvas.width,t.canvas.height),me.set(0,0,t.canvas.width,t.canvas.height),c.reset(),h.reset(),x.reset()}return{buffers:{color:c,depth:h,stencil:x},enable:_e,disable:Fe,bindFramebuffer:ct,getBoundFramebuffer:De,drawBuffers:ze,useProgram:qe,setBlending:$e,setMaterial:dt,setFlipSided:Ke,setCullFace:_t,setLineWidth:at,setPolygonOffset:ft,setScissorTest:ut,activeTexture:pt,bindTexture:E,unbindTexture:ht,compressedTexImage2D:Ye,compressedTexImage3D:Ze,texImage2D:L,texImage3D:$,pixelStorei:re,getParameter:q,updateUBOMapping:k,uniformBlockBinding:ae,texStorage2D:p,texStorage3D:s,texSubImage2D:oe,texSubImage3D:je,compressedTexSubImage2D:be,compressedTexSubImage3D:we,scissor:se,viewport:W,reset:ge}}function Fs(t,i,n,a,f,c,h){const x=i.has("WEBGL_multisampled_render_to_texture")?i.get("WEBGL_multisampled_render_to_texture"):null,b=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),N=new e.Vector2,O=new WeakMap,F=new Set;let S;const T=new WeakMap,A=new Set,H=new FinalizationRegistry(p=>A.delete(p));let u=!1;try{u=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function d(p,s){return u?new OffscreenCanvas(p,s):(0,e.createElementNS)("canvas")}function M(p,s,L){let $=1;const q=we(p);if((q.width>L||q.height>L)&&($=L/Math.max(q.width,q.height)),$<1)if(typeof HTMLImageElement<"u"&&p instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&p instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&p instanceof ImageBitmap||typeof VideoFrame<"u"&&p instanceof VideoFrame){const re=Math.floor($*q.width),se=Math.floor($*q.height);S===void 0&&(S=d(re,se));const W=s?d(re,se):S;return W.width=re,W.height=se,W.getContext("2d").drawImage(p,0,0,re,se),(0,e.warn)("WebGLRenderer: Texture has been resized from ("+q.width+"x"+q.height+") to ("+re+"x"+se+")."),W}else return"data"in p&&(0,e.warn)("WebGLRenderer: Image in DataTexture is too big ("+q.width+"x"+q.height+")."),p;return p}function y(p){return p.type===e.FloatType&&(i.has("OES_texture_float_linear")===!1||i.has("EXT_color_buffer_float")===!1)?!1:p.generateMipmaps}function C(p){t.generateMipmap(p)}function D(p){return p.isWebGLCubeRenderTarget?t.TEXTURE_CUBE_MAP:p.isWebGL3DRenderTarget?t.TEXTURE_3D:p.isWebGLArrayRenderTarget||p.isCompressedArrayTexture?t.TEXTURE_2D_ARRAY:t.TEXTURE_2D}function g(p,s,L,$,q,re=!1){if(p!==null){if(t[p]!==void 0)return t[p];(0,e.warn)("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+p+"'")}let se;$&&(se=i.get("EXT_texture_norm16"),se||(0,e.warn)("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let W=s;if(s===t.RED&&(L===t.FLOAT&&(W=t.R32F),L===t.HALF_FLOAT&&(W=t.R16F),L===t.UNSIGNED_BYTE&&(W=t.R8),L===t.UNSIGNED_SHORT&&se&&(W=se.R16_EXT),L===t.SHORT&&se&&(W=se.R16_SNORM_EXT)),s===t.RED_INTEGER&&(L===t.UNSIGNED_BYTE&&(W=t.R8UI),L===t.UNSIGNED_SHORT&&(W=t.R16UI),L===t.UNSIGNED_INT&&(W=t.R32UI),L===t.BYTE&&(W=t.R8I),L===t.SHORT&&(W=t.R16I),L===t.INT&&(W=t.R32I)),s===t.RG&&(L===t.FLOAT&&(W=t.RG32F),L===t.HALF_FLOAT&&(W=t.RG16F),L===t.UNSIGNED_BYTE&&(W=t.RG8),L===t.UNSIGNED_SHORT&&se&&(W=se.RG16_EXT),L===t.SHORT&&se&&(W=se.RG16_SNORM_EXT)),s===t.RG_INTEGER&&(L===t.UNSIGNED_BYTE&&(W=t.RG8UI),L===t.UNSIGNED_SHORT&&(W=t.RG16UI),L===t.UNSIGNED_INT&&(W=t.RG32UI),L===t.BYTE&&(W=t.RG8I),L===t.SHORT&&(W=t.RG16I),L===t.INT&&(W=t.RG32I)),s===t.RGB_INTEGER&&(L===t.UNSIGNED_BYTE&&(W=t.RGB8UI),L===t.UNSIGNED_SHORT&&(W=t.RGB16UI),L===t.UNSIGNED_INT&&(W=t.RGB32UI),L===t.BYTE&&(W=t.RGB8I),L===t.SHORT&&(W=t.RGB16I),L===t.INT&&(W=t.RGB32I)),s===t.RGBA_INTEGER&&(L===t.UNSIGNED_BYTE&&(W=t.RGBA8UI),L===t.UNSIGNED_SHORT&&(W=t.RGBA16UI),L===t.UNSIGNED_INT&&(W=t.RGBA32UI),L===t.BYTE&&(W=t.RGBA8I),L===t.SHORT&&(W=t.RGBA16I),L===t.INT&&(W=t.RGBA32I)),s===t.RGB&&(L===t.UNSIGNED_SHORT&&se&&(W=se.RGB16_EXT),L===t.SHORT&&se&&(W=se.RGB16_SNORM_EXT),L===t.UNSIGNED_INT_5_9_9_9_REV&&(W=t.RGB9_E5),L===t.UNSIGNED_INT_10F_11F_11F_REV&&(W=t.R11F_G11F_B10F)),s===t.RGBA){const k=re?e.LinearTransfer:e.ColorManagement.getTransfer(q);L===t.FLOAT&&(W=t.RGBA32F),L===t.HALF_FLOAT&&(W=t.RGBA16F),L===t.UNSIGNED_BYTE&&(W=k===e.SRGBTransfer?t.SRGB8_ALPHA8:t.RGBA8),L===t.UNSIGNED_SHORT&&se&&(W=se.RGBA16_EXT),L===t.SHORT&&se&&(W=se.RGBA16_SNORM_EXT),L===t.UNSIGNED_SHORT_4_4_4_4&&(W=t.RGBA4),L===t.UNSIGNED_SHORT_5_5_5_1&&(W=t.RGB5_A1)}return(W===t.R16F||W===t.R32F||W===t.RG16F||W===t.RG32F||W===t.RGBA16F||W===t.RGBA32F)&&i.get("EXT_color_buffer_float"),W}function o(p,s){let L;return p?s===null||s===e.UnsignedIntType||s===e.UnsignedInt248Type?L=t.DEPTH24_STENCIL8:s===e.FloatType?L=t.DEPTH32F_STENCIL8:s===e.UnsignedShortType&&(L=t.DEPTH24_STENCIL8,(0,e.warn)("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):s===null||s===e.UnsignedIntType||s===e.UnsignedInt248Type?L=t.DEPTH_COMPONENT24:s===e.FloatType?L=t.DEPTH_COMPONENT32F:s===e.UnsignedShortType&&(L=t.DEPTH_COMPONENT16),L}function m(p,s){return y(p)===!0||p.isFramebufferTexture&&p.minFilter!==e.NearestFilter&&p.minFilter!==e.LinearFilter?Math.log2(Math.max(s.width,s.height))+1:p.mipmaps.length>0?p.mipmaps.length:p.isCompressedTexture&&Array.isArray(p.image)?s.mipmaps.length:1}function X(p){const s=new WeakRef(p);a.get(p).__ref=s,A.add(s),H.register(p,s,s)}function R(p){const s=a.get(p).__ref;s!==void 0&&(A.delete(s),H.unregister(s))}function B(p){w(p.target)}function Y(p){z(p.target)}function w(p){p.removeEventListener("dispose",B),R(p),j(p),p.isVideoTexture&&O.delete(p),p.isHTMLTexture&&F.delete(p)}function z(p){p.removeEventListener("dispose",Y),R(p),te(p)}function ee(){for(const p of A){const s=p.deref();s!==void 0&&(s.isRenderTarget===!0?z(s):w(s))}A.clear(),F.clear()}function j(p){const s=a.get(p);if(s.__webglInit===void 0)return;const L=p.source,$=T.get(L);if($){const q=$[s.__cacheKey];q.usedTimes--,q.usedTimes===0&&V(p),Object.keys($).length===0&&T.delete(L)}a.remove(p)}function V(p){const s=a.get(p);t.deleteTexture(s.__webglTexture);const L=p.source,$=T.get(L);delete $[s.__cacheKey],h.memory.textures--}function te(p){const s=a.get(p);s.__depthDisposeCallback&&s.__depthDisposeCallback();const L=p.depthTexture;if(L&&L.renderTarget===p&&w(L),p.isWebGLCubeRenderTarget)for(let q=0;q<6;q++){if(Array.isArray(s.__webglFramebuffer[q]))for(let re=0;re<s.__webglFramebuffer[q].length;re++)t.deleteFramebuffer(s.__webglFramebuffer[q][re]);else t.deleteFramebuffer(s.__webglFramebuffer[q]);s.__webglDepthbuffer&&t.deleteRenderbuffer(s.__webglDepthbuffer[q])}else{if(Array.isArray(s.__webglFramebuffer))for(let q=0;q<s.__webglFramebuffer.length;q++)t.deleteFramebuffer(s.__webglFramebuffer[q]);else t.deleteFramebuffer(s.__webglFramebuffer);if(s.__webglDepthbuffer&&t.deleteRenderbuffer(s.__webglDepthbuffer),s.__webglMultisampledFramebuffer&&t.deleteFramebuffer(s.__webglMultisampledFramebuffer),s.__webglColorRenderbuffer)for(let q=0;q<s.__webglColorRenderbuffer.length;q++)s.__webglColorRenderbuffer[q]&&t.deleteRenderbuffer(s.__webglColorRenderbuffer[q]);s.__webglDepthRenderbuffer&&t.deleteRenderbuffer(s.__webglDepthRenderbuffer)}const $=p.textures;for(let q=0,re=$.length;q<re;q++){const se=a.get($[q]);se.__webglTexture&&(t.deleteTexture(se.__webglTexture),h.memory.textures--),a.remove($[q])}a.remove(p)}let Z=0;function ie(){Z=0}function Te(){return Z}function Re(p){Z=p}function Ve(){const p=Z;return p>=f.maxTextures&&(0,e.warn)("WebGLTextures: Trying to use "+(p+1)+" texture units while this GPU supports only "+f.maxTextures),Z+=1,p}function K(p){const s=[];return s.push(p.wrapS),s.push(p.wrapT),s.push(p.wrapR||0),s.push(p.magFilter),s.push(p.minFilter),s.push(p.anisotropy),s.push(p.internalFormat),s.push(p.format),s.push(p.type),s.push(p.generateMipmaps),s.push(p.mipmapsAutoUpdate),s.push(p.premultiplyAlpha),s.push(p.flipY),s.push(p.unpackAlignment),s.push(p.colorSpace),s.join()}function me(p,s){const L=a.get(p);if(p.isVideoTexture&&je(p),p.isRenderTargetTexture===!1&&p.isExternalTexture!==!0&&p.version>0&&L.__version!==p.version){const $=p.image;if($===null)(0,e.warn)("WebGLRenderer: Texture marked for update but no image data found.");else if($.complete===!1)(0,e.warn)("WebGLRenderer: Texture marked for update but image is incomplete");else{$e(L,p,s);return}}else p.isExternalTexture&&(L.__webglTexture=p.sourceTexture?p.sourceTexture:null);n.bindTexture(t.TEXTURE_2D,L.__webglTexture,t.TEXTURE0+s)}function Ee(p,s){const L=a.get(p);if(p.isRenderTargetTexture===!1&&p.version>0&&L.__version!==p.version){$e(L,p,s);return}else p.isExternalTexture&&(L.__webglTexture=p.sourceTexture?p.sourceTexture:null);n.bindTexture(t.TEXTURE_2D_ARRAY,L.__webglTexture,t.TEXTURE0+s)}function Le(p,s){const L=a.get(p);if(p.isRenderTargetTexture===!1&&p.version>0&&L.__version!==p.version){$e(L,p,s);return}n.bindTexture(t.TEXTURE_3D,L.__webglTexture,t.TEXTURE0+s)}function _e(p,s){const L=a.get(p);if(p.version>0&&L.__version!==p.version){dt(L,p,s);return}n.bindTexture(t.TEXTURE_CUBE_MAP,L.__webglTexture,t.TEXTURE0+s)}const Fe={[e.RepeatWrapping]:t.REPEAT,[e.ClampToEdgeWrapping]:t.CLAMP_TO_EDGE,[e.MirroredRepeatWrapping]:t.MIRRORED_REPEAT},ct={[e.NearestFilter]:t.NEAREST,[e.NearestMipmapNearestFilter]:t.NEAREST_MIPMAP_NEAREST,[e.NearestMipmapLinearFilter]:t.NEAREST_MIPMAP_LINEAR,[e.LinearFilter]:t.LINEAR,[e.LinearMipmapNearestFilter]:t.LINEAR_MIPMAP_NEAREST,[e.LinearMipmapLinearFilter]:t.LINEAR_MIPMAP_LINEAR},De={[e.NeverCompare]:t.NEVER,[e.AlwaysCompare]:t.ALWAYS,[e.LessCompare]:t.LESS,[e.LessEqualCompare]:t.LEQUAL,[e.EqualCompare]:t.EQUAL,[e.GreaterEqualCompare]:t.GEQUAL,[e.GreaterCompare]:t.GREATER,[e.NotEqualCompare]:t.NOTEQUAL};function ze(p,s){let L=s.magFilter,$=s.minFilter;if(s.type===e.FloatType&&s.format!==e.DepthFormat&&s.format!==e.DepthStencilFormat&&i.has("OES_texture_float_linear")===!1&&((L!==e.NearestFilter||$!==e.NearestFilter&&$!==e.NearestMipmapNearestFilter)&&(0,e.warnOnce)("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."),L=e.NearestFilter,$=$!==e.NearestFilter&&$!==e.LinearFilter&&s.mipmaps.length>0?e.NearestMipmapNearestFilter:e.NearestFilter),t.texParameteri(p,t.TEXTURE_WRAP_S,Fe[s.wrapS]),t.texParameteri(p,t.TEXTURE_WRAP_T,Fe[s.wrapT]),(p===t.TEXTURE_3D||p===t.TEXTURE_2D_ARRAY)&&t.texParameteri(p,t.TEXTURE_WRAP_R,Fe[s.wrapR]),t.texParameteri(p,t.TEXTURE_MAG_FILTER,ct[L]),t.texParameteri(p,t.TEXTURE_MIN_FILTER,ct[$]),s.compareFunction&&(t.texParameteri(p,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(p,t.TEXTURE_COMPARE_FUNC,De[s.compareFunction])),i.has("EXT_texture_filter_anisotropic")===!0){if(s.magFilter===e.NearestFilter||s.minFilter!==e.NearestMipmapLinearFilter&&s.minFilter!==e.LinearMipmapLinearFilter||s.type===e.FloatType&&i.has("OES_texture_float_linear")===!1)return;if(s.anisotropy>1||a.get(s).__currentAnisotropy){const q=i.get("EXT_texture_filter_anisotropic");t.texParameterf(p,q.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(s.anisotropy,f.getMaxAnisotropy())),a.get(s).__currentAnisotropy=s.anisotropy}}}function qe(p,s){let L=!1;p.__webglInit===void 0&&(p.__webglInit=!0,s.addEventListener("dispose",B),X(s));const $=s.source;let q=T.get($);q===void 0&&(q={},T.set($,q));const re=K(s);if(re!==p.__cacheKey){q[re]===void 0&&(q[re]={texture:t.createTexture(),usedTimes:0},h.memory.textures++,L=!0),q[re].usedTimes++;const se=q[p.__cacheKey];se!==void 0&&(q[p.__cacheKey].usedTimes--,se.usedTimes===0&&V(s)),p.__cacheKey=re,p.__webglTexture=q[re].texture}return L}function Oe(p,s,L){return Math.floor(Math.floor(p/L)/s)}function rt(p,s,L,$){const re=p.updateRanges;if(re.length===0)n.texSubImage2D(t.TEXTURE_2D,0,0,0,s.width,s.height,L,$,s.data);else{re.sort((ge,_)=>ge.start-_.start);let se=0;for(let ge=1;ge<re.length;ge++){const _=re[se],G=re[ge],Q=_.start+_.count,ne=Oe(G.start,s.width,4),fe=Oe(_.start,s.width,4);G.start<=Q+1&&ne===fe&&Oe(G.start+G.count-1,s.width,4)===ne?_.count=Math.max(_.count,G.start+G.count-_.start):(++se,re[se]=G)}re.length=se+1;const W=n.getParameter(t.UNPACK_ROW_LENGTH),k=n.getParameter(t.UNPACK_SKIP_PIXELS),ae=n.getParameter(t.UNPACK_SKIP_ROWS);n.pixelStorei(t.UNPACK_ROW_LENGTH,s.width);for(let ge=0,_=re.length;ge<_;ge++){const G=re[ge],Q=Math.floor(G.start/4),ne=Math.ceil(G.count/4),fe=Q%s.width,ue=Math.floor(Q/s.width),Ce=ne,J=1;n.pixelStorei(t.UNPACK_SKIP_PIXELS,fe),n.pixelStorei(t.UNPACK_SKIP_ROWS,ue),n.texSubImage2D(t.TEXTURE_2D,0,fe,ue,Ce,J,L,$,s.data)}p.clearUpdateRanges(),n.pixelStorei(t.UNPACK_ROW_LENGTH,W),n.pixelStorei(t.UNPACK_SKIP_PIXELS,k),n.pixelStorei(t.UNPACK_SKIP_ROWS,ae)}}function $e(p,s,L){let $=t.TEXTURE_2D;(s.isDataArrayTexture||s.isCompressedArrayTexture)&&($=t.TEXTURE_2D_ARRAY),s.isData3DTexture&&($=t.TEXTURE_3D);const q=qe(p,s),re=s.source;n.bindTexture($,p.__webglTexture,t.TEXTURE0+L);const se=a.get(re);if(re.version!==se.__version||q===!0){if(n.activeTexture(t.TEXTURE0+L),(typeof ImageBitmap<"u"&&s.image instanceof ImageBitmap)===!1){const J=e.ColorManagement.getPrimaries(e.ColorManagement.workingColorSpace),Ne=s.colorSpace===e.NoColorSpace?null:e.ColorManagement.getPrimaries(s.colorSpace),xe=s.colorSpace===e.NoColorSpace||J===Ne?t.NONE:t.BROWSER_DEFAULT_WEBGL;n.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,s.flipY),n.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,s.premultiplyAlpha),n.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,xe)}n.pixelStorei(t.UNPACK_ALIGNMENT,s.unpackAlignment);let k=M(s.image,!1,f.maxTextureSize);k=be(s,k);const ae=c.convert(s.format,s.colorSpace),ge=c.convert(s.type);let _=g(s.internalFormat,ae,ge,s.normalized,s.colorSpace,s.isVideoTexture);ze($,s);let G;const Q=s.mipmaps,ne=s.isVideoTexture!==!0,fe=se.__version===void 0||q===!0,ue=re.dataReady,Ce=m(s,k);if(s.isDepthTexture)_=o(s.format===e.DepthStencilFormat,s.type),fe&&(ne?n.texStorage2D(t.TEXTURE_2D,1,_,k.width,k.height):n.texImage2D(t.TEXTURE_2D,0,_,k.width,k.height,0,ae,ge,null));else if(s.isDataTexture)if(Q.length>0){ne&&fe&&n.texStorage2D(t.TEXTURE_2D,Ce,_,Q[0].width,Q[0].height);for(let J=0,Ne=Q.length;J<Ne;J++)G=Q[J],ne?ue&&n.texSubImage2D(t.TEXTURE_2D,J,0,0,G.width,G.height,ae,ge,G.data):n.texImage2D(t.TEXTURE_2D,J,_,G.width,G.height,0,ae,ge,G.data);s.generateMipmaps=!1}else ne?(fe&&n.texStorage2D(t.TEXTURE_2D,Ce,_,k.width,k.height),ue&&rt(s,k,ae,ge)):n.texImage2D(t.TEXTURE_2D,0,_,k.width,k.height,0,ae,ge,k.data);else if(s.isCompressedTexture)if(s.isCompressedArrayTexture){ne&&fe&&n.texStorage3D(t.TEXTURE_2D_ARRAY,Ce,_,Q[0].width,Q[0].height,k.depth);for(let J=0,Ne=Q.length;J<Ne;J++)if(G=Q[J],s.format!==e.RGBAFormat)if(ae!==null)if(ne){if(ue)if(s.layerUpdates.size>0){const xe=(0,e.getByteLength)(G.width,G.height,s.format,s.type);for(const pe of s.layerUpdates){const Ie=G.data.subarray(pe*xe/G.data.BYTES_PER_ELEMENT,(pe+1)*xe/G.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(t.TEXTURE_2D_ARRAY,J,0,0,pe,G.width,G.height,1,ae,Ie)}}else n.compressedTexSubImage3D(t.TEXTURE_2D_ARRAY,J,0,0,0,G.width,G.height,k.depth,ae,G.data)}else n.compressedTexImage3D(t.TEXTURE_2D_ARRAY,J,_,G.width,G.height,k.depth,0,G.data,0,0);else(0,e.warn)("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ne?ue&&n.texSubImage3D(t.TEXTURE_2D_ARRAY,J,0,0,0,G.width,G.height,k.depth,ae,ge,G.data):n.texImage3D(t.TEXTURE_2D_ARRAY,J,_,G.width,G.height,k.depth,0,ae,ge,G.data);s.layerUpdates.size>0&&s.clearLayerUpdates()}else{ne&&fe&&n.texStorage2D(t.TEXTURE_2D,Ce,_,Q[0].width,Q[0].height);for(let J=0,Ne=Q.length;J<Ne;J++)G=Q[J],s.format!==e.RGBAFormat?ae!==null?ne?ue&&n.compressedTexSubImage2D(t.TEXTURE_2D,J,0,0,G.width,G.height,ae,G.data):n.compressedTexImage2D(t.TEXTURE_2D,J,_,G.width,G.height,0,G.data):(0,e.warn)("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ne?ue&&n.texSubImage2D(t.TEXTURE_2D,J,0,0,G.width,G.height,ae,ge,G.data):n.texImage2D(t.TEXTURE_2D,J,_,G.width,G.height,0,ae,ge,G.data)}else if(s.isDataArrayTexture)if(ne){if(fe&&n.texStorage3D(t.TEXTURE_2D_ARRAY,Ce,_,k.width,k.height,k.depth),ue)if(s.layerUpdates.size>0){const J=(0,e.getByteLength)(k.width,k.height,s.format,s.type);for(const Ne of s.layerUpdates){const xe=k.data.subarray(Ne*J/k.data.BYTES_PER_ELEMENT,(Ne+1)*J/k.data.BYTES_PER_ELEMENT);n.texSubImage3D(t.TEXTURE_2D_ARRAY,0,0,0,Ne,k.width,k.height,1,ae,ge,xe)}s.clearLayerUpdates()}else n.texSubImage3D(t.TEXTURE_2D_ARRAY,0,0,0,0,k.width,k.height,k.depth,ae,ge,k.data)}else n.texImage3D(t.TEXTURE_2D_ARRAY,0,_,k.width,k.height,k.depth,0,ae,ge,k.data);else if(s.isData3DTexture)ne?(fe&&n.texStorage3D(t.TEXTURE_3D,Ce,_,k.width,k.height,k.depth),ue&&n.texSubImage3D(t.TEXTURE_3D,0,0,0,0,k.width,k.height,k.depth,ae,ge,k.data)):n.texImage3D(t.TEXTURE_3D,0,_,k.width,k.height,k.depth,0,ae,ge,k.data);else if(s.isFramebufferTexture){if(fe)if(ne)n.texStorage2D(t.TEXTURE_2D,Ce,_,k.width,k.height);else{let J=k.width,Ne=k.height;for(let xe=0;xe<Ce;xe++)n.texImage2D(t.TEXTURE_2D,xe,_,J,Ne,0,ae,ge,null),J>>=1,Ne>>=1}}else if(s.isHTMLTexture){if(typeof t.texElementSubImage2D=="function"){const J=t.canvas;if(J.getAttribute("content")!=="drawable"&&J.setAttribute("content","drawable"),k.hasAttribute("drawable")||k.setAttribute("drawable",""),k.parentNode!==J){J.appendChild(k),F.add(s),J.onpaint=Ie=>{const Je=Ie.changedElements;for(const gt of F)Je.includes(gt.image)&&(gt.needsUpdate=!0)},J.requestPaint();return}let Ne;try{Ne=J.getElementImageDefaultSize(k)}catch(Ie){if(Ie.name!=="InvalidStateError")throw Ie;J.requestPaint();return}const xe=Math.ceil(Ne.width),pe=Math.ceil(Ne.height);if(xe===0||pe===0)return;(fe||p.__width!==xe||p.__height!==pe)&&(n.texImage2D(t.TEXTURE_2D,0,t.RGBA8,xe,pe,0,t.RGBA,t.UNSIGNED_BYTE,null),p.__width=xe,p.__height=pe),t.texElementSubImage2D(t.TEXTURE_2D,0,0,0,k,{width:xe,height:pe}),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE)}}else if(Q.length>0){if(ne&&fe){const J=we(Q[0]);n.texStorage2D(t.TEXTURE_2D,Ce,_,J.width,J.height)}for(let J=0,Ne=Q.length;J<Ne;J++)G=Q[J],ne?ue&&n.texSubImage2D(t.TEXTURE_2D,J,0,0,ae,ge,G):n.texImage2D(t.TEXTURE_2D,J,_,ae,ge,G);s.generateMipmaps=!1}else if(ne){if(fe){const J=we(k);n.texStorage2D(t.TEXTURE_2D,Ce,_,J.width,J.height)}ue&&n.texSubImage2D(t.TEXTURE_2D,0,0,0,ae,ge,k)}else n.texImage2D(t.TEXTURE_2D,0,_,ae,ge,k);y(s)&&s.mipmapsAutoUpdate===!0&&C($),se.__version=re.version,s.onUpdate&&s.onUpdate(s)}p.__version=s.version}function dt(p,s,L){if(s.image.length!==6)return;const $=qe(p,s),q=s.source;n.bindTexture(t.TEXTURE_CUBE_MAP,p.__webglTexture,t.TEXTURE0+L);const re=a.get(q);if(q.version!==re.__version||$===!0){n.activeTexture(t.TEXTURE0+L);const se=e.ColorManagement.getPrimaries(e.ColorManagement.workingColorSpace),W=s.colorSpace===e.NoColorSpace?null:e.ColorManagement.getPrimaries(s.colorSpace),k=s.colorSpace===e.NoColorSpace||se===W?t.NONE:t.BROWSER_DEFAULT_WEBGL;n.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,s.flipY),n.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,s.premultiplyAlpha),n.pixelStorei(t.UNPACK_ALIGNMENT,s.unpackAlignment),n.pixelStorei(t.UNPACK_COLORSPACE_CONVERSION_WEBGL,k);const ae=s.isCompressedTexture||s.image[0].isCompressedTexture,ge=s.image[0]&&s.image[0].isDataTexture,_=[];for(let pe=0;pe<6;pe++)!ae&&!ge?_[pe]=M(s.image[pe],!0,f.maxCubemapSize):_[pe]=ge?s.image[pe].image:s.image[pe],_[pe]=be(s,_[pe]);const G=_[0],Q=c.convert(s.format,s.colorSpace),ne=c.convert(s.type);let fe=g(s.internalFormat,Q,ne,s.normalized,s.colorSpace);const ue=s.isVideoTexture!==!0,Ce=re.__version===void 0||$===!0,J=q.dataReady;let Ne=m(s,G);ze(t.TEXTURE_CUBE_MAP,s);let xe;if(s.isDepthTexture){if(fe=o(s.format===e.DepthStencilFormat,s.type),Ce)if(ue)n.texStorage2D(t.TEXTURE_CUBE_MAP,1,fe,G.width,G.height);else for(let pe=0;pe<6;pe++)n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,fe,G.width,G.height,0,Q,ne,null)}else if(ae){ue&&Ce&&n.texStorage2D(t.TEXTURE_CUBE_MAP,Ne,fe,G.width,G.height);for(let pe=0;pe<6;pe++){xe=_[pe].mipmaps;for(let Ie=0;Ie<xe.length;Ie++){const Je=xe[Ie];s.format!==e.RGBAFormat?Q!==null?ue?J&&n.compressedTexSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie,0,0,Je.width,Je.height,Q,Je.data):n.compressedTexImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie,fe,Je.width,Je.height,0,Je.data):(0,e.warn)("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ue?J&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie,0,0,Je.width,Je.height,Q,ne,Je.data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie,fe,Je.width,Je.height,0,Q,ne,Je.data)}}}else{if(xe=s.mipmaps,ue&&Ce){xe.length>0&&Ne++;const pe=we(_[0]);n.texStorage2D(t.TEXTURE_CUBE_MAP,Ne,fe,pe.width,pe.height)}for(let pe=0;pe<6;pe++)if(ge){ue?J&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,0,0,_[pe].width,_[pe].height,Q,ne,_[pe].data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,fe,_[pe].width,_[pe].height,0,Q,ne,_[pe].data);for(let Ie=0;Ie<xe.length;Ie++){const gt=xe[Ie].image[pe].image;ue?J&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie+1,0,0,gt.width,gt.height,Q,ne,gt.data):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie+1,fe,gt.width,gt.height,0,Q,ne,gt.data)}}else{ue?J&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,0,0,Q,ne,_[pe]):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,0,fe,Q,ne,_[pe]);for(let Ie=0;Ie<xe.length;Ie++){const Je=xe[Ie];ue?J&&n.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie+1,0,0,Q,ne,Je.image[pe]):n.texImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+pe,Ie+1,fe,Q,ne,Je.image[pe])}}}y(s)&&s.mipmapsAutoUpdate===!0&&C(t.TEXTURE_CUBE_MAP),re.__version=q.version,s.onUpdate&&s.onUpdate(s)}p.__version=s.version}function Ke(p,s,L,$,q,re){const se=c.convert(L.format,L.colorSpace),W=c.convert(L.type),k=g(L.internalFormat,se,W,L.normalized,L.colorSpace),ae=a.get(s),ge=a.get(L);if(ge.__renderTarget=s,!ae.__hasExternalTextures){const _=Math.max(1,s.width>>re),G=Math.max(1,s.height>>re);q===t.TEXTURE_3D||q===t.TEXTURE_2D_ARRAY?n.texImage3D(q,re,k,_,G,s.depth,0,se,W,null):n.texImage2D(q,re,k,_,G,0,se,W,null)}n.bindFramebuffer(t.FRAMEBUFFER,p),oe(s)?x.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,$,q,ge.__webglTexture,0,Ze(s)):(q===t.TEXTURE_2D||q>=t.TEXTURE_CUBE_MAP_POSITIVE_X&&q<=t.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&t.framebufferTexture2D(t.FRAMEBUFFER,$,q,ge.__webglTexture,re),n.bindFramebuffer(t.FRAMEBUFFER,null)}function _t(p,s,L){if(t.bindRenderbuffer(t.RENDERBUFFER,p),s.depthBuffer){const $=s.depthTexture,q=$&&$.isDepthTexture?$.type:null,re=o(s.stencilBuffer,q),se=s.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT;oe(s)?x.renderbufferStorageMultisampleEXT(t.RENDERBUFFER,Ze(s),re,s.width,s.height):L?t.renderbufferStorageMultisample(t.RENDERBUFFER,Ze(s),re,s.width,s.height):t.renderbufferStorage(t.RENDERBUFFER,re,s.width,s.height),t.framebufferRenderbuffer(t.FRAMEBUFFER,se,t.RENDERBUFFER,p)}else{const $=s.textures;for(let q=0;q<$.length;q++){const re=$[q],se=c.convert(re.format,re.colorSpace),W=c.convert(re.type),k=g(re.internalFormat,se,W,re.normalized,re.colorSpace);oe(s)?x.renderbufferStorageMultisampleEXT(t.RENDERBUFFER,Ze(s),k,s.width,s.height):L?t.renderbufferStorageMultisample(t.RENDERBUFFER,Ze(s),k,s.width,s.height):t.renderbufferStorage(t.RENDERBUFFER,k,s.width,s.height)}}t.bindRenderbuffer(t.RENDERBUFFER,null)}function at(p,s,L){const $=s.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(t.FRAMEBUFFER,p),!(s.depthTexture&&s.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");const q=a.get(s.depthTexture);q.__renderTarget=s;const re=$?s.depthTexture.image[0]:s.depthTexture.image;(!q.__webglTexture||re.width!==s.width||re.height!==s.height)&&(re.width=s.width,re.height=s.height,s.depthTexture.needsUpdate=!0),$?_e(s.depthTexture,0):me(s.depthTexture,0);const se=q.__webglTexture,W=Ze(s),k=$?t.TEXTURE_CUBE_MAP_POSITIVE_X+L:t.TEXTURE_2D,ae=s.depthTexture.format===e.DepthStencilFormat?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT;if(s.depthTexture.format===e.DepthFormat)oe(s)?x.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,ae,k,se,0,W):t.framebufferTexture2D(t.FRAMEBUFFER,ae,k,se,0);else if(s.depthTexture.format===e.DepthStencilFormat)oe(s)?x.framebufferTexture2DMultisampleEXT(t.FRAMEBUFFER,ae,k,se,0,W):t.framebufferTexture2D(t.FRAMEBUFFER,ae,k,se,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function ft(p){const s=a.get(p),L=p.isWebGLCubeRenderTarget===!0;if(s.__boundDepthTexture!==p.depthTexture){const $=p.depthTexture;if(s.__depthDisposeCallback&&s.__depthDisposeCallback(),$){const q=()=>{delete s.__boundDepthTexture,delete s.__depthDisposeCallback,$.removeEventListener("dispose",q)};$.addEventListener("dispose",q),s.__depthDisposeCallback=q}s.__boundDepthTexture=$}if(p.depthTexture&&!s.__autoAllocateDepthBuffer)if(L)for(let $=0;$<6;$++)at(s.__webglFramebuffer[$],p,$);else p.texture.mipmaps.length>0?at(s.__webglFramebuffer[0],p,0):at(s.__webglFramebuffer,p,0);else if(L){s.__webglDepthbuffer=[];for(let $=0;$<6;$++)if(n.bindFramebuffer(t.FRAMEBUFFER,s.__webglFramebuffer[$]),s.__webglDepthbuffer[$]===void 0)s.__webglDepthbuffer[$]=t.createRenderbuffer(),_t(s.__webglDepthbuffer[$],p,!1);else{const q=p.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,re=s.__webglDepthbuffer[$];t.bindRenderbuffer(t.RENDERBUFFER,re),t.framebufferRenderbuffer(t.FRAMEBUFFER,q,t.RENDERBUFFER,re)}}else if(p.texture.mipmaps.length>0?n.bindFramebuffer(t.FRAMEBUFFER,s.__webglFramebuffer[0]):n.bindFramebuffer(t.FRAMEBUFFER,s.__webglFramebuffer),s.__webglDepthbuffer===void 0)s.__webglDepthbuffer=t.createRenderbuffer(),_t(s.__webglDepthbuffer,p,!1);else{const q=p.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,re=s.__webglDepthbuffer;t.bindRenderbuffer(t.RENDERBUFFER,re),t.framebufferRenderbuffer(t.FRAMEBUFFER,q,t.RENDERBUFFER,re)}n.bindFramebuffer(t.FRAMEBUFFER,null)}function ut(p,s,L){const $=a.get(p);s!==void 0&&Ke($.__webglFramebuffer,p,p.texture,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,0),L!==void 0&&ft(p)}function pt(p){const s=p.texture,L=a.get(p),$=a.get(s);p.addEventListener("dispose",Y),X(p);const q=p.textures,re=p.isWebGLCubeRenderTarget===!0,se=q.length>1;if(se||($.__webglTexture===void 0&&($.__webglTexture=t.createTexture()),$.__version=s.version,h.memory.textures++),re){L.__webglFramebuffer=[];for(let W=0;W<6;W++)if(s.mipmaps.length>0){L.__webglFramebuffer[W]=[];for(let k=0;k<s.mipmaps.length;k++)L.__webglFramebuffer[W][k]=t.createFramebuffer()}else L.__webglFramebuffer[W]=t.createFramebuffer()}else{if(s.mipmaps.length>0){L.__webglFramebuffer=[];for(let W=0;W<s.mipmaps.length;W++)L.__webglFramebuffer[W]=t.createFramebuffer()}else L.__webglFramebuffer=t.createFramebuffer();if(se)for(let W=0,k=q.length;W<k;W++){const ae=a.get(q[W]);ae.__webglTexture===void 0&&(ae.__webglTexture=t.createTexture(),h.memory.textures++)}if(p.samples>0&&oe(p)===!1){L.__webglMultisampledFramebuffer=t.createFramebuffer(),L.__webglColorRenderbuffer=[],n.bindFramebuffer(t.FRAMEBUFFER,L.__webglMultisampledFramebuffer);for(let W=0;W<q.length;W++){const k=q[W];L.__webglColorRenderbuffer[W]=t.createRenderbuffer(),t.bindRenderbuffer(t.RENDERBUFFER,L.__webglColorRenderbuffer[W]);const ae=c.convert(k.format,k.colorSpace),ge=c.convert(k.type),_=g(k.internalFormat,ae,ge,k.normalized,k.colorSpace,p.isXRRenderTarget===!0),G=Ze(p);t.renderbufferStorageMultisample(t.RENDERBUFFER,G,_,p.width,p.height),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+W,t.RENDERBUFFER,L.__webglColorRenderbuffer[W])}t.bindRenderbuffer(t.RENDERBUFFER,null),p.depthBuffer&&(L.__webglDepthRenderbuffer=t.createRenderbuffer(),_t(L.__webglDepthRenderbuffer,p,!0)),n.bindFramebuffer(t.FRAMEBUFFER,null)}}if(re){n.bindTexture(t.TEXTURE_CUBE_MAP,$.__webglTexture),ze(t.TEXTURE_CUBE_MAP,s);for(let W=0;W<6;W++)if(s.mipmaps.length>0)for(let k=0;k<s.mipmaps.length;k++)Ke(L.__webglFramebuffer[W][k],p,s,t.COLOR_ATTACHMENT0,t.TEXTURE_CUBE_MAP_POSITIVE_X+W,k);else Ke(L.__webglFramebuffer[W],p,s,t.COLOR_ATTACHMENT0,t.TEXTURE_CUBE_MAP_POSITIVE_X+W,0);y(s)?C(t.TEXTURE_CUBE_MAP):s.mipmaps.length>0&&t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAX_LEVEL,s.mipmaps.length-1),n.unbindTexture()}else if(se){for(let W=0,k=q.length;W<k;W++){const ae=q[W],ge=a.get(ae);let _=t.TEXTURE_2D;(p.isWebGL3DRenderTarget||p.isWebGLArrayRenderTarget)&&(_=p.isWebGL3DRenderTarget?t.TEXTURE_3D:t.TEXTURE_2D_ARRAY),n.bindTexture(_,ge.__webglTexture),ze(_,ae),Ke(L.__webglFramebuffer,p,ae,t.COLOR_ATTACHMENT0+W,_,0),y(ae)&&C(_)}n.unbindTexture()}else{let W=t.TEXTURE_2D;if((p.isWebGL3DRenderTarget||p.isWebGLArrayRenderTarget)&&(W=p.isWebGL3DRenderTarget?t.TEXTURE_3D:t.TEXTURE_2D_ARRAY),n.bindTexture(W,$.__webglTexture),ze(W,s),s.mipmaps.length>0)for(let k=0;k<s.mipmaps.length;k++)Ke(L.__webglFramebuffer[k],p,s,t.COLOR_ATTACHMENT0,W,k);else Ke(L.__webglFramebuffer,p,s,t.COLOR_ATTACHMENT0,W,0);y(s)?C(W):s.mipmaps.length>0&&t.texParameteri(W,t.TEXTURE_MAX_LEVEL,s.mipmaps.length-1),n.unbindTexture()}p.depthBuffer&&ft(p)}function E(p){const s=p.textures;for(let L=0,$=s.length;L<$;L++){const q=s[L];if(y(q)&&q.mipmapsAutoUpdate===!0){const re=D(p),se=a.get(q).__webglTexture;n.bindTexture(re,se),C(re),n.unbindTexture()}}}const ht=[];function Ye(p){if(p.samples>0){if(oe(p)===!1){const s=p.textures,L=p.width,$=p.height;let q=t.COLOR_BUFFER_BIT;const re=p.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT,se=a.get(p),W=s.length>1;if(W)for(let ae=0;ae<s.length;ae++)n.bindFramebuffer(t.FRAMEBUFFER,se.__webglMultisampledFramebuffer),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+ae,t.RENDERBUFFER,null),n.bindFramebuffer(t.FRAMEBUFFER,se.__webglFramebuffer),t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0+ae,t.TEXTURE_2D,null,0);n.bindFramebuffer(t.READ_FRAMEBUFFER,se.__webglMultisampledFramebuffer),p.texture.mipmaps.length>0?n.bindFramebuffer(t.DRAW_FRAMEBUFFER,se.__webglFramebuffer[0]):n.bindFramebuffer(t.DRAW_FRAMEBUFFER,se.__webglFramebuffer);for(let ae=0;ae<s.length;ae++){if(p.resolveDepthBuffer&&(p.depthBuffer&&(q|=t.DEPTH_BUFFER_BIT),p.stencilBuffer&&p.resolveStencilBuffer&&(q|=t.STENCIL_BUFFER_BIT)),W){t.framebufferRenderbuffer(t.READ_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,se.__webglColorRenderbuffer[ae]);const ge=a.get(s[ae]).__webglTexture;t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,ge,0)}t.blitFramebuffer(0,0,L,$,0,0,L,$,q,t.NEAREST),b===!0&&(ht.length=0,ht.push(t.COLOR_ATTACHMENT0+ae),p.depthBuffer&&p.storeMultisampledDepthBuffer===!1&&ht.push(re),t.invalidateFramebuffer(t.READ_FRAMEBUFFER,ht))}if(n.bindFramebuffer(t.READ_FRAMEBUFFER,null),n.bindFramebuffer(t.DRAW_FRAMEBUFFER,null),W)for(let ae=0;ae<s.length;ae++){n.bindFramebuffer(t.FRAMEBUFFER,se.__webglMultisampledFramebuffer),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+ae,t.RENDERBUFFER,se.__webglColorRenderbuffer[ae]);const ge=a.get(s[ae]).__webglTexture;n.bindFramebuffer(t.FRAMEBUFFER,se.__webglFramebuffer),t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0+ae,t.TEXTURE_2D,ge,0)}n.bindFramebuffer(t.DRAW_FRAMEBUFFER,se.__webglMultisampledFramebuffer)}else if(p.depthBuffer&&p.storeMultisampledDepthBuffer===!1&&b){const s=p.stencilBuffer?t.DEPTH_STENCIL_ATTACHMENT:t.DEPTH_ATTACHMENT;t.invalidateFramebuffer(t.DRAW_FRAMEBUFFER,[s])}}}function Ze(p){return Math.min(f.maxSamples,p.samples)}function oe(p){const s=a.get(p);return p.samples>0&&i.has("WEBGL_multisampled_render_to_texture")===!0&&s.__useRenderToTexture!==!1}function je(p){const s=h.render.frame;O.get(p)!==s&&(O.set(p,s),p.update())}function be(p,s){const L=p.colorSpace,$=p.format,q=p.type;return p.isCompressedTexture===!0||p.isVideoTexture===!0||L!==e.LinearSRGBColorSpace&&L!==e.NoColorSpace&&(e.ColorManagement.getTransfer(L)===e.SRGBTransfer?($!==e.RGBAFormat||q!==e.UnsignedByteType)&&(0,e.warn)("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):(0,e.error)("WebGLTextures: Unsupported texture color space:",L)),s}function we(p){return typeof HTMLImageElement<"u"&&p instanceof HTMLImageElement?(N.width=p.naturalWidth||p.width,N.height=p.naturalHeight||p.height):typeof VideoFrame<"u"&&p instanceof VideoFrame?(N.width=p.displayWidth,N.height=p.displayHeight):(N.width=p.width,N.height=p.height),N}this.allocateTextureUnit=Ve,this.resetTextureUnits=ie,this.getTextureUnits=Te,this.setTextureUnits=Re,this.setTexture2D=me,this.setTexture2DArray=Ee,this.setTexture3D=Le,this.setTextureCube=_e,this.rebindTextures=ut,this.setupRenderTarget=pt,this.updateRenderTargetMipmap=E,this.updateMultisampleRenderTarget=Ye,this.setupDepthRenderbuffer=ft,this.setupFrameBufferTexture=Ke,this.useMultisampledRTT=oe,this.dispose=ee}function qt(t,i){function n(a,f=e.NoColorSpace){let c;const h=e.ColorManagement.getTransfer(f);if(a===e.UnsignedByteType)return t.UNSIGNED_BYTE;if(a===e.UnsignedShort4444Type)return t.UNSIGNED_SHORT_4_4_4_4;if(a===e.UnsignedShort5551Type)return t.UNSIGNED_SHORT_5_5_5_1;if(a===e.UnsignedInt5999Type)return t.UNSIGNED_INT_5_9_9_9_REV;if(a===e.UnsignedInt101111Type)return t.UNSIGNED_INT_10F_11F_11F_REV;if(a===e.ByteType)return t.BYTE;if(a===e.ShortType)return t.SHORT;if(a===e.UnsignedShortType)return t.UNSIGNED_SHORT;if(a===e.IntType)return t.INT;if(a===e.UnsignedIntType)return t.UNSIGNED_INT;if(a===e.FloatType)return t.FLOAT;if(a===e.HalfFloatType)return t.HALF_FLOAT;if(a===e.AlphaFormat)return t.ALPHA;if(a===e.RGBFormat)return t.RGB;if(a===e.RGBAFormat)return t.RGBA;if(a===e.DepthFormat)return t.DEPTH_COMPONENT;if(a===e.DepthStencilFormat)return t.DEPTH_STENCIL;if(a===e.RedFormat)return t.RED;if(a===e.RedIntegerFormat)return t.RED_INTEGER;if(a===e.RGFormat)return t.RG;if(a===e.RGIntegerFormat)return t.RG_INTEGER;if(a===e.RGBAIntegerFormat)return t.RGBA_INTEGER;if(a===e.RGB_S3TC_DXT1_Format||a===e.RGBA_S3TC_DXT1_Format||a===e.RGBA_S3TC_DXT3_Format||a===e.RGBA_S3TC_DXT5_Format)if(h===e.SRGBTransfer)if(c=i.get("WEBGL_compressed_texture_s3tc_srgb"),c!==null){if(a===e.RGB_S3TC_DXT1_Format)return c.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(a===e.RGBA_S3TC_DXT1_Format)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(a===e.RGBA_S3TC_DXT3_Format)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(a===e.RGBA_S3TC_DXT5_Format)return c.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(c=i.get("WEBGL_compressed_texture_s3tc"),c!==null){if(a===e.RGB_S3TC_DXT1_Format)return c.COMPRESSED_RGB_S3TC_DXT1_EXT;if(a===e.RGBA_S3TC_DXT1_Format)return c.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(a===e.RGBA_S3TC_DXT3_Format)return c.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(a===e.RGBA_S3TC_DXT5_Format)return c.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(a===e.RGB_PVRTC_4BPPV1_Format||a===e.RGB_PVRTC_2BPPV1_Format||a===e.RGBA_PVRTC_4BPPV1_Format||a===e.RGBA_PVRTC_2BPPV1_Format)if(c=i.get("WEBGL_compressed_texture_pvrtc"),c!==null){if(a===e.RGB_PVRTC_4BPPV1_Format)return c.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(a===e.RGB_PVRTC_2BPPV1_Format)return c.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(a===e.RGBA_PVRTC_4BPPV1_Format)return c.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(a===e.RGBA_PVRTC_2BPPV1_Format)return c.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(a===e.RGB_ETC1_Format||a===e.RGB_ETC2_Format||a===e.RGBA_ETC2_EAC_Format||a===e.R11_EAC_Format||a===e.SIGNED_R11_EAC_Format||a===e.RG11_EAC_Format||a===e.SIGNED_RG11_EAC_Format)if(c=i.get("WEBGL_compressed_texture_etc"),c!==null){if(a===e.RGB_ETC1_Format||a===e.RGB_ETC2_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ETC2:c.COMPRESSED_RGB8_ETC2;if(a===e.RGBA_ETC2_EAC_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:c.COMPRESSED_RGBA8_ETC2_EAC;if(a===e.R11_EAC_Format)return c.COMPRESSED_R11_EAC;if(a===e.SIGNED_R11_EAC_Format)return c.COMPRESSED_SIGNED_R11_EAC;if(a===e.RG11_EAC_Format)return c.COMPRESSED_RG11_EAC;if(a===e.SIGNED_RG11_EAC_Format)return c.COMPRESSED_SIGNED_RG11_EAC}else return null;if(a===e.RGBA_ASTC_4x4_Format||a===e.RGBA_ASTC_5x4_Format||a===e.RGBA_ASTC_5x5_Format||a===e.RGBA_ASTC_6x5_Format||a===e.RGBA_ASTC_6x6_Format||a===e.RGBA_ASTC_8x5_Format||a===e.RGBA_ASTC_8x6_Format||a===e.RGBA_ASTC_8x8_Format||a===e.RGBA_ASTC_10x5_Format||a===e.RGBA_ASTC_10x6_Format||a===e.RGBA_ASTC_10x8_Format||a===e.RGBA_ASTC_10x10_Format||a===e.RGBA_ASTC_12x10_Format||a===e.RGBA_ASTC_12x12_Format)if(c=i.get("WEBGL_compressed_texture_astc"),c!==null){if(a===e.RGBA_ASTC_4x4_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:c.COMPRESSED_RGBA_ASTC_4x4_KHR;if(a===e.RGBA_ASTC_5x4_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:c.COMPRESSED_RGBA_ASTC_5x4_KHR;if(a===e.RGBA_ASTC_5x5_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:c.COMPRESSED_RGBA_ASTC_5x5_KHR;if(a===e.RGBA_ASTC_6x5_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:c.COMPRESSED_RGBA_ASTC_6x5_KHR;if(a===e.RGBA_ASTC_6x6_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:c.COMPRESSED_RGBA_ASTC_6x6_KHR;if(a===e.RGBA_ASTC_8x5_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:c.COMPRESSED_RGBA_ASTC_8x5_KHR;if(a===e.RGBA_ASTC_8x6_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:c.COMPRESSED_RGBA_ASTC_8x6_KHR;if(a===e.RGBA_ASTC_8x8_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:c.COMPRESSED_RGBA_ASTC_8x8_KHR;if(a===e.RGBA_ASTC_10x5_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:c.COMPRESSED_RGBA_ASTC_10x5_KHR;if(a===e.RGBA_ASTC_10x6_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:c.COMPRESSED_RGBA_ASTC_10x6_KHR;if(a===e.RGBA_ASTC_10x8_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:c.COMPRESSED_RGBA_ASTC_10x8_KHR;if(a===e.RGBA_ASTC_10x10_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:c.COMPRESSED_RGBA_ASTC_10x10_KHR;if(a===e.RGBA_ASTC_12x10_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:c.COMPRESSED_RGBA_ASTC_12x10_KHR;if(a===e.RGBA_ASTC_12x12_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:c.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(a===e.RGBA_BPTC_Format||a===e.RGB_BPTC_SIGNED_Format||a===e.RGB_BPTC_UNSIGNED_Format)if(c=i.get("EXT_texture_compression_bptc"),c!==null){if(a===e.RGBA_BPTC_Format)return h===e.SRGBTransfer?c.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:c.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(a===e.RGB_BPTC_SIGNED_Format)return c.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(a===e.RGB_BPTC_UNSIGNED_Format)return c.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(a===e.RED_RGTC1_Format||a===e.SIGNED_RED_RGTC1_Format||a===e.RED_GREEN_RGTC2_Format||a===e.SIGNED_RED_GREEN_RGTC2_Format)if(c=i.get("EXT_texture_compression_rgtc"),c!==null){if(a===e.RED_RGTC1_Format)return c.COMPRESSED_RED_RGTC1_EXT;if(a===e.SIGNED_RED_RGTC1_Format)return c.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(a===e.RED_GREEN_RGTC2_Format)return c.COMPRESSED_RED_GREEN_RGTC2_EXT;if(a===e.SIGNED_RED_GREEN_RGTC2_Format)return c.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return a===e.UnsignedInt248Type?t.UNSIGNED_INT_24_8:t[a]!==void 0?t[a]:null}return{convert:n}}const Os=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Bs=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class Gs{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(i,n){if(this.texture===null){const a=new e.ExternalTexture(i.texture);(i.depthNear!==n.depthNear||i.depthFar!==n.depthFar)&&(this.depthNear=i.depthNear,this.depthFar=i.depthFar),this.texture=a}}getMesh(i){if(this.texture!==null&&this.mesh===null){const n=i.cameras[0].viewport,a=new e.ShaderMaterial({vertexShader:Os,fragmentShader:Bs,uniforms:{depthColor:{value:this.texture},depthWidth:{value:n.z},depthHeight:{value:n.w}}});this.mesh=new e.Mesh(new e.PlaneGeometry(20,20),a)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class Hs extends e.EventDispatcher{constructor(i,n){super();const a=this;let f=null,c=1,h=null,x="local-floor",b=1,N=null,O=null,F=null,S=null,T=null,A=null;const H=typeof XRWebGLBinding<"u",u=new Gs,d={},M=n.getContextAttributes();let y=null,C=null;const D=[],g=[],o=new e.Vector2;let m=null,X=null;const R=new e.PerspectiveCamera;R.viewport=new e.Vector4;const B=new e.PerspectiveCamera;B.viewport=new e.Vector4;const Y=[R,B],w=new e.ArrayCamera;let z=null,ee=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(K){let me=D[K];return me===void 0&&(me=new e.WebXRController,D[K]=me),me.getTargetRaySpace()},this.getControllerGrip=function(K){let me=D[K];return me===void 0&&(me=new e.WebXRController,D[K]=me),me.getGripSpace()},this.getHand=function(K){let me=D[K];return me===void 0&&(me=new e.WebXRController,D[K]=me),me.getHandSpace()};function j(K){const me=g.indexOf(K.inputSource);if(me===-1)return;const Ee=D[me];Ee!==void 0&&(Ee.update(K.inputSource,K.frame,N||h),Ee.dispatchEvent({type:K.type,data:K.inputSource}))}function V(){f.removeEventListener("select",j),f.removeEventListener("selectstart",j),f.removeEventListener("selectend",j),f.removeEventListener("squeeze",j),f.removeEventListener("squeezestart",j),f.removeEventListener("squeezeend",j),f.removeEventListener("end",V),f.removeEventListener("inputsourceschange",te);for(let K=0;K<D.length;K++){const me=g[K];me!==null&&(g[K]=null,D[K].disconnect(me))}z=null,ee=null,u.reset();for(const K in d)delete d[K];if(i.setRenderTarget(y),T=null,S=null,F=null,f=null,C=null,Ve.stop(),a.isPresenting=!1,i.setPixelRatio(m),i.setSize(o.width,o.height,!1),X!==null){const K=X.camera;K.fov=X.fov,K.zoom=X.zoom,K.updateProjectionMatrix(),X=null}a.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(K){c=K,a.isPresenting===!0&&(0,e.warn)("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(K){x=K,a.isPresenting===!0&&(0,e.warn)("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return N||h},this.setReferenceSpace=function(K){N=K},this.getBaseLayer=function(){return S!==null?S:T},this.getBinding=function(){return F===null&&H&&(F=new XRWebGLBinding(f,n)),F},this.getFrame=function(){return A},this.getSession=function(){return f},this.setSession=async function(K){if(f=K,f!==null){if(y=i.getRenderTarget(),f.addEventListener("select",j),f.addEventListener("selectstart",j),f.addEventListener("selectend",j),f.addEventListener("squeeze",j),f.addEventListener("squeezestart",j),f.addEventListener("squeezeend",j),f.addEventListener("end",V),f.addEventListener("inputsourceschange",te),M.xrCompatible!==!0&&await n.makeXRCompatible(),m=i.getPixelRatio(),i.getSize(o),H&&"createProjectionLayer"in XRWebGLBinding.prototype){let Ee=null,Le=null,_e=null;M.depth&&(_e=M.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,Ee=M.stencil?e.DepthStencilFormat:e.DepthFormat,Le=M.stencil?e.UnsignedInt248Type:e.UnsignedIntType);const Fe={colorFormat:n.RGBA8,depthFormat:_e,scaleFactor:c};F=this.getBinding(),S=F.createProjectionLayer(Fe),f.updateRenderState({layers:[S]}),i.setPixelRatio(1),i.setSize(S.textureWidth,S.textureHeight,!1),C=new e.WebGLRenderTarget(S.textureWidth,S.textureHeight,{format:e.RGBAFormat,type:e.UnsignedByteType,depthTexture:new e.DepthTexture(S.textureWidth,S.textureHeight,Le,void 0,void 0,void 0,void 0,void 0,void 0,Ee),stencilBuffer:M.stencil,colorSpace:i.outputColorSpace,samples:M.antialias?4:0,resolveDepthBuffer:S.ignoreDepthValues===!1,resolveStencilBuffer:S.ignoreDepthValues===!1,storeMultisampledDepthBuffer:S.ignoreDepthValues===!1,storeMultisampledStencilBuffer:S.ignoreDepthValues===!1})}else{const Ee={antialias:M.antialias,alpha:!0,depth:M.depth,stencil:M.stencil,framebufferScaleFactor:c};T=new XRWebGLLayer(f,n,Ee),f.updateRenderState({baseLayer:T}),i.setPixelRatio(1),i.setSize(T.framebufferWidth,T.framebufferHeight,!1),C=new e.WebGLRenderTarget(T.framebufferWidth,T.framebufferHeight,{format:e.RGBAFormat,type:e.UnsignedByteType,colorSpace:i.outputColorSpace,stencilBuffer:M.stencil,resolveDepthBuffer:T.ignoreDepthValues===!1,resolveStencilBuffer:T.ignoreDepthValues===!1,storeMultisampledDepthBuffer:T.ignoreDepthValues===!1,storeMultisampledStencilBuffer:T.ignoreDepthValues===!1})}C.isXRRenderTarget=!0,this.setFoveation(b),N=null,h=await f.requestReferenceSpace(x),Ve.setContext(f),Ve.start(),a.isPresenting=!0,a.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(f!==null)return f.environmentBlendMode},this.getDepthTexture=function(){return u.getDepthTexture()};function te(K){for(let me=0;me<K.removed.length;me++){const Ee=K.removed[me],Le=g.indexOf(Ee);Le>=0&&(g[Le]=null,D[Le].disconnect(Ee))}for(let me=0;me<K.added.length;me++){const Ee=K.added[me];let Le=g.indexOf(Ee);if(Le===-1){for(let Fe=0;Fe<D.length;Fe++)if(Fe>=g.length){g.push(Ee),Le=Fe;break}else if(g[Fe]===null){g[Fe]=Ee,Le=Fe;break}if(Le===-1)break}const _e=D[Le];_e&&_e.connect(Ee)}}function Z(K,me){me===null?K.matrixWorld.copy(K.matrix):K.matrixWorld.multiplyMatrices(me.matrixWorld,K.matrix),K.matrixWorldInverse.copy(K.matrixWorld).invert()}this.updateCamera=function(K){if(f===null)return;let me=K.near,Ee=K.far;u.texture!==null&&(u.depthNear>0&&(me=u.depthNear),u.depthFar>0&&(Ee=u.depthFar)),w.near=B.near=R.near=me,w.far=B.far=R.far=Ee,(z!==w.near||ee!==w.far)&&(f.updateRenderState({depthNear:w.near,depthFar:w.far}),z=w.near,ee=w.far),w.layers.mask=K.layers.mask|6,R.layers.mask=w.layers.mask&-5,B.layers.mask=w.layers.mask&-3;const Le=K.parent,_e=w.cameras;Z(w,Le);for(let Fe=0;Fe<_e.length;Fe++)Z(_e[Fe],Le);w.projectionMatrix.copy(R.projectionMatrix),w.projectionMatrixInverse.copy(R.projectionMatrixInverse),X===null&&K.isPerspectiveCamera&&(X={camera:K,fov:K.fov,zoom:K.zoom}),ie(K,w,Le)};function ie(K,me,Ee){Ee===null?K.matrix.copy(me.matrixWorld):(K.matrix.copy(Ee.matrixWorld),K.matrix.invert(),K.matrix.multiply(me.matrixWorld)),K.matrix.decompose(K.position,K.quaternion,K.scale),K.updateMatrixWorld(!0),K.projectionMatrix.copy(me.projectionMatrix),K.projectionMatrixInverse.copy(me.projectionMatrixInverse),K.isPerspectiveCamera&&(K.fov=e.RAD2DEG*2*Math.atan(1/K.projectionMatrix.elements[5]),K.zoom=1)}this.getCamera=function(){return w},this.getFoveation=function(){if(!(S===null&&T===null))return b},this.setFoveation=function(K){b=K,S!==null&&(S.fixedFoveation=K),T!==null&&T.fixedFoveation!==void 0&&(T.fixedFoveation=K)},this.hasDepthSensing=function(){return u.texture!==null},this.getDepthSensingMesh=function(){return u.getMesh(w)},this.getCameraTexture=function(K){return d[K]};let Te=null;function Re(K,me){if(O=me.getViewerPose(N||h),A=me,O!==null){const Ee=O.views;T!==null&&(i.setRenderTargetFramebuffer(C,T.framebuffer),i.setRenderTarget(C));let Le=!1;Ee.length!==w.cameras.length&&(w.cameras.length=0,Le=!0);for(let De=0;De<Ee.length;De++){const ze=Ee[De];let qe=null;if(T!==null)qe=T.getViewport(ze);else{const rt=F.getViewSubImage(S,ze);qe=rt.viewport,De===0&&(i.setRenderTargetTextures(C,rt.colorTexture,rt.depthStencilTexture),i.setRenderTarget(C))}let Oe=Y[De];Oe===void 0&&(Oe=new e.PerspectiveCamera,Oe.layers.enable(De),Oe.viewport=new e.Vector4,Y[De]=Oe),Oe.matrix.fromArray(ze.transform.matrix),Oe.matrix.decompose(Oe.position,Oe.quaternion,Oe.scale),Oe.projectionMatrix.fromArray(ze.projectionMatrix),Oe.projectionMatrixInverse.copy(Oe.projectionMatrix).invert(),Oe.viewport.set(qe.x,qe.y,qe.width,qe.height),De===0&&(w.matrix.copy(Oe.matrix),w.matrix.decompose(w.position,w.quaternion,w.scale)),Le===!0&&w.cameras.push(Oe)}const _e=f.enabledFeatures;if(_e&&_e.includes("depth-sensing")&&f.depthUsage=="gpu-optimized"&&H){F=a.getBinding();const De=F.getDepthInformation(Ee[0]);De&&De.isValid&&De.texture&&u.init(De,f.renderState)}if(_e&&_e.includes("camera-access")&&H){i.state.unbindTexture(),F=a.getBinding();for(let De=0;De<Ee.length;De++){const ze=Ee[De].camera;if(ze){let qe=d[ze];qe||(qe=new e.ExternalTexture,d[ze]=qe);const Oe=F.getCameraImage(ze);qe.sourceTexture=Oe}}}}for(let Ee=0;Ee<D.length;Ee++){const Le=g[Ee],_e=D[Ee];Le!==null&&_e!==void 0&&_e.update(Le,me,N||h)}Te&&Te(K,me),me.detectedPlanes&&a.dispatchEvent({type:"planesdetected",data:me}),A=null}const Ve=new an;Ve.setAnimationLoop(Re),this.setAnimationLoop=function(K){Te=K},this.dispose=function(){}}}const Vs=new e.Matrix4,On=new e.Matrix3;On.set(-1,0,0,0,1,0,0,0,1);function Ws(t,i){function n(u,d){u.matrixAutoUpdate===!0&&u.updateMatrix(),d.value.copy(u.matrix)}function a(u,d){d.color.getRGB(u.fogColor.value,(0,e.getUnlitUniformColorSpace)(t)),d.isFog?(u.fogNear.value=d.near,u.fogFar.value=d.far):d.isFogExp2&&(u.fogDensity.value=d.density)}function f(u,d,M,y,C){d.isNodeMaterial?d.uniformsNeedUpdate=!1:d.isMeshBasicMaterial?c(u,d):d.isMeshLambertMaterial?(c(u,d),d.envMap&&(u.envMapIntensity.value=d.envMapIntensity)):d.isMeshToonMaterial?(c(u,d),F(u,d)):d.isMeshPhongMaterial?(c(u,d),O(u,d),d.envMap&&(u.envMapIntensity.value=d.envMapIntensity)):d.isMeshStandardMaterial?(c(u,d),S(u,d),d.isMeshPhysicalMaterial&&T(u,d,C)):d.isMeshMatcapMaterial?(c(u,d),A(u,d)):d.isMeshDepthMaterial?c(u,d):d.isMeshDistanceMaterial?(c(u,d),H(u,d)):d.isMeshNormalMaterial?c(u,d):d.isLineBasicMaterial?(h(u,d),d.isLineDashedMaterial&&x(u,d)):d.isPointsMaterial?b(u,d,M,y):d.isSpriteMaterial?N(u,d):d.isShadowMaterial?(u.color.value.copy(d.color),u.opacity.value=d.opacity):d.isShaderMaterial&&(d.uniformsNeedUpdate=!1)}function c(u,d){u.opacity.value=d.opacity,d.color&&u.diffuse.value.copy(d.color),d.emissive&&u.emissive.value.copy(d.emissive).multiplyScalar(d.emissiveIntensity),d.map&&(u.map.value=d.map,n(d.map,u.mapTransform)),d.alphaMap&&(u.alphaMap.value=d.alphaMap,n(d.alphaMap,u.alphaMapTransform)),d.bumpMap&&(u.bumpMap.value=d.bumpMap,n(d.bumpMap,u.bumpMapTransform),u.bumpScale.value=d.bumpScale,d.side===e.BackSide&&(u.bumpScale.value*=-1)),d.normalMap&&(u.normalMap.value=d.normalMap,n(d.normalMap,u.normalMapTransform),u.normalScale.value.copy(d.normalScale),d.side===e.BackSide&&u.normalScale.value.negate()),d.displacementMap&&(u.displacementMap.value=d.displacementMap,n(d.displacementMap,u.displacementMapTransform),u.displacementScale.value=d.displacementScale,u.displacementBias.value=d.displacementBias),d.emissiveMap&&(u.emissiveMap.value=d.emissiveMap,n(d.emissiveMap,u.emissiveMapTransform)),d.specularMap&&(u.specularMap.value=d.specularMap,n(d.specularMap,u.specularMapTransform)),d.alphaTest>0&&(u.alphaTest.value=d.alphaTest);const M=i.get(d),y=M.envMap,C=M.envMapRotation;y&&(u.envMap.value=y,u.envMapRotation.value.setFromMatrix4(Vs.makeRotationFromEuler(C)).transpose(),y.isCubeTexture&&y.isRenderTargetTexture===!1&&u.envMapRotation.value.premultiply(On),u.reflectivity.value=d.reflectivity,u.ior.value=d.ior,u.refractionRatio.value=d.refractionRatio),d.lightMap&&(u.lightMap.value=d.lightMap,u.lightMapIntensity.value=d.lightMapIntensity,n(d.lightMap,u.lightMapTransform)),d.aoMap&&(u.aoMap.value=d.aoMap,u.aoMapIntensity.value=d.aoMapIntensity,n(d.aoMap,u.aoMapTransform))}function h(u,d){u.diffuse.value.copy(d.color),u.opacity.value=d.opacity,d.map&&(u.map.value=d.map,n(d.map,u.mapTransform))}function x(u,d){u.dashSize.value=d.dashSize,u.totalSize.value=d.dashSize+d.gapSize,u.scale.value=d.scale}function b(u,d,M,y){u.diffuse.value.copy(d.color),u.opacity.value=d.opacity,u.size.value=d.size*M,u.scale.value=y*.5,d.map&&(u.map.value=d.map,n(d.map,u.uvTransform)),d.alphaMap&&(u.alphaMap.value=d.alphaMap,n(d.alphaMap,u.alphaMapTransform)),d.alphaTest>0&&(u.alphaTest.value=d.alphaTest)}function N(u,d){u.diffuse.value.copy(d.color),u.opacity.value=d.opacity,u.rotation.value=d.rotation,d.map&&(u.map.value=d.map,n(d.map,u.mapTransform)),d.alphaMap&&(u.alphaMap.value=d.alphaMap,n(d.alphaMap,u.alphaMapTransform)),d.alphaTest>0&&(u.alphaTest.value=d.alphaTest)}function O(u,d){u.specular.value.copy(d.specular),u.shininess.value=Math.max(d.shininess,1e-4)}function F(u,d){d.gradientMap&&(u.gradientMap.value=d.gradientMap)}function S(u,d){u.metalness.value=d.metalness,d.metalnessMap&&(u.metalnessMap.value=d.metalnessMap,n(d.metalnessMap,u.metalnessMapTransform)),u.roughness.value=d.roughness,d.roughnessMap&&(u.roughnessMap.value=d.roughnessMap,n(d.roughnessMap,u.roughnessMapTransform)),d.envMap&&(u.envMapIntensity.value=d.envMapIntensity)}function T(u,d,M){u.ior.value=d.ior,d.diffuseRoughness>0&&(u.diffuseRoughness.value=d.diffuseRoughness,d.diffuseRoughnessMap&&(u.diffuseRoughnessMap.value=d.diffuseRoughnessMap,n(d.diffuseRoughnessMap,u.diffuseRoughnessMapTransform))),d.sheen>0&&(u.sheenColor.value.copy(d.sheenColor).multiplyScalar(d.sheen),u.sheenRoughness.value=d.sheenRoughness,d.sheenColorMap&&(u.sheenColorMap.value=d.sheenColorMap,n(d.sheenColorMap,u.sheenColorMapTransform)),d.sheenRoughnessMap&&(u.sheenRoughnessMap.value=d.sheenRoughnessMap,n(d.sheenRoughnessMap,u.sheenRoughnessMapTransform))),d.clearcoat>0&&(u.clearcoat.value=d.clearcoat,u.clearcoatRoughness.value=d.clearcoatRoughness,d.clearcoatMap&&(u.clearcoatMap.value=d.clearcoatMap,n(d.clearcoatMap,u.clearcoatMapTransform)),d.clearcoatRoughnessMap&&(u.clearcoatRoughnessMap.value=d.clearcoatRoughnessMap,n(d.clearcoatRoughnessMap,u.clearcoatRoughnessMapTransform)),d.clearcoatNormalMap&&(u.clearcoatNormalMap.value=d.clearcoatNormalMap,n(d.clearcoatNormalMap,u.clearcoatNormalMapTransform),u.clearcoatNormalScale.value.copy(d.clearcoatNormalScale),d.side===e.BackSide&&u.clearcoatNormalScale.value.negate())),d.dispersion>0&&(u.dispersion.value=d.dispersion),d.retroreflectivity>0&&(u.retroreflectivity.value=d.retroreflectivity),d.iridescence>0&&(u.iridescence.value=d.iridescence,u.iridescenceIOR.value=d.iridescenceIOR,u.iridescenceThicknessMinimum.value=d.iridescenceThicknessMinimum,u.iridescenceThicknessMaximum.value=d.iridescenceThicknessMaximum,d.iridescenceMap&&(u.iridescenceMap.value=d.iridescenceMap,n(d.iridescenceMap,u.iridescenceMapTransform)),d.iridescenceThicknessMap&&(u.iridescenceThicknessMap.value=d.iridescenceThicknessMap,n(d.iridescenceThicknessMap,u.iridescenceThicknessMapTransform))),d.transmission>0&&(u.transmission.value=d.transmission,u.transmissionSamplerMap.value=M.texture,u.transmissionSamplerSize.value.set(M.width,M.height),d.transmissionMap&&(u.transmissionMap.value=d.transmissionMap,n(d.transmissionMap,u.transmissionMapTransform)),u.thickness.value=d.thickness,d.thicknessMap&&(u.thicknessMap.value=d.thicknessMap,n(d.thicknessMap,u.thicknessMapTransform)),u.attenuationDistance.value=d.attenuationDistance,u.attenuationColor.value.copy(d.attenuationColor)),d.anisotropy>0&&(u.anisotropyVector.value.set(d.anisotropy*Math.cos(d.anisotropyRotation),d.anisotropy*Math.sin(d.anisotropyRotation)),d.anisotropyMap&&(u.anisotropyMap.value=d.anisotropyMap,n(d.anisotropyMap,u.anisotropyMapTransform))),u.specularIntensity.value=d.specularIntensity,u.specularColor.value.copy(d.specularColor),d.specularColorMap&&(u.specularColorMap.value=d.specularColorMap,n(d.specularColorMap,u.specularColorMapTransform)),d.specularIntensityMap&&(u.specularIntensityMap.value=d.specularIntensityMap,n(d.specularIntensityMap,u.specularIntensityMapTransform))}function A(u,d){d.matcap&&(u.matcap.value=d.matcap)}function H(u,d){const M=i.get(d).light;u.referencePosition.value.setFromMatrixPosition(M.matrixWorld),u.nearDistance.value=M.shadow.camera.near,u.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:a,refreshMaterialUniforms:f}}function ks(t,i,n,a){let f={},c={};function h(M,y){const C=y.program;a.uniformBlockBinding(M,C,f[M.id])}function x(M,y){let C=f[M.id];C===void 0&&(A(M),C=b(M),f[M.id]=C,M.addEventListener("dispose",u));const D=y.program;a.updateUBOMapping(M,D);const g=i.render.frame;c[M.id]!==g&&(N(M),c[M.id]=g)}function b(M){const y=t.createBuffer(),C=M.__size,D=M.usage;return t.bindBuffer(t.UNIFORM_BUFFER,y),t.bufferData(t.UNIFORM_BUFFER,C,D),t.bindBuffer(t.UNIFORM_BUFFER,null),y}function N(M){const y=f[M.id],C=M.uniforms,D=M.__cache;t.bindBuffer(t.UNIFORM_BUFFER,y);for(let g=0,o=C.length;g<o;g++){const m=C[g];if(Array.isArray(m))for(let X=0,R=m.length;X<R;X++)O(m[X],g,X,D);else O(m,g,0,D)}t.bindBuffer(t.UNIFORM_BUFFER,null)}function O(M,y,C,D){if(S(M,y,C,D)===!0){const g=M.__offset,o=M.value;if(Array.isArray(o)){let m=0;for(let X=0;X<o.length;X++){const R=o[X],B=H(R,!0);F(R,M.__data,m),m+=B.storage/Float32Array.BYTES_PER_ELEMENT}}else F(o,M.__data,0);t.bufferSubData(t.UNIFORM_BUFFER,g,M.__data)}}function F(M,y,C){typeof M=="number"||typeof M=="boolean"?y[C]=M:M.isMatrix3?(y[C]=M.elements[0],y[C+1]=M.elements[1],y[C+2]=M.elements[2],y[C+3]=0,y[C+4]=M.elements[3],y[C+5]=M.elements[4],y[C+6]=M.elements[5],y[C+7]=0,y[C+8]=M.elements[6],y[C+9]=M.elements[7],y[C+10]=M.elements[8],y[C+11]=0):ArrayBuffer.isView(M)?y.set(M.subarray(0,y.length-C),C):M.toArray(y,C)}function S(M,y,C,D){const g=M.value,o=y+"_"+C;if(Array.isArray(g)){D[o]===void 0&&(D[o]=[]);const m=D[o];let X=!1;for(let R=0;R<g.length;R++)T(g[R],m,R)===!0&&(X=!0);return X}return T(g,D,o)}function T(M,y,C){if(y[C]===void 0)return typeof M=="number"||typeof M=="boolean"?y[C]=M:ArrayBuffer.isView(M)?y[C]=M.slice():y[C]=M.clone(),!0;{const D=y[C];if(typeof M=="number"||typeof M=="boolean"){if(D!==M)return y[C]=M,!0}else{if(ArrayBuffer.isView(M))return!0;if(D.equals(M)===!1)return D.copy(M),!0}}return!1}function A(M){const y=M.uniforms;let C=0;const D=16;for(let o=0,m=y.length;o<m;o++){const X=Array.isArray(y[o])?y[o]:[y[o]];for(let R=0,B=X.length;R<B;R++){const Y=X[R],w=Array.isArray(Y.value)?Y.value:[Y.value],z=Array.isArray(y[o])||Array.isArray(Y.value);let ee=C;for(let V=0,te=w.length;V<te;V++){const Z=w[V],ie=H(Z,z),Te=C%D,Re=Te%ie.boundary,Ve=Te+Re;C+=Re,Ve!==0&&D-Ve<ie.storage&&(C+=D-Ve),V===0&&(ee=C),C+=ie.storage}const j=Y.type==="int"?Int32Array:Y.type==="uint"?Uint32Array:Float32Array;Y.__data=new j((C-ee)/Float32Array.BYTES_PER_ELEMENT),Y.__offset=ee}}const g=C%D;return g>0&&(C+=D-g),M.__size=C,M.__cache={},this}function H(M,y){const C={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(C.boundary=4,C.storage=4):M.isVector2?(C.boundary=8,C.storage=8):M.isVector3||M.isColor?(C.boundary=16,C.storage=12):M.isVector4?(C.boundary=16,C.storage=16):M.isMatrix3?(C.boundary=16,C.storage=48):M.isMatrix4?(C.boundary=16,C.storage=64):M.isTexture?(0,e.warn)("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(M)?(C.boundary=16,C.storage=M.byteLength):(0,e.warn)("WebGLRenderer: Unsupported uniform value type.",M),y===!0&&(C.boundary=16,C.storage=Math.ceil(C.storage/16)*16),C}function u(M){const y=M.target;y.removeEventListener("dispose",u),t.deleteBuffer(f[y.id]),delete f[y.id],delete c[y.id]}function d(){for(const M in f)t.deleteBuffer(f[M]);f={},c={}}return{bind:h,update:x,dispose:d}}const zs=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let Et=null;function Xs(){return Et===null&&(Et=new e.DataTexture(zs,16,16,e.RGFormat,e.HalfFloatType),Et.name="DFG_LUT",Et.minFilter=e.LinearFilter,Et.magFilter=e.LinearFilter,Et.wrapS=e.ClampToEdgeWrapping,Et.wrapT=e.ClampToEdgeWrapping,Et.generateMipmaps=!1,Et.needsUpdate=!0),Et}class Bn{constructor(i={}){const{canvas:n=(0,e.createCanvasElement)(),context:a=null,depth:f=!0,stencil:c=!1,alpha:h=!1,antialias:x=!1,premultipliedAlpha:b=!0,preserveDrawingBuffer:N=!1,powerPreference:O="default",failIfMajorPerformanceCaveat:F=!1,reversedDepthBuffer:S=!1,outputBufferType:T=e.UnsignedByteType}=i;this.isWebGLRenderer=!0;let A;if(a!==null){if(typeof WebGLRenderingContext<"u"&&a instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");A=a.getContextAttributes().alpha}else A=h;const H=T,u=new Set([e.RGBAIntegerFormat,e.RGIntegerFormat,e.RedIntegerFormat]),d=new Set([e.UnsignedByteType,e.UnsignedIntType,e.UnsignedShortType,e.UnsignedInt248Type,e.UnsignedShort4444Type,e.UnsignedShort5551Type]),M=new Uint32Array(4),y=new Int32Array(4),C={textures:[],min:[],max:[],resolution:[],intensity:[]};let D=null,g=null;const o=[],m=[];let X=null;this.domElement=n,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=e.NoToneMapping,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const R=this;let B=!1,Y=null,w=null,z=null,ee=null;this._outputColorSpace=e.SRGBColorSpace;let j=0,V=0,te=null,Z=-1,ie=null;const Te=new e.Vector4,Re=new e.Vector4;let Ve=null;const K=new e.Color(0);let me=0,Ee=n.width,Le=n.height,_e=1,Fe=null,ct=null;const De=new e.Vector4(0,0,Ee,Le),ze=new e.Vector4(0,0,Ee,Le);let qe=!1;const Oe=new e.Frustum,rt=new e.FrustumArray;let $e=!1,dt=!1;const Ke=new e.Matrix4,_t=new e.Vector3,at=new e.Vector4,ft={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let ut=!1;function pt(){return te===null?_e:1}let E=a;function ht(l,v){return n.getContext(l,v)}let Ye,Ze,oe,je,be,we,p,s,L,$,q,re,se,W,k,ae,ge,_,G,Q,ne,fe,ue;try{const l={alpha:!0,depth:f,stencil:c,antialias:x,premultipliedAlpha:b,preserveDrawingBuffer:N,powerPreference:O,failIfMajorPerformanceCaveat:F};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${e.REVISION}`),n.addEventListener("webglcontextlost",Ne,!1),n.addEventListener("webglcontextrestored",xe,!1),n.addEventListener("webglcontextcreationerror",pe,!1),E===null){const v="webgl2";if(E=ht(v,l),E===null)throw ht(v)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Ce()}catch(l){throw n.removeEventListener("webglcontextlost",Ne,!1),n.removeEventListener("webglcontextrestored",xe,!1),n.removeEventListener("webglcontextcreationerror",pe,!1),(0,e.error)("WebGLRenderer: "+l.message),l}function Ce(){Ye=new Za(E),Ye.init(),ne=new qt(E,Ye),Ze=new Ba(E,Ye,i,ne),oe=new ys(E,Ye),Ze.reversedDepthBuffer&&S&&oe.buffers.depth.setReversed(!0),w=E.createFramebuffer(),z=E.createFramebuffer(),ee=E.createFramebuffer(),je=new Ja(E),be=new Ms,we=new Fs(E,Ye,oe,be,Ze,ne,je),p=new Ya(R),s=new $n(E),fe=new Fa(E,s),L=new $a(E,s,je,fe),$=new eo(E,L,s,fe,je),_=new ja(E,Ze,we),k=new Ga(be),q=new Es(R,p,Ye,Ze,fe,k),re=new Ws(R,be),se=new Ts,W=new Ps(Ye),ge=new ya(R,p,oe,$,A,b),ae=new Is(R,$,Ze),ue=new ks(E,je,Ze,oe),G=new Oa(E,Ye,je),Q=new Qa(E,Ye,je),je.programs=q.programs,R.capabilities=Ze,R.extensions=Ye,R.properties=be,R.renderLists=se,R.shadowMap=ae,R.state=oe,R.info=je}H!==e.UnsignedByteType&&(X=new no(H,n.width,n.height,x,f,c));const J=new Hs(R,E);this.xr=J,this.getContext=function(){return E},this.getContextAttributes=function(){return E.getContextAttributes()},this.forceContextLoss=function(){const l=Ye.get("WEBGL_lose_context");l&&l.loseContext()},this.forceContextRestore=function(){const l=Ye.get("WEBGL_lose_context");l&&l.restoreContext()},this.getPixelRatio=function(){return _e},this.setPixelRatio=function(l){l===void 0||l===_e||(_e=l,this.setSize(Ee,Le,!1))},this.getSize=function(l){return l.set(Ee,Le)},this.setSize=function(l,v,I=!0){if(J.isPresenting){(0,e.warn)("WebGLRenderer: Can't change size while VR device is presenting.");return}Ee=l,Le=v,n.width=Math.floor(l*_e),n.height=Math.floor(v*_e),I===!0&&(n.style.width=l+"px",n.style.height=v+"px"),X!==null&&X.setSize(n.width,n.height),this.setViewport(0,0,l,v)},this.getDrawingBufferSize=function(l){return l.set(Ee*_e,Le*_e).floor()},this.setDrawingBufferSize=function(l,v,I){Ee=l,Le=v,_e=I,n.width=Math.floor(l*I),n.height=Math.floor(v*I),X!==null&&X.setSize(n.width,n.height),this.setViewport(0,0,l,v)},this.setEffects=function(l){if(H===e.UnsignedByteType){(0,e.error)("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(l){for(let v=0;v<l.length;v++)if(l[v].isOutputPass===!0){(0,e.warn)("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}X.setEffects(l||[])},this.getCurrentViewport=function(l){return l.copy(Te)},this.getViewport=function(l){return l.copy(De)},this.setViewport=function(l,v,I,P){l.isVector4?De.set(l.x,l.y,l.z,l.w):De.set(l,v,I,P),oe.viewport(Te.copy(De).multiplyScalar(pt()).round())},this.getScissor=function(l){return l.copy(ze)},this.setScissor=function(l,v,I,P){l.isVector4?ze.set(l.x,l.y,l.z,l.w):ze.set(l,v,I,P),oe.scissor(Re.copy(ze).multiplyScalar(pt()).round())},this.getScissorTest=function(){return qe},this.setScissorTest=function(l){oe.setScissorTest(qe=l)},this.setOpaqueSort=function(l){Fe=l},this.setTransparentSort=function(l){ct=l},this.getClearColor=function(l){return l.copy(ge.getClearColor())},this.setClearColor=function(){ge.setClearColor(...arguments)},this.getClearAlpha=function(){return ge.getClearAlpha()},this.setClearAlpha=function(){ge.setClearAlpha(...arguments)},this.clear=function(l=!0,v=!0,I=!0){let P=0;if(l){let U=!1;if(te!==null){const le=te.texture.format;U=u.has(le)}if(U){const le=te.texture.type,ve=d.has(le),ce=ge.getClearColor(),he=ge.getClearAlpha(),Ae=ce.r,Pe=ce.g,Be=ce.b;ve?(M[0]=Ae,M[1]=Pe,M[2]=Be,M[3]=he,E.clearBufferuiv(E.COLOR,0,M)):(y[0]=Ae,y[1]=Pe,y[2]=Be,y[3]=he,E.clearBufferiv(E.COLOR,0,y))}else P|=E.COLOR_BUFFER_BIT}v&&(P|=E.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),I&&(P|=E.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),P!==0&&E.clear(P)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(l){l.setRenderer(this),Y=l},this.dispose=function(){n.removeEventListener("webglcontextlost",Ne,!1),n.removeEventListener("webglcontextrestored",xe,!1),n.removeEventListener("webglcontextcreationerror",pe,!1),X!==null&&X.dispose(),ge.dispose(),se.dispose(),W.dispose(),we.dispose(),be.dispose(),p.dispose(),$.dispose(),L.dispose(),fe.dispose(),ue.dispose(),q.dispose(),J.dispose(),J.removeEventListener("sessionstart",Yt),J.removeEventListener("sessionend",Zt),xt.stop()};function Ne(l){l.preventDefault(),(0,e.log)("WebGLRenderer: Context Lost."),B=!0}function xe(){(0,e.log)("WebGLRenderer: Context Restored."),B=!1;const l=je.autoReset,v=ae.enabled,I=ae.autoUpdate,P=ae.needsUpdate,U=ae.type;Ce(),je.autoReset=l,ae.enabled=v,ae.autoUpdate=I,ae.needsUpdate=P,ae.type=U}function pe(l){(0,e.error)("WebGLRenderer: A WebGL context could not be created. Reason: ",l.statusMessage)}function Ie(l){const v=l.target;v.removeEventListener("dispose",Ie),Je(v)}function Je(l){gt(l),be.remove(l)}function gt(l){const v=be.get(l).programs;v!==void 0&&(v.forEach(function(I){q.releaseProgram(I)}),(l.isShaderMaterial||l.isNodeMaterial)&&q.releaseShaderCache(l))}this.renderBufferDirect=function(l,v,I,P,U,le){v===null&&(v=ft);const ve=U.isMesh&&U.matrixWorld.determinantAffine()<0,ce=Vn(l,v,I,P,U);oe.setMaterial(P,ve);let he=I.index,Ae=1;if(P.wireframe===!0){if(he=L.getWireframeAttribute(I),he===void 0)return;Ae=2}const Pe=I.drawRange,Be=I.attributes.position;let Me=Pe.start*Ae,ye=(Pe.start+Pe.count)*Ae;le!==null&&(Me=Math.max(Me,le.start*Ae),ye=Math.min(ye,(le.start+le.count)*Ae)),he!==null?(Me=Math.max(Me,0),ye=Math.min(ye,he.count)):Be!=null&&(Me=Math.max(Me,0),ye=Math.min(ye,Be.count));const Qe=ye-Me;if(Qe<0||Qe===1/0)return;fe.setup(U,P,ce,I,he);let ke,We=G;if(he!==null&&(ke=s.get(he),We=Q,We.setIndex(ke)),U.isMesh)P.wireframe===!0?(oe.setLineWidth(P.wireframeLinewidth*pt()),We.setMode(E.LINES)):We.setMode(E.TRIANGLES);else if(U.isLine){let ot=P.linewidth;ot===void 0&&(ot=1),oe.setLineWidth(ot*pt()),U.isLineSegments?We.setMode(E.LINES):U.isLineLoop?We.setMode(E.LINE_LOOP):We.setMode(E.LINE_STRIP)}else U.isPoints?We.setMode(E.POINTS):U.isSprite&&We.setMode(E.TRIANGLES);if(U.isBatchedMesh)if(Ye.get("WEBGL_multi_draw"))We.renderMultiDraw(U._multiDrawStarts,U._multiDrawCounts,U._multiDrawCount);else{const ot=U._multiDrawStarts,Se=U._multiDrawCounts,lt=U._multiDrawCount,He=he?s.get(he).bytesPerElement:1,Tt=be.get(P).currentProgram.getUniforms();for(let st=0;st<lt;st++)Tt.setValue(E,"_gl_DrawID",st),We.render(ot[st]/He,Se[st])}else if(U.isInstancedMesh)We.renderInstances(Me,Qe,U.count);else if(I.isInstancedBufferGeometry){const ot=I._maxInstanceCount!==void 0?I._maxInstanceCount:1/0,Se=Math.min(I.instanceCount,ot);We.renderInstances(Me,Qe,Se)}else We.render(Me,Qe)};function Kt(l,v,I,P){Y!==null&&l.isNodeMaterial&&Y.setObject(P,l),$e===!0&&k.setState(l,I,!1),l.transparent===!0&&l.side===e.DoubleSide&&l.forceSinglePass===!1?(l.side=e.BackSide,l.needsUpdate=!0,Lt(l,v,P),l.side=e.FrontSide,l.needsUpdate=!0,Lt(l,v,P),l.side=e.DoubleSide):Lt(l,v,P)}this.compile=function(l,v,I=null){I===null&&(I=l),Y!==null&&Y.renderStart(l,v,I),g=W.get(I),g.init(v),m.push(g),I.traverseVisible(function(U){U.isLight&&U.layers.test(v.layers)&&(g.pushLight(U),U.castShadow&&g.pushShadow(U))}),l!==I&&l.traverseVisible(function(U){U.isLight&&U.layers.test(v.layers)&&(g.pushLight(U),U.castShadow&&g.pushShadow(U))}),g.setupLights(),Y!==null&&Y.updateLights(g.state.lightsArray),dt=this.localClippingEnabled,$e=k.init(this.clippingPlanes,dt),$e===!0&&k.setGlobalState(this.clippingPlanes,v),Y!==null&&ae.render(g.state.shadowsArray,I,v);const P=new Set;return l.traverse(function(U){if(!(U.isMesh||U.isPoints||U.isLine||U.isSprite))return;const le=U.material;if(le)if(Array.isArray(le))for(let ve=0;ve<le.length;ve++){const ce=le[ve];Kt(ce,I,v,U),P.add(ce)}else Kt(le,I,v,U),P.add(le)}),g=m.pop(),Y!==null&&Y.renderEnd(),P},this.compileAsync=function(l,v,I=null){const P=this.compile(l,v,I);return new Promise(U=>{function le(){if(P.forEach(function(ve){const he=be.get(ve).currentProgram;(he===void 0||he.isReady())&&P.delete(ve)}),P.size===0){U(l);return}setTimeout(le,10)}Ye.get("KHR_parallel_shader_compile")!==null?le():setTimeout(le,10)})};let Ht=null;function Gn(l){Ht&&Ht(l)}function Yt(){xt.stop()}function Zt(){xt.start()}const xt=new an;xt.setAnimationLoop(Gn),typeof self<"u"&&xt.setContext(self),this.setAnimationLoop=function(l){Ht=l,J.setAnimationLoop(l),l===null?xt.stop():xt.start()},J.addEventListener("sessionstart",Yt),J.addEventListener("sessionend",Zt),this.render=function(l,v){if(v!==void 0&&v.isCamera!==!0){(0,e.error)("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(B===!0)return;Y!==null&&Y.renderStart(l,v);const I=J.enabled===!0&&J.isPresenting===!0,P=X!==null&&(te===null||I)&&X.begin(R,te);if(l.matrixWorldAutoUpdate===!0&&l.updateMatrixWorld(),v.parent===null&&v.matrixWorldAutoUpdate===!0&&v.updateMatrixWorld(),J.enabled===!0&&J.isPresenting===!0&&(X===null||X.isCompositing()===!1)&&(J.cameraAutoUpdate===!0&&J.updateCamera(v),v=J.getCamera()),l.isScene===!0&&l.onBeforeRender(R,l,v,te),g=W.get(l,m.length),g.init(v),g.state.textureUnits=we.getTextureUnits(),m.push(g),Ke.multiplyMatrices(v.projectionMatrix,v.matrixWorldInverse),v.isArrayCamera?rt.setFromArrayCamera(v):Oe.setFromProjectionMatrix(Ke,e.WebGLCoordinateSystem,v.reversedDepth),dt=this.localClippingEnabled,$e=k.init(this.clippingPlanes,dt),D=se.get(l,o.length),D.init(),o.push(D),this.info.render.frame++,J.enabled===!0&&J.isPresenting===!0){const ve=R.xr.getDepthSensingMesh();ve!==null&&Vt(ve,v,-1/0,R.sortObjects)}Vt(l,v,0,R.sortObjects),D.finish(),Y!==null&&Y.updateLights(g.state.lightsArray),R.sortObjects===!0&&D.sort(Fe,ct),ut=J.enabled===!1||J.isPresenting===!1||J.hasDepthSensing()===!1,ut&&ge.addToRenderList(D,l),this.info.autoReset===!0&&this.info.reset(),$e===!0&&k.beginShadows();const U=g.state.shadowsArray;if(ae.render(U,l,v),$e===!0&&k.endShadows(),(P&&X.hasRenderPass())===!1){const ve=D.opaque,ce=D.transmissive;if(g.setupLights(),v.isArrayCamera){const he=v.cameras;if(ce.length>0)for(let Ae=0,Pe=he.length;Ae<Pe;Ae++){const Be=he[Ae];Qt(ve,ce,l,Be)}ut&&ge.render(l);for(let Ae=0,Pe=he.length;Ae<Pe;Ae++){const Be=he[Ae];$t(D,l,Be,Be.viewport)}}else ce.length>0&&Qt(ve,ce,l,v),ut&&ge.render(l),$t(D,l,v)}te!==null&&V===0&&(we.updateMultisampleRenderTarget(te),we.updateRenderTargetMipmap(te)),P&&X.end(R),l.isScene===!0&&l.onAfterRender(R,l,v),fe.resetDefaultState(),Z=-1,ie=null,m.pop(),m.length>0?(g=m[m.length-1],we.setTextureUnits(g.state.textureUnits),$e===!0&&k.setGlobalState(R.clippingPlanes,g.state.camera)):g=null,o.pop(),o.length>0?D=o[o.length-1]:D=null,Y!==null&&Y.renderEnd()};function Vt(l,v,I,P){if(l.visible===!1)return;if(l.layers.test(v.layers)){if(l.isGroup)I=l.renderOrder;else if(l.isLOD)l.autoUpdate===!0&&l.update(v);else if(l.isLight)g.pushLight(l),l.castShadow&&g.pushShadow(l);else if(l.isSprite){const ve=v.isArrayCamera?rt:Oe;if(!l.frustumCulled||l.intersectsFrustum(ve)){P&&at.setFromMatrixPosition(l.matrixWorld).applyMatrix4(Ke);const ce=$.update(l),he=l.material;he.visible&&D.push(l,ce,he,I,at.z,null,v)}}else if(l.isMesh||l.isLine||l.isPoints){const ve=v.isArrayCamera?rt:Oe;if(!l.frustumCulled||l.intersectsFrustum(ve)){const ce=$.update(l),he=l.material;if(P&&(l.boundingSphere!==void 0?(l.boundingSphere===null&&l.computeBoundingSphere(),at.copy(l.boundingSphere.center)):(ce.boundingSphere===null&&ce.computeBoundingSphere(),at.copy(ce.boundingSphere.center)),at.applyMatrix4(l.matrixWorld).applyMatrix4(Ke)),Array.isArray(he)){const Ae=ce.groups;for(let Pe=0,Be=Ae.length;Pe<Be;Pe++){const Me=Ae[Pe],ye=he[Me.materialIndex];ye&&ye.visible&&D.push(l,ce,ye,I,at.z,Me,v)}}else he.visible&&D.push(l,ce,he,I,at.z,null,v)}}}const le=l.children;for(let ve=0,ce=le.length;ve<ce;ve++)Vt(le[ve],v,I,P)}function $t(l,v,I,P){const{opaque:U,transmissive:le,transparent:ve}=l;g.setupLightsView(I),$e===!0&&k.setGlobalState(R.clippingPlanes,I),P&&oe.viewport(Te.copy(P)),U.length>0&&Ut(U,v,I),le.length>0&&Ut(le,v,I),ve.length>0&&Ut(ve,v,I),oe.buffers.depth.setTest(!0),oe.buffers.depth.setMask(!0),oe.buffers.color.setMask(!0),oe.setPolygonOffset(!1)}function Qt(l,v,I,P){if((I.isScene===!0?I.overrideMaterial:null)!==null)return;if(g.state.transmissionRenderTarget[P.id]===void 0){const Me=Ye.has("EXT_color_buffer_half_float")||Ye.has("EXT_color_buffer_float");g.state.transmissionRenderTarget[P.id]=new e.WebGLRenderTarget(1,1,{generateMipmaps:!0,type:Me?e.HalfFloatType:e.UnsignedByteType,minFilter:e.LinearMipmapLinearFilter,samples:Math.max(4,Ze.samples),stencilBuffer:c,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:e.ColorManagement.workingColorSpace})}const le=g.state.transmissionRenderTarget[P.id],ve=P.viewport||Te;le.setSize(ve.z*R.transmissionResolutionScale,ve.w*R.transmissionResolutionScale);const ce=R.getRenderTarget(),he=R.getActiveCubeFace(),Ae=R.getActiveMipmapLevel();R.setRenderTarget(le),R.getClearColor(K),me=R.getClearAlpha(),me<1&&R.setClearColor(16777215,.5),R.clear(),ut&&ge.render(I);const Pe=R.toneMapping;R.toneMapping=e.NoToneMapping;const Be=P.viewport;if(P.viewport!==void 0&&(P.viewport=void 0),g.setupLightsView(P),$e===!0&&k.setGlobalState(R.clippingPlanes,P),Ut(l,I,P),we.updateMultisampleRenderTarget(le),we.updateRenderTargetMipmap(le),Ye.has("WEBGL_multisampled_render_to_texture")===!1){let Me=!1;for(let ye=0,Qe=v.length;ye<Qe;ye++){const ke=v[ye],{object:We,geometry:ot,material:Se,group:lt}=ke;if(Se.side===e.DoubleSide&&We.layers.test(P.layers)){const He=Se.side;Se.side=e.BackSide,Se.needsUpdate=!0,Jt(We,I,P,ot,Se,lt),Se.side=He,Se.needsUpdate=!0,Me=!0}}Me===!0&&(we.updateMultisampleRenderTarget(le),we.updateRenderTargetMipmap(le))}R.setRenderTarget(ce,he,Ae),R.setClearColor(K,me),Be!==void 0&&(P.viewport=Be),R.toneMapping=Pe}function Ut(l,v,I){const P=v.isScene===!0?v.overrideMaterial:null;for(let U=0,le=l.length;U<le;U++){const ve=l[U],{object:ce,geometry:he,group:Ae}=ve;let Pe=ve.material;Pe.allowOverride===!0&&P!==null&&(Pe=P),ce.layers.test(I.layers)&&Jt(ce,v,I,he,Pe,Ae)}}function Jt(l,v,I,P,U,le){Y!==null&&U.isNodeMaterial&&Y.setObject(l,U),l.onBeforeRender(R,v,I,P,U,le),l.modelViewMatrix.multiplyMatrices(I.matrixWorldInverse,l.matrixWorld),l.normalMatrix.getNormalMatrix(l.modelViewMatrix),U.onBeforeRender(R,v,I,P,l,le),U.transparent===!0&&U.side===e.DoubleSide&&U.forceSinglePass===!1?(U.side=e.BackSide,U.needsUpdate=!0,R.renderBufferDirect(I,v,P,U,l,le),U.side=e.FrontSide,U.needsUpdate=!0,R.renderBufferDirect(I,v,P,U,l,le),U.side=e.DoubleSide):R.renderBufferDirect(I,v,P,U,l,le),l.onAfterRender(R,v,I,P,U,le)}function jt(l){let v=0;for(const I of l)I.texture!==null&&v++;return v}function Lt(l,v,I){v.isScene!==!0&&(v=ft);const P=be.get(l),U=g.state.lights,le=g.state.shadowsArray,ve=U.state.version,ce=q.getParameters(l,U.state,le,v,I,g.state.lightProbeGridArray),he=q.getProgramCacheKey(ce);let Ae=P.programs;P.environment=l.isMeshStandardMaterial||l.isMeshLambertMaterial||l.isMeshPhongMaterial?v.environment:null,P.fog=v.fog;const Pe=l.isMeshStandardMaterial||l.isMeshLambertMaterial&&!l.envMap||l.isMeshPhongMaterial&&!l.envMap;P.envMap=p.get(l.envMap||P.environment,Pe),P.envMapRotation=P.environment!==null&&l.envMap===null?v.environmentRotation:l.envMapRotation,Ae===void 0&&(l.addEventListener("dispose",Ie),Ae=new Map,P.programs=Ae,P.programVariants=new Map);let Be=Ae.get(he);if(Be!==void 0){if(P.currentProgram===Be&&P.lightsStateVersion===ve)return tn(l,ce),Be}else ce.uniforms=q.getUniforms(l),Y!==null&&l.isNodeMaterial&&Y.build(l,I,ce),l.onBeforeCompile(ce,R),Be=q.acquireProgram(ce,he),Ae.set(he,Be),P.uniforms=ce.uniforms;const Me=P.uniforms;return(!l.isShaderMaterial&&!l.isRawShaderMaterial||l.clipping===!0)&&(Me.clippingPlanes=k.uniform),tn(l,ce),P.needsLights=kn(l),P.lightsStateVersion=ve,P.needsLights&&(Me.ambientLightColor.value=U.state.ambient,Me.sunLights.value=U.state.sun,Me.sunLightShadows.value=U.state.sunShadow,Me.directionalLights.value=U.state.directional,Me.directionalLightShadows.value=U.state.directionalShadow,Me.spotLights.value=U.state.spot,Me.spotLightShadows.value=U.state.spotShadow,Me.rectAreaLights.value=U.state.rectArea,Me.ltc_1.value=U.state.rectAreaLTC1,Me.ltc_2.value=U.state.rectAreaLTC2,Me.pointLights.value=U.state.point,Me.pointLightShadows.value=U.state.pointShadow,Me.hemisphereLights.value=U.state.hemi,Me.sunShadowMatrix.value=U.state.sunShadowMatrix,Me.sunShadowCascade.value=U.state.sunShadowCascade,Me.directionalShadowMatrix.value=U.state.directionalShadowMatrix,Me.spotLightMatrix.value=U.state.spotLightMatrix,Me.spotLightMap.value=U.state.spotLightMap,Me.pointShadowMatrix.value=U.state.pointShadowMatrix),P.numLightProbeGrids=jt(g.state.lightProbeGridArray),P.currentProgram=Be,P.uniformsList=null,Be}function Hn(l,v,I,P,U){const le=be.get(l),ve=le.currentProgram.id+","+P+","+U;let ce=le.programVariants.get(ve);return ce===void 0?(ce=Lt(l,v,I),le.programVariants.set(ve,ce)):(le.currentProgram=ce,le.uniformsList=null,le.outputColorSpace=P,le.toneMapping=U),ce}function en(l){if(l.uniformsList===null){const v=l.currentProgram.getUniforms();l.uniformsList=Bt.seqWithValue(v.seq,l.uniforms)}return l.uniformsList}function tn(l,v){const I=be.get(l);I.outputColorSpace=v.outputColorSpace,I.batching=v.batching,I.batchingColor=v.batchingColor,I.instancing=v.instancing,I.instancingColor=v.instancingColor,I.instancingMorph=v.instancingMorph,I.skinning=v.skinning,I.morphTargets=v.morphTargets,I.morphNormals=v.morphNormals,I.morphColors=v.morphColors,I.morphTargetsCount=v.morphTargetsCount,I.numClippingPlanes=v.numClippingPlanes,I.numIntersection=v.numClipIntersection,I.vertexAlphas=v.vertexAlphas,I.vertexTangents=v.vertexTangents,I.toneMapping=v.toneMapping}function Vn(l,v,I,P,U){v.isScene!==!0&&(v=ft),we.resetTextureUnits();const le=v.fog,ve=P.isMeshStandardMaterial||P.isMeshLambertMaterial||P.isMeshPhongMaterial?v.environment:null,ce=te===null?R.outputColorSpace:te.isXRRenderTarget===!0?te.texture.colorSpace:e.ColorManagement.workingColorSpace,he=P.isMeshStandardMaterial||P.isMeshLambertMaterial&&!P.envMap||P.isMeshPhongMaterial&&!P.envMap,Ae=p.get(P.envMap||ve,he),Pe=P.vertexColors===!0&&!!I.attributes.color&&I.attributes.color.itemSize===4,Be=!!I.attributes.tangent&&(!!P.normalMap||P.anisotropy>0),Me=!!I.morphAttributes.position,ye=!!I.morphAttributes.normal,Qe=!!I.morphAttributes.color;let ke=e.NoToneMapping;P.toneMapped&&(te===null||te.isXRRenderTarget===!0)&&(ke=R.toneMapping);const We=I.morphAttributes.position||I.morphAttributes.normal||I.morphAttributes.color,ot=We!==void 0?We.length:0,Se=be.get(P),lt=g.state.lights;if($e===!0&&(dt===!0||l!==ie)){const Xe=l===ie&&P.id===Z;k.setState(P,l,Xe)}let He=!1,Tt=!1;P.version===Se.__version?Se.needsLights&&Se.lightsStateVersion!==lt.state.version||U.isBatchedMesh&&Se.batching===!1||!U.isBatchedMesh&&Se.batching===!0||U.isBatchedMesh&&Se.batchingColor===!0&&U._colorsTexture===null||U.isBatchedMesh&&Se.batchingColor===!1&&U._colorsTexture!==null||U.isInstancedMesh&&Se.instancing===!1||!U.isInstancedMesh&&Se.instancing===!0||U.isSkinnedMesh&&Se.skinning===!1||!U.isSkinnedMesh&&Se.skinning===!0||U.isInstancedMesh&&Se.instancingColor===!0&&U.instanceColor===null||U.isInstancedMesh&&Se.instancingColor===!1&&U.instanceColor!==null||U.isInstancedMesh&&Se.instancingMorph===!0&&U.morphTexture===null||U.isInstancedMesh&&Se.instancingMorph===!1&&U.morphTexture!==null||Se.envMap!==Ae||P.fog===!0&&Se.fog!==le||Se.numClippingPlanes!==void 0&&(Se.numClippingPlanes!==k.numPlanes||Se.numIntersection!==k.numIntersection)||Se.vertexAlphas!==Pe||Se.vertexTangents!==Be||Se.morphTargets!==Me||Se.morphNormals!==ye||Se.morphColors!==Qe||Se.morphTargetsCount!==ot||Se.numLightProbeGrids!==jt(g.state.lightProbeGridArray)?He=!0:(Se.outputColorSpace!==ce||Se.toneMapping!==ke)&&(Tt=!0):(He=!0,Se.__version=P.version);let st=Se.currentProgram;(He===!0||Tt===!0)&&(st=Tt===!0?Hn(P,v,U,ce,ke):Lt(P,v,U),Y&&P.isNodeMaterial&&Y.onUpdateProgram(P,st,Se));let Nt=!1,Mt=!1,Rt=!1;const Ge=st.getUniforms(),it=Se.uniforms;if(oe.useProgram(st.program)&&(Nt=!0,Mt=!0,Rt=!0),P.id!==Z&&(Z=P.id,Mt=!0),Nt||ie!==l){oe.buffers.depth.getReversed()&&l.reversedDepth!==!0&&(l._reversedDepth=!0,l.updateProjectionMatrix()),Ge.setValue(E,"projectionMatrix",l.projectionMatrix),Ge.setValue(E,"viewMatrix",l.matrixWorldInverse);const et=Ge.map.cameraPosition;et!==void 0&&et.setValue(E,_t.setFromMatrixPosition(l.matrixWorld)),Ze.logarithmicDepthBuffer&&Ge.setValue(E,"logDepthBufFC",2/(Math.log(l.far+1)/Math.LN2)),(P.isMeshPhongMaterial||P.isMeshToonMaterial||P.isMeshLambertMaterial||P.isMeshBasicMaterial||P.isMeshStandardMaterial||P.isShaderMaterial)&&Ge.setValue(E,"isOrthographic",l.isOrthographicCamera===!0),ie!==l&&(ie=l,Mt=!0,Rt=!0)}if(Se.needsLights&&(lt.state.sunShadowMap.length>0&&Ge.setValue(E,"sunShadowMap",lt.state.sunShadowMap,we),lt.state.directionalShadowMap.length>0&&Ge.setValue(E,"directionalShadowMap",lt.state.directionalShadowMap,we),lt.state.spotShadowMap.length>0&&Ge.setValue(E,"spotShadowMap",lt.state.spotShadowMap,we),lt.state.pointShadowMap.length>0&&Ge.setValue(E,"pointShadowMap",lt.state.pointShadowMap,we)),U.isSkinnedMesh){Ge.setOptional(E,U,"bindMatrix"),Ge.setOptional(E,U,"bindMatrixInverse");const Xe=U.skeleton;Xe&&(Xe.boneTexture===null&&Xe.computeBoneTexture(),Ge.setValue(E,"boneTexture",Xe.boneTexture,we))}U.isBatchedMesh&&(Ge.setOptional(E,U,"batchingTexture"),Ge.setValue(E,"batchingTexture",U._matricesTexture,we),Ge.setOptional(E,U,"batchingIdTexture"),Ge.setValue(E,"batchingIdTexture",U._indirectTexture,we),Ge.setOptional(E,U,"batchingColorTexture"),U._colorsTexture!==null&&Ge.setValue(E,"batchingColorTexture",U._colorsTexture,we));const vt=I.morphAttributes;if((vt.position!==void 0||vt.normal!==void 0||vt.color!==void 0)&&_.update(U,I,st),(Mt||Se.receiveShadow!==U.receiveShadow)&&(Se.receiveShadow=U.receiveShadow,Ge.setValue(E,"receiveShadow",U.receiveShadow)),(P.isMeshStandardMaterial||P.isMeshLambertMaterial||P.isMeshPhongMaterial)&&P.envMap===null&&v.environment!==null&&(it.envMapIntensity.value=v.environmentIntensity),it.dfgLUT!==void 0&&(it.dfgLUT.value=Xs()),Mt){if(Ge.setValue(E,"toneMappingExposure",R.toneMappingExposure),Se.needsLights&&Wn(it,Rt),le&&P.fog===!0&&re.refreshFogUniforms(it,le),re.refreshMaterialUniforms(it,P,_e,Le,g.state.transmissionRenderTarget[l.id]),Se.needsLights&&Se.numLightProbeGrids>0){const Xe=C;let et=0;for(const St of g.state.lightProbeGridArray)St.texture!==null&&(Xe.textures[et]=St.texture,Xe.min[et]=St.boundingBox.min,Xe.max[et]=St.boundingBox.max,Xe.resolution[et]=St.resolution,Xe.intensity[et]=St.intensity,et++);for(const St in Xe)Xe[St].length=et;it.probesSH.value=Xe.textures,it.probesMin.value=Xe.min,it.probesMax.value=Xe.max,it.probesResolution.value=Xe.resolution,it.probesIntensity.value=Xe.intensity}Bt.upload(E,en(Se),it,we)}if(P.isShaderMaterial&&P.uniformsNeedUpdate===!0&&(Bt.upload(E,en(Se),it,we),P.uniformsNeedUpdate=!1),P.isSpriteMaterial&&Ge.setValue(E,"center",U.center),Ge.setValue(E,"modelViewMatrix",U.modelViewMatrix),Ge.setValue(E,"normalMatrix",U.normalMatrix),Ge.setValue(E,"modelMatrix",U.matrixWorld),P.uniformsGroups!==void 0){const Xe=P.uniformsGroups;for(let et=0,St=Xe.length;et<St;et++){const rn=Xe[et];ue.update(rn,st),ue.bind(rn,st)}}return st}function Wn(l,v){l.ambientLightColor.needsUpdate=v,l.sunLights.needsUpdate=v,l.sunLightShadows.needsUpdate=v,l.directionalLights.needsUpdate=v,l.directionalLightShadows.needsUpdate=v,l.pointLights.needsUpdate=v,l.pointLightShadows.needsUpdate=v,l.spotLights.needsUpdate=v,l.spotLightShadows.needsUpdate=v,l.rectAreaLights.needsUpdate=v,l.hemisphereLights.needsUpdate=v}function kn(l){return l.isMeshLambertMaterial||l.isMeshToonMaterial||l.isMeshPhongMaterial||l.isMeshStandardMaterial||l.isShadowMaterial||l.isShaderMaterial&&l.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return V},this.getRenderTarget=function(){return te},this.setRenderTargetTextures=function(l,v,I){const P=be.get(l);P.__autoAllocateDepthBuffer=l.resolveDepthBuffer===!1,P.__autoAllocateDepthBuffer===!1&&(P.__useRenderToTexture=!1),be.get(l.texture).__webglTexture=v,be.get(l.depthTexture).__webglTexture=P.__autoAllocateDepthBuffer?void 0:I,P.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(l,v){const I=be.get(l);I.__webglFramebuffer=v,I.__useDefaultFramebuffer=v===void 0},this.setRenderTarget=function(l,v=0,I=0){te=l,j=v,V=I;let P=null,U=!1,le=!1;if(l){const ce=be.get(l);if(ce.__useDefaultFramebuffer!==void 0){oe.bindFramebuffer(E.FRAMEBUFFER,ce.__webglFramebuffer),Te.copy(l.viewport),Re.copy(l.scissor),Ve=l.scissorTest,oe.viewport(Te),oe.scissor(Re),oe.setScissorTest(Ve),Z=-1;return}else if(ce.__webglFramebuffer===void 0)we.setupRenderTarget(l);else if(ce.__hasExternalTextures)we.rebindTextures(l,be.get(l.texture).__webglTexture,be.get(l.depthTexture).__webglTexture);else if(l.depthBuffer){const Pe=l.depthTexture;if(ce.__boundDepthTexture!==Pe){if(Pe!==null&&be.has(Pe)&&(l.width!==Pe.image.width||l.height!==Pe.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");we.setupDepthRenderbuffer(l)}}const he=l.texture;(he.isData3DTexture||he.isDataArrayTexture||he.isCompressedArrayTexture)&&(le=!0);const Ae=be.get(l).__webglFramebuffer;l.isWebGLCubeRenderTarget?(Array.isArray(Ae[v])?P=Ae[v][I]:P=Ae[v],U=!0):l.samples>0&&we.useMultisampledRTT(l)===!1?P=be.get(l).__webglMultisampledFramebuffer:Array.isArray(Ae)?P=Ae[I]:P=Ae,Te.copy(l.viewport),Re.copy(l.scissor),Ve=l.scissorTest}else Te.copy(De).multiplyScalar(_e).round(),Re.copy(ze).multiplyScalar(_e).round(),Ve=qe;if(I!==0&&(P=w),oe.bindFramebuffer(E.FRAMEBUFFER,P)&&oe.drawBuffers(l,P),oe.viewport(Te),oe.scissor(Re),oe.setScissorTest(Ve),U){const ce=be.get(l.texture);E.framebufferTexture2D(E.FRAMEBUFFER,E.COLOR_ATTACHMENT0,E.TEXTURE_CUBE_MAP_POSITIVE_X+v,ce.__webglTexture,I)}else if(le){const ce=v;for(let he=0;he<l.textures.length;he++){const Ae=be.get(l.textures[he]);E.framebufferTextureLayer(E.FRAMEBUFFER,E.COLOR_ATTACHMENT0+he,Ae.__webglTexture,I,ce)}}else if(l!==null&&I!==0){const ce=be.get(l.texture);E.framebufferTexture2D(E.FRAMEBUFFER,E.COLOR_ATTACHMENT0,E.TEXTURE_2D,ce.__webglTexture,I)}Z=-1};function nn(l){const v=be.get(l);return(v.__readFormat!==l.format||v.__readType!==l.type)&&(v.__readFormat=l.format,v.__readType=l.type,v.__formatReadable=Ze.textureFormatReadable(l.format),v.__typeReadable=Ze.textureTypeReadable(l.type)),v}this.readRenderTargetPixels=function(l,v,I,P,U,le,ve,ce=0){if(!(l&&l.isWebGLRenderTarget)){(0,e.error)("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let he=be.get(l).__webglFramebuffer;if(l.isWebGLCubeRenderTarget&&ve!==void 0&&(he=he[ve]),Array.isArray(he)&&(he=he[0]),he){const Ae=oe.getBoundFramebuffer(E.READ_FRAMEBUFFER);oe.bindFramebuffer(E.READ_FRAMEBUFFER,he);try{const Pe=l.textures[ce],Be=Pe.format,Me=Pe.type;l.textures.length>1&&E.readBuffer(E.COLOR_ATTACHMENT0+ce);const ye=nn(Pe);if(ye.__formatReadable===!1){(0,e.error)("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(ye.__typeReadable===!1){(0,e.error)("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}v>=0&&v<=l.width-P&&I>=0&&I<=l.height-U&&E.readPixels(v,I,P,U,ne.convert(Be),ne.convert(Me),le)}finally{oe.bindFramebuffer(E.READ_FRAMEBUFFER,Ae)}}},this.readRenderTargetPixelsAsync=async function(l,v,I,P,U,le,ve,ce=0){if(!(l&&l.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let he=be.get(l).__webglFramebuffer;if(l.isWebGLCubeRenderTarget&&ve!==void 0&&(he=he[ve]),Array.isArray(he)&&(he=he[0]),he)if(v>=0&&v<=l.width-P&&I>=0&&I<=l.height-U){const Ae=oe.getBoundFramebuffer(E.READ_FRAMEBUFFER);oe.bindFramebuffer(E.READ_FRAMEBUFFER,he);const Pe=l.textures[ce],Be=Pe.format,Me=Pe.type;l.textures.length>1&&E.readBuffer(E.COLOR_ATTACHMENT0+ce);const ye=nn(Pe);if(ye.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(ye.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const Qe=E.createBuffer();E.bindBuffer(E.PIXEL_PACK_BUFFER,Qe),E.bufferData(E.PIXEL_PACK_BUFFER,le.byteLength,E.STREAM_READ),E.readPixels(v,I,P,U,ne.convert(Be),ne.convert(Me),0),E.bindBuffer(E.PIXEL_PACK_BUFFER,null),oe.bindFramebuffer(E.READ_FRAMEBUFFER,Ae);const ke=E.fenceSync(E.SYNC_GPU_COMMANDS_COMPLETE,0);return E.flush(),await(0,e.probeAsync)(E,ke,4),E.bindBuffer(E.PIXEL_PACK_BUFFER,Qe),E.getBufferSubData(E.PIXEL_PACK_BUFFER,0,le),E.bindBuffer(E.PIXEL_PACK_BUFFER,null),E.deleteBuffer(Qe),E.deleteSync(ke),le}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(l,v=null,I=0){const P=Math.pow(2,-I),U=Math.floor(l.image.width*P),le=Math.floor(l.image.height*P),ve=v!==null?v.x:0,ce=v!==null?v.y:0;we.setTexture2D(l,0),oe.activeTexture(E.TEXTURE0),E.copyTexSubImage2D(E.TEXTURE_2D,I,0,0,ve,ce,U,le),oe.unbindTexture()},this.copyTextureToTexture=function(l,v,I=null,P=null,U=0,le=0){let ve,ce,he,Ae,Pe,Be,Me,ye,Qe;const ke=l.isCompressedTexture?l.mipmaps[le]:l.image;if(I!==null)ve=I.max.x-I.min.x,ce=I.max.y-I.min.y,he=I.isBox3?I.max.z-I.min.z:1,Ae=I.min.x,Pe=I.min.y,Be=I.isBox3?I.min.z:0;else{const Ge=Math.pow(2,-U);ve=Math.floor(l.width*Ge),ce=Math.floor(l.height*Ge),l.isDataArrayTexture?he=ke.depth:l.isData3DTexture?he=Math.floor(ke.depth*Ge):he=1,Ae=0,Pe=0,Be=0}P!==null?(Me=P.x,ye=P.y,Qe=P.z):(Me=0,ye=0,Qe=0);const We=ne.convert(v.format),ot=ne.convert(v.type);let Se;v.isData3DTexture?(we.setTexture3D(v,0),Se=E.TEXTURE_3D):v.isDataArrayTexture||v.isCompressedArrayTexture?(we.setTexture2DArray(v,0),Se=E.TEXTURE_2D_ARRAY):(we.setTexture2D(v,0),Se=E.TEXTURE_2D),oe.activeTexture(E.TEXTURE0),oe.pixelStorei(E.UNPACK_FLIP_Y_WEBGL,v.flipY),oe.pixelStorei(E.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),oe.pixelStorei(E.UNPACK_ALIGNMENT,v.unpackAlignment);const lt=oe.getParameter(E.UNPACK_ROW_LENGTH),He=oe.getParameter(E.UNPACK_IMAGE_HEIGHT),Tt=oe.getParameter(E.UNPACK_SKIP_PIXELS),st=oe.getParameter(E.UNPACK_SKIP_ROWS),Nt=oe.getParameter(E.UNPACK_SKIP_IMAGES);oe.pixelStorei(E.UNPACK_ROW_LENGTH,ke.width),oe.pixelStorei(E.UNPACK_IMAGE_HEIGHT,ke.height),oe.pixelStorei(E.UNPACK_SKIP_PIXELS,Ae),oe.pixelStorei(E.UNPACK_SKIP_ROWS,Pe),oe.pixelStorei(E.UNPACK_SKIP_IMAGES,Be);const Mt=l.isDataArrayTexture||l.isData3DTexture,Rt=v.isDataArrayTexture||v.isData3DTexture;if(l.isDepthTexture){const Ge=be.get(l),it=be.get(v),vt=be.get(Ge.__renderTarget),Xe=be.get(it.__renderTarget);oe.bindFramebuffer(E.READ_FRAMEBUFFER,vt.__webglFramebuffer),oe.bindFramebuffer(E.DRAW_FRAMEBUFFER,Xe.__webglFramebuffer);for(let et=0;et<he;et++)Mt&&(E.framebufferTextureLayer(E.READ_FRAMEBUFFER,E.COLOR_ATTACHMENT0,be.get(l).__webglTexture,U,Be+et),E.framebufferTextureLayer(E.DRAW_FRAMEBUFFER,E.COLOR_ATTACHMENT0,be.get(v).__webglTexture,le,Qe+et)),E.blitFramebuffer(Ae,Pe,Ae+ve,Pe+ce,Me,ye,Me+ve,ye+ce,E.DEPTH_BUFFER_BIT,E.NEAREST);oe.bindFramebuffer(E.READ_FRAMEBUFFER,null),oe.bindFramebuffer(E.DRAW_FRAMEBUFFER,null)}else if(U!==0||l.isRenderTargetTexture||be.has(l)){const Ge=be.get(l),it=be.get(v);oe.bindFramebuffer(E.READ_FRAMEBUFFER,z),oe.bindFramebuffer(E.DRAW_FRAMEBUFFER,ee);for(let vt=0;vt<he;vt++)Mt?E.framebufferTextureLayer(E.READ_FRAMEBUFFER,E.COLOR_ATTACHMENT0,Ge.__webglTexture,U,Be+vt):E.framebufferTexture2D(E.READ_FRAMEBUFFER,E.COLOR_ATTACHMENT0,E.TEXTURE_2D,Ge.__webglTexture,U),Rt?E.framebufferTextureLayer(E.DRAW_FRAMEBUFFER,E.COLOR_ATTACHMENT0,it.__webglTexture,le,Qe+vt):E.framebufferTexture2D(E.DRAW_FRAMEBUFFER,E.COLOR_ATTACHMENT0,E.TEXTURE_2D,it.__webglTexture,le),U!==0?E.blitFramebuffer(Ae,Pe,Ae+ve,Pe+ce,Me,ye,Me+ve,ye+ce,E.COLOR_BUFFER_BIT,E.NEAREST):Rt?E.copyTexSubImage3D(Se,le,Me,ye,Qe+vt,Ae,Pe,ve,ce):E.copyTexSubImage2D(Se,le,Me,ye,Ae,Pe,ve,ce);oe.bindFramebuffer(E.READ_FRAMEBUFFER,null),oe.bindFramebuffer(E.DRAW_FRAMEBUFFER,null)}else Rt?l.isDataTexture||l.isData3DTexture?E.texSubImage3D(Se,le,Me,ye,Qe,ve,ce,he,We,ot,ke.data):v.isCompressedArrayTexture?E.compressedTexSubImage3D(Se,le,Me,ye,Qe,ke.width,ke.height,he,We,ke.data):E.texSubImage3D(Se,le,Me,ye,Qe,ve,ce,he,We,ot,ke):l.isDataTexture?E.texSubImage2D(E.TEXTURE_2D,le,Me,ye,ve,ce,We,ot,ke.data):l.isCompressedTexture?E.compressedTexSubImage2D(E.TEXTURE_2D,le,Me,ye,ke.width,ke.height,We,ke.data):E.texSubImage2D(E.TEXTURE_2D,le,Me,ye,ve,ce,We,ot,ke);oe.pixelStorei(E.UNPACK_ROW_LENGTH,lt),oe.pixelStorei(E.UNPACK_IMAGE_HEIGHT,He),oe.pixelStorei(E.UNPACK_SKIP_PIXELS,Tt),oe.pixelStorei(E.UNPACK_SKIP_ROWS,st),oe.pixelStorei(E.UNPACK_SKIP_IMAGES,Nt),le===0&&v.generateMipmaps===!0&&v.mipmapsAutoUpdate===!0&&E.generateMipmap(Se),oe.unbindTexture()},this.initRenderTarget=function(l){be.get(l).__webglFramebuffer===void 0&&we.setupRenderTarget(l)},this.initTexture=function(l){l.isCubeTexture?we.setTextureCube(l,0):l.isData3DTexture?we.setTexture3D(l,0):l.isDataArrayTexture||l.isCompressedArrayTexture?we.setTexture2DArray(l,0):we.setTexture2D(l,0),oe.unbindTexture()},this.resetState=function(){j=0,V=0,te=null,oe.reset(),fe.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return e.WebGLCoordinateSystem}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(i){this._outputColorSpace=i;const n=this.getContext();n.drawingBufferColorSpace=e.ColorManagement._getDrawingBufferColorSpace(i),n.unpackColorSpace=e.ColorManagement._getUnpackColorSpace()}}
});
