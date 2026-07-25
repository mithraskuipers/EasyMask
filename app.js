// gif.js 0.2.0 - https://github.com/jnordberg/gif.js
(function(f){if(typeof exports==="object"&&typeof module!=="undefined"){module.exports=f()}else if(typeof define==="function"&&define.amd){define([],f)}else{var g;if(typeof window!=="undefined"){g=window}else if(typeof global!=="undefined"){g=global}else if(typeof self!=="undefined"){g=self}else{g=this}g.GIF=f()}})(function(){var define,module,exports;return function e(t,n,r){function s(o,u){if(!n[o]){if(!t[o]){var a=typeof require=="function"&&require;if(!u&&a)return a(o,!0);if(i)return i(o,!0);var f=new Error("Cannot find module '"+o+"'");throw f.code="MODULE_NOT_FOUND",f}var l=n[o]={exports:{}};t[o][0].call(l.exports,function(e){var n=t[o][1][e];return s(n?n:e)},l,l.exports,e,t,n,r)}return n[o].exports}var i=typeof require=="function"&&require;for(var o=0;o<r.length;o++)s(r[o]);return s}({1:[function(require,module,exports){function EventEmitter(){this._events=this._events||{};this._maxListeners=this._maxListeners||undefined}module.exports=EventEmitter;EventEmitter.EventEmitter=EventEmitter;EventEmitter.prototype._events=undefined;EventEmitter.prototype._maxListeners=undefined;EventEmitter.defaultMaxListeners=10;EventEmitter.prototype.setMaxListeners=function(n){if(!isNumber(n)||n<0||isNaN(n))throw TypeError("n must be a positive number");this._maxListeners=n;return this};EventEmitter.prototype.emit=function(type){var er,handler,len,args,i,listeners;if(!this._events)this._events={};if(type==="error"){if(!this._events.error||isObject(this._events.error)&&!this._events.error.length){er=arguments[1];if(er instanceof Error){throw er}else{var err=new Error('Uncaught, unspecified "error" event. ('+er+")");err.context=er;throw err}}}handler=this._events[type];if(isUndefined(handler))return false;if(isFunction(handler)){switch(arguments.length){case 1:handler.call(this);break;case 2:handler.call(this,arguments[1]);break;case 3:handler.call(this,arguments[1],arguments[2]);break;default:args=Array.prototype.slice.call(arguments,1);handler.apply(this,args)}}else if(isObject(handler)){args=Array.prototype.slice.call(arguments,1);listeners=handler.slice();len=listeners.length;for(i=0;i<len;i++)listeners[i].apply(this,args)}return true};EventEmitter.prototype.addListener=function(type,listener){var m;if(!isFunction(listener))throw TypeError("listener must be a function");if(!this._events)this._events={};if(this._events.newListener)this.emit("newListener",type,isFunction(listener.listener)?listener.listener:listener);if(!this._events[type])this._events[type]=listener;else if(isObject(this._events[type]))this._events[type].push(listener);else this._events[type]=[this._events[type],listener];if(isObject(this._events[type])&&!this._events[type].warned){if(!isUndefined(this._maxListeners)){m=this._maxListeners}else{m=EventEmitter.defaultMaxListeners}if(m&&m>0&&this._events[type].length>m){this._events[type].warned=true;console.error("(node) warning: possible EventEmitter memory "+"leak detected. %d listeners added. "+"Use emitter.setMaxListeners() to increase limit.",this._events[type].length);if(typeof console.trace==="function"){console.trace()}}}return this};EventEmitter.prototype.on=EventEmitter.prototype.addListener;EventEmitter.prototype.once=function(type,listener){if(!isFunction(listener))throw TypeError("listener must be a function");var fired=false;function g(){this.removeListener(type,g);if(!fired){fired=true;listener.apply(this,arguments)}}g.listener=listener;this.on(type,g);return this};EventEmitter.prototype.removeListener=function(type,listener){var list,position,length,i;if(!isFunction(listener))throw TypeError("listener must be a function");if(!this._events||!this._events[type])return this;list=this._events[type];length=list.length;position=-1;if(list===listener||isFunction(list.listener)&&list.listener===listener){delete this._events[type];if(this._events.removeListener)this.emit("removeListener",type,listener)}else if(isObject(list)){for(i=length;i-- >0;){if(list[i]===listener||list[i].listener&&list[i].listener===listener){position=i;break}}if(position<0)return this;if(list.length===1){list.length=0;delete this._events[type]}else{list.splice(position,1)}if(this._events.removeListener)this.emit("removeListener",type,listener)}return this};EventEmitter.prototype.removeAllListeners=function(type){var key,listeners;if(!this._events)return this;if(!this._events.removeListener){if(arguments.length===0)this._events={};else if(this._events[type])delete this._events[type];return this}if(arguments.length===0){for(key in this._events){if(key==="removeListener")continue;this.removeAllListeners(key)}this.removeAllListeners("removeListener");this._events={};return this}listeners=this._events[type];if(isFunction(listeners)){this.removeListener(type,listeners)}else if(listeners){while(listeners.length)this.removeListener(type,listeners[listeners.length-1])}delete this._events[type];return this};EventEmitter.prototype.listeners=function(type){var ret;if(!this._events||!this._events[type])ret=[];else if(isFunction(this._events[type]))ret=[this._events[type]];else ret=this._events[type].slice();return ret};EventEmitter.prototype.listenerCount=function(type){if(this._events){var evlistener=this._events[type];if(isFunction(evlistener))return 1;else if(evlistener)return evlistener.length}return 0};EventEmitter.listenerCount=function(emitter,type){return emitter.listenerCount(type)};function isFunction(arg){return typeof arg==="function"}function isNumber(arg){return typeof arg==="number"}function isObject(arg){return typeof arg==="object"&&arg!==null}function isUndefined(arg){return arg===void 0}},{}],2:[function(require,module,exports){var UA,browser,mode,platform,ua;ua=navigator.userAgent.toLowerCase();platform=navigator.platform.toLowerCase();UA=ua.match(/(opera|ie|firefox|chrome|version)[\s\/:]([\w\d\.]+)?.*?(safari|version[\s\/:]([\w\d\.]+)|$)/)||[null,"unknown",0];mode=UA[1]==="ie"&&document.documentMode;browser={name:UA[1]==="version"?UA[3]:UA[1],version:mode||parseFloat(UA[1]==="opera"&&UA[4]?UA[4]:UA[2]),platform:{name:ua.match(/ip(?:ad|od|hone)/)?"ios":(ua.match(/(?:webos|android)/)||platform.match(/mac|win|linux/)||["other"])[0]}};browser[browser.name]=true;browser[browser.name+parseInt(browser.version,10)]=true;browser.platform[browser.platform.name]=true;module.exports=browser},{}],3:[function(require,module,exports){var EventEmitter,GIF,browser,extend=function(child,parent){for(var key in parent){if(hasProp.call(parent,key))child[key]=parent[key]}function ctor(){this.constructor=child}ctor.prototype=parent.prototype;child.prototype=new ctor;child.__super__=parent.prototype;return child},hasProp={}.hasOwnProperty,indexOf=[].indexOf||function(item){for(var i=0,l=this.length;i<l;i++){if(i in this&&this[i]===item)return i}return-1},slice=[].slice;EventEmitter=require("events").EventEmitter;browser=require("./browser.coffee");GIF=function(superClass){var defaults,frameDefaults;extend(GIF,superClass);defaults={workerScript:"gif.worker.js",workers:2,repeat:0,background:"#fff",quality:10,width:null,height:null,transparent:null,debug:false,dither:false};frameDefaults={delay:500,copy:false};function GIF(options){var base,key,value;this.running=false;this.options={};this.frames=[];this.freeWorkers=[];this.activeWorkers=[];this.setOptions(options);for(key in defaults){value=defaults[key];if((base=this.options)[key]==null){base[key]=value}}}GIF.prototype.setOption=function(key,value){this.options[key]=value;if(this._canvas!=null&&(key==="width"||key==="height")){return this._canvas[key]=value}};GIF.prototype.setOptions=function(options){var key,results,value;results=[];for(key in options){if(!hasProp.call(options,key))continue;value=options[key];results.push(this.setOption(key,value))}return results};GIF.prototype.addFrame=function(image,options){var frame,key;if(options==null){options={}}frame={};frame.transparent=this.options.transparent;for(key in frameDefaults){frame[key]=options[key]||frameDefaults[key]}if(this.options.width==null){this.setOption("width",image.width)}if(this.options.height==null){this.setOption("height",image.height)}if(typeof ImageData!=="undefined"&&ImageData!==null&&image instanceof ImageData){frame.data=image.data}else if(typeof CanvasRenderingContext2D!=="undefined"&&CanvasRenderingContext2D!==null&&image instanceof CanvasRenderingContext2D||typeof WebGLRenderingContext!=="undefined"&&WebGLRenderingContext!==null&&image instanceof WebGLRenderingContext){if(options.copy){frame.data=this.getContextData(image)}else{frame.context=image}}else if(image.childNodes!=null){if(options.copy){frame.data=this.getImageData(image)}else{frame.image=image}}else{throw new Error("Invalid image")}return this.frames.push(frame)};GIF.prototype.render=function(){var i,j,numWorkers,ref;if(this.running){throw new Error("Already running")}if(this.options.width==null||this.options.height==null){throw new Error("Width and height must be set prior to rendering")}this.running=true;this.nextFrame=0;this.finishedFrames=0;this.imageParts=function(){var j,ref,results;results=[];for(i=j=0,ref=this.frames.length;0<=ref?j<ref:j>ref;i=0<=ref?++j:--j){results.push(null)}return results}.call(this);numWorkers=this.spawnWorkers();if(this.options.globalPalette===true){this.renderNextFrame()}else{for(i=j=0,ref=numWorkers;0<=ref?j<ref:j>ref;i=0<=ref?++j:--j){this.renderNextFrame()}}this.emit("start");return this.emit("progress",0)};GIF.prototype.abort=function(){var worker;while(true){worker=this.activeWorkers.shift();if(worker==null){break}this.log("killing active worker");worker.terminate()}this.running=false;return this.emit("abort")};GIF.prototype.spawnWorkers=function(){var j,numWorkers,ref,results;numWorkers=Math.min(this.options.workers,this.frames.length);(function(){results=[];for(var j=ref=this.freeWorkers.length;ref<=numWorkers?j<numWorkers:j>numWorkers;ref<=numWorkers?j++:j--){results.push(j)}return results}).apply(this).forEach(function(_this){return function(i){var worker;_this.log("spawning worker "+i);worker=new Worker(_this.options.workerScript);worker.onmessage=function(event){_this.activeWorkers.splice(_this.activeWorkers.indexOf(worker),1);_this.freeWorkers.push(worker);return _this.frameFinished(event.data)};return _this.freeWorkers.push(worker)}}(this));return numWorkers};GIF.prototype.frameFinished=function(frame){var i,j,ref;this.log("frame "+frame.index+" finished - "+this.activeWorkers.length+" active");this.finishedFrames++;this.emit("progress",this.finishedFrames/this.frames.length);this.imageParts[frame.index]=frame;if(this.options.globalPalette===true){this.options.globalPalette=frame.globalPalette;this.log("global palette analyzed");if(this.frames.length>2){for(i=j=1,ref=this.freeWorkers.length;1<=ref?j<ref:j>ref;i=1<=ref?++j:--j){this.renderNextFrame()}}}if(indexOf.call(this.imageParts,null)>=0){return this.renderNextFrame()}else{return this.finishRendering()}};GIF.prototype.finishRendering=function(){var data,frame,i,image,j,k,l,len,len1,len2,len3,offset,page,ref,ref1,ref2;len=0;ref=this.imageParts;for(j=0,len1=ref.length;j<len1;j++){frame=ref[j];len+=(frame.data.length-1)*frame.pageSize+frame.cursor}len+=frame.pageSize-frame.cursor;this.log("rendering finished - filesize "+Math.round(len/1e3)+"kb");data=new Uint8Array(len);offset=0;ref1=this.imageParts;for(k=0,len2=ref1.length;k<len2;k++){frame=ref1[k];ref2=frame.data;for(i=l=0,len3=ref2.length;l<len3;i=++l){page=ref2[i];data.set(page,offset);if(i===frame.data.length-1){offset+=frame.cursor}else{offset+=frame.pageSize}}}image=new Blob([data],{type:"image/gif"});return this.emit("finished",image,data)};GIF.prototype.renderNextFrame=function(){var frame,task,worker;if(this.freeWorkers.length===0){throw new Error("No free workers")}if(this.nextFrame>=this.frames.length){return}frame=this.frames[this.nextFrame++];worker=this.freeWorkers.shift();task=this.getTask(frame);this.log("starting frame "+(task.index+1)+" of "+this.frames.length);this.activeWorkers.push(worker);return worker.postMessage(task)};GIF.prototype.getContextData=function(ctx){return ctx.getImageData(0,0,this.options.width,this.options.height).data};GIF.prototype.getImageData=function(image){var ctx;if(this._canvas==null){this._canvas=document.createElement("canvas");this._canvas.width=this.options.width;this._canvas.height=this.options.height}ctx=this._canvas.getContext("2d");ctx.setFill=this.options.background;ctx.fillRect(0,0,this.options.width,this.options.height);ctx.drawImage(image,0,0);return this.getContextData(ctx)};GIF.prototype.getTask=function(frame){var index,task;index=this.frames.indexOf(frame);task={index:index,last:index===this.frames.length-1,delay:frame.delay,transparent:frame.transparent,width:this.options.width,height:this.options.height,quality:this.options.quality,dither:this.options.dither,globalPalette:this.options.globalPalette,repeat:this.options.repeat,canTransfer:browser.name==="chrome"};if(frame.data!=null){task.data=frame.data}else if(frame.context!=null){task.data=this.getContextData(frame.context)}else if(frame.image!=null){task.data=this.getImageData(frame.image)}else{throw new Error("Invalid frame")}return task};GIF.prototype.log=function(){var args;args=1<=arguments.length?slice.call(arguments,0):[];if(!this.options.debug){return}return console.log.apply(console,args)};return GIF}(EventEmitter);module.exports=GIF},{"./browser.coffee":2,events:1}]},{},[3])(3)});
//# sourceMappingURL=gif.js.map
// Auto-generated: raw source of gif.js's worker script, embedded so it
// can be turned into a Blob URL at runtime instead of loaded as a file.
var GIF_WORKER_SRC = "// gif.worker.js 0.2.0 - https://github.com/jnordberg/gif.js\n(function e(t,n,r){function s(o,u){if(!n[o]){if(!t[o]){var a=typeof require==\"function\"&&require;if(!u&&a)return a(o,!0);if(i)return i(o,!0);var f=new Error(\"Cannot find module '\"+o+\"'\");throw f.code=\"MODULE_NOT_FOUND\",f}var l=n[o]={exports:{}};t[o][0].call(l.exports,function(e){var n=t[o][1][e];return s(n?n:e)},l,l.exports,e,t,n,r)}return n[o].exports}var i=typeof require==\"function\"&&require;for(var o=0;o<r.length;o++)s(r[o]);return s})({1:[function(require,module,exports){var NeuQuant=require(\"./TypedNeuQuant.js\");var LZWEncoder=require(\"./LZWEncoder.js\");function ByteArray(){this.page=-1;this.pages=[];this.newPage()}ByteArray.pageSize=4096;ByteArray.charMap={};for(var i=0;i<256;i++)ByteArray.charMap[i]=String.fromCharCode(i);ByteArray.prototype.newPage=function(){this.pages[++this.page]=new Uint8Array(ByteArray.pageSize);this.cursor=0};ByteArray.prototype.getData=function(){var rv=\"\";for(var p=0;p<this.pages.length;p++){for(var i=0;i<ByteArray.pageSize;i++){rv+=ByteArray.charMap[this.pages[p][i]]}}return rv};ByteArray.prototype.writeByte=function(val){if(this.cursor>=ByteArray.pageSize)this.newPage();this.pages[this.page][this.cursor++]=val};ByteArray.prototype.writeUTFBytes=function(string){for(var l=string.length,i=0;i<l;i++)this.writeByte(string.charCodeAt(i))};ByteArray.prototype.writeBytes=function(array,offset,length){for(var l=length||array.length,i=offset||0;i<l;i++)this.writeByte(array[i])};function GIFEncoder(width,height){this.width=~~width;this.height=~~height;this.transparent=null;this.transIndex=0;this.repeat=-1;this.delay=0;this.image=null;this.pixels=null;this.indexedPixels=null;this.colorDepth=null;this.colorTab=null;this.neuQuant=null;this.usedEntry=new Array;this.palSize=7;this.dispose=-1;this.firstFrame=true;this.sample=10;this.dither=false;this.globalPalette=false;this.out=new ByteArray}GIFEncoder.prototype.setDelay=function(milliseconds){this.delay=Math.round(milliseconds/10)};GIFEncoder.prototype.setFrameRate=function(fps){this.delay=Math.round(100/fps)};GIFEncoder.prototype.setDispose=function(disposalCode){if(disposalCode>=0)this.dispose=disposalCode};GIFEncoder.prototype.setRepeat=function(repeat){this.repeat=repeat};GIFEncoder.prototype.setTransparent=function(color){this.transparent=color};GIFEncoder.prototype.addFrame=function(imageData){this.image=imageData;this.colorTab=this.globalPalette&&this.globalPalette.slice?this.globalPalette:null;this.getImagePixels();this.analyzePixels();if(this.globalPalette===true)this.globalPalette=this.colorTab;if(this.firstFrame){this.writeLSD();this.writePalette();if(this.repeat>=0){this.writeNetscapeExt()}}this.writeGraphicCtrlExt();this.writeImageDesc();if(!this.firstFrame&&!this.globalPalette)this.writePalette();this.writePixels();this.firstFrame=false};GIFEncoder.prototype.finish=function(){this.out.writeByte(59)};GIFEncoder.prototype.setQuality=function(quality){if(quality<1)quality=1;this.sample=quality};GIFEncoder.prototype.setDither=function(dither){if(dither===true)dither=\"FloydSteinberg\";this.dither=dither};GIFEncoder.prototype.setGlobalPalette=function(palette){this.globalPalette=palette};GIFEncoder.prototype.getGlobalPalette=function(){return this.globalPalette&&this.globalPalette.slice&&this.globalPalette.slice(0)||this.globalPalette};GIFEncoder.prototype.writeHeader=function(){this.out.writeUTFBytes(\"GIF89a\")};GIFEncoder.prototype.analyzePixels=function(){if(!this.colorTab){this.neuQuant=new NeuQuant(this.pixels,this.sample);this.neuQuant.buildColormap();this.colorTab=this.neuQuant.getColormap()}if(this.dither){this.ditherPixels(this.dither.replace(\"-serpentine\",\"\"),this.dither.match(/-serpentine/)!==null)}else{this.indexPixels()}this.pixels=null;this.colorDepth=8;this.palSize=7;if(this.transparent!==null){this.transIndex=this.findClosest(this.transparent,true)}};GIFEncoder.prototype.indexPixels=function(imgq){var nPix=this.pixels.length/3;this.indexedPixels=new Uint8Array(nPix);var k=0;for(var j=0;j<nPix;j++){var index=this.findClosestRGB(this.pixels[k++]&255,this.pixels[k++]&255,this.pixels[k++]&255);this.usedEntry[index]=true;this.indexedPixels[j]=index}};GIFEncoder.prototype.ditherPixels=function(kernel,serpentine){var kernels={FalseFloydSteinberg:[[3/8,1,0],[3/8,0,1],[2/8,1,1]],FloydSteinberg:[[7/16,1,0],[3/16,-1,1],[5/16,0,1],[1/16,1,1]],Stucki:[[8/42,1,0],[4/42,2,0],[2/42,-2,1],[4/42,-1,1],[8/42,0,1],[4/42,1,1],[2/42,2,1],[1/42,-2,2],[2/42,-1,2],[4/42,0,2],[2/42,1,2],[1/42,2,2]],Atkinson:[[1/8,1,0],[1/8,2,0],[1/8,-1,1],[1/8,0,1],[1/8,1,1],[1/8,0,2]]};if(!kernel||!kernels[kernel]){throw\"Unknown dithering kernel: \"+kernel}var ds=kernels[kernel];var index=0,height=this.height,width=this.width,data=this.pixels;var direction=serpentine?-1:1;this.indexedPixels=new Uint8Array(this.pixels.length/3);for(var y=0;y<height;y++){if(serpentine)direction=direction*-1;for(var x=direction==1?0:width-1,xend=direction==1?width:0;x!==xend;x+=direction){index=y*width+x;var idx=index*3;var r1=data[idx];var g1=data[idx+1];var b1=data[idx+2];idx=this.findClosestRGB(r1,g1,b1);this.usedEntry[idx]=true;this.indexedPixels[index]=idx;idx*=3;var r2=this.colorTab[idx];var g2=this.colorTab[idx+1];var b2=this.colorTab[idx+2];var er=r1-r2;var eg=g1-g2;var eb=b1-b2;for(var i=direction==1?0:ds.length-1,end=direction==1?ds.length:0;i!==end;i+=direction){var x1=ds[i][1];var y1=ds[i][2];if(x1+x>=0&&x1+x<width&&y1+y>=0&&y1+y<height){var d=ds[i][0];idx=index+x1+y1*width;idx*=3;data[idx]=Math.max(0,Math.min(255,data[idx]+er*d));data[idx+1]=Math.max(0,Math.min(255,data[idx+1]+eg*d));data[idx+2]=Math.max(0,Math.min(255,data[idx+2]+eb*d))}}}}};GIFEncoder.prototype.findClosest=function(c,used){return this.findClosestRGB((c&16711680)>>16,(c&65280)>>8,c&255,used)};GIFEncoder.prototype.findClosestRGB=function(r,g,b,used){if(this.colorTab===null)return-1;if(this.neuQuant&&!used){return this.neuQuant.lookupRGB(r,g,b)}var c=b|g<<8|r<<16;var minpos=0;var dmin=256*256*256;var len=this.colorTab.length;for(var i=0,index=0;i<len;index++){var dr=r-(this.colorTab[i++]&255);var dg=g-(this.colorTab[i++]&255);var db=b-(this.colorTab[i++]&255);var d=dr*dr+dg*dg+db*db;if((!used||this.usedEntry[index])&&d<dmin){dmin=d;minpos=index}}return minpos};GIFEncoder.prototype.getImagePixels=function(){var w=this.width;var h=this.height;this.pixels=new Uint8Array(w*h*3);var data=this.image;var srcPos=0;var count=0;for(var i=0;i<h;i++){for(var j=0;j<w;j++){this.pixels[count++]=data[srcPos++];this.pixels[count++]=data[srcPos++];this.pixels[count++]=data[srcPos++];srcPos++}}};GIFEncoder.prototype.writeGraphicCtrlExt=function(){this.out.writeByte(33);this.out.writeByte(249);this.out.writeByte(4);var transp,disp;if(this.transparent===null){transp=0;disp=0}else{transp=1;disp=2}if(this.dispose>=0){disp=dispose&7}disp<<=2;this.out.writeByte(0|disp|0|transp);this.writeShort(this.delay);this.out.writeByte(this.transIndex);this.out.writeByte(0)};GIFEncoder.prototype.writeImageDesc=function(){this.out.writeByte(44);this.writeShort(0);this.writeShort(0);this.writeShort(this.width);this.writeShort(this.height);if(this.firstFrame||this.globalPalette){this.out.writeByte(0)}else{this.out.writeByte(128|0|0|0|this.palSize)}};GIFEncoder.prototype.writeLSD=function(){this.writeShort(this.width);this.writeShort(this.height);this.out.writeByte(128|112|0|this.palSize);this.out.writeByte(0);this.out.writeByte(0)};GIFEncoder.prototype.writeNetscapeExt=function(){this.out.writeByte(33);this.out.writeByte(255);this.out.writeByte(11);this.out.writeUTFBytes(\"NETSCAPE2.0\");this.out.writeByte(3);this.out.writeByte(1);this.writeShort(this.repeat);this.out.writeByte(0)};GIFEncoder.prototype.writePalette=function(){this.out.writeBytes(this.colorTab);var n=3*256-this.colorTab.length;for(var i=0;i<n;i++)this.out.writeByte(0)};GIFEncoder.prototype.writeShort=function(pValue){this.out.writeByte(pValue&255);this.out.writeByte(pValue>>8&255)};GIFEncoder.prototype.writePixels=function(){var enc=new LZWEncoder(this.width,this.height,this.indexedPixels,this.colorDepth);enc.encode(this.out)};GIFEncoder.prototype.stream=function(){return this.out};module.exports=GIFEncoder},{\"./LZWEncoder.js\":2,\"./TypedNeuQuant.js\":3}],2:[function(require,module,exports){var EOF=-1;var BITS=12;var HSIZE=5003;var masks=[0,1,3,7,15,31,63,127,255,511,1023,2047,4095,8191,16383,32767,65535];function LZWEncoder(width,height,pixels,colorDepth){var initCodeSize=Math.max(2,colorDepth);var accum=new Uint8Array(256);var htab=new Int32Array(HSIZE);var codetab=new Int32Array(HSIZE);var cur_accum,cur_bits=0;var a_count;var free_ent=0;var maxcode;var clear_flg=false;var g_init_bits,ClearCode,EOFCode;function char_out(c,outs){accum[a_count++]=c;if(a_count>=254)flush_char(outs)}function cl_block(outs){cl_hash(HSIZE);free_ent=ClearCode+2;clear_flg=true;output(ClearCode,outs)}function cl_hash(hsize){for(var i=0;i<hsize;++i)htab[i]=-1}function compress(init_bits,outs){var fcode,c,i,ent,disp,hsize_reg,hshift;g_init_bits=init_bits;clear_flg=false;n_bits=g_init_bits;maxcode=MAXCODE(n_bits);ClearCode=1<<init_bits-1;EOFCode=ClearCode+1;free_ent=ClearCode+2;a_count=0;ent=nextPixel();hshift=0;for(fcode=HSIZE;fcode<65536;fcode*=2)++hshift;hshift=8-hshift;hsize_reg=HSIZE;cl_hash(hsize_reg);output(ClearCode,outs);outer_loop:while((c=nextPixel())!=EOF){fcode=(c<<BITS)+ent;i=c<<hshift^ent;if(htab[i]===fcode){ent=codetab[i];continue}else if(htab[i]>=0){disp=hsize_reg-i;if(i===0)disp=1;do{if((i-=disp)<0)i+=hsize_reg;if(htab[i]===fcode){ent=codetab[i];continue outer_loop}}while(htab[i]>=0)}output(ent,outs);ent=c;if(free_ent<1<<BITS){codetab[i]=free_ent++;htab[i]=fcode}else{cl_block(outs)}}output(ent,outs);output(EOFCode,outs)}function encode(outs){outs.writeByte(initCodeSize);remaining=width*height;curPixel=0;compress(initCodeSize+1,outs);outs.writeByte(0)}function flush_char(outs){if(a_count>0){outs.writeByte(a_count);outs.writeBytes(accum,0,a_count);a_count=0}}function MAXCODE(n_bits){return(1<<n_bits)-1}function nextPixel(){if(remaining===0)return EOF;--remaining;var pix=pixels[curPixel++];return pix&255}function output(code,outs){cur_accum&=masks[cur_bits];if(cur_bits>0)cur_accum|=code<<cur_bits;else cur_accum=code;cur_bits+=n_bits;while(cur_bits>=8){char_out(cur_accum&255,outs);cur_accum>>=8;cur_bits-=8}if(free_ent>maxcode||clear_flg){if(clear_flg){maxcode=MAXCODE(n_bits=g_init_bits);clear_flg=false}else{++n_bits;if(n_bits==BITS)maxcode=1<<BITS;else maxcode=MAXCODE(n_bits)}}if(code==EOFCode){while(cur_bits>0){char_out(cur_accum&255,outs);cur_accum>>=8;cur_bits-=8}flush_char(outs)}}this.encode=encode}module.exports=LZWEncoder},{}],3:[function(require,module,exports){var ncycles=100;var netsize=256;var maxnetpos=netsize-1;var netbiasshift=4;var intbiasshift=16;var intbias=1<<intbiasshift;var gammashift=10;var gamma=1<<gammashift;var betashift=10;var beta=intbias>>betashift;var betagamma=intbias<<gammashift-betashift;var initrad=netsize>>3;var radiusbiasshift=6;var radiusbias=1<<radiusbiasshift;var initradius=initrad*radiusbias;var radiusdec=30;var alphabiasshift=10;var initalpha=1<<alphabiasshift;var alphadec;var radbiasshift=8;var radbias=1<<radbiasshift;var alpharadbshift=alphabiasshift+radbiasshift;var alpharadbias=1<<alpharadbshift;var prime1=499;var prime2=491;var prime3=487;var prime4=503;var minpicturebytes=3*prime4;function NeuQuant(pixels,samplefac){var network;var netindex;var bias;var freq;var radpower;function init(){network=[];netindex=new Int32Array(256);bias=new Int32Array(netsize);freq=new Int32Array(netsize);radpower=new Int32Array(netsize>>3);var i,v;for(i=0;i<netsize;i++){v=(i<<netbiasshift+8)/netsize;network[i]=new Float64Array([v,v,v,0]);freq[i]=intbias/netsize;bias[i]=0}}function unbiasnet(){for(var i=0;i<netsize;i++){network[i][0]>>=netbiasshift;network[i][1]>>=netbiasshift;network[i][2]>>=netbiasshift;network[i][3]=i}}function altersingle(alpha,i,b,g,r){network[i][0]-=alpha*(network[i][0]-b)/initalpha;network[i][1]-=alpha*(network[i][1]-g)/initalpha;network[i][2]-=alpha*(network[i][2]-r)/initalpha}function alterneigh(radius,i,b,g,r){var lo=Math.abs(i-radius);var hi=Math.min(i+radius,netsize);var j=i+1;var k=i-1;var m=1;var p,a;while(j<hi||k>lo){a=radpower[m++];if(j<hi){p=network[j++];p[0]-=a*(p[0]-b)/alpharadbias;p[1]-=a*(p[1]-g)/alpharadbias;p[2]-=a*(p[2]-r)/alpharadbias}if(k>lo){p=network[k--];p[0]-=a*(p[0]-b)/alpharadbias;p[1]-=a*(p[1]-g)/alpharadbias;p[2]-=a*(p[2]-r)/alpharadbias}}}function contest(b,g,r){var bestd=~(1<<31);var bestbiasd=bestd;var bestpos=-1;var bestbiaspos=bestpos;var i,n,dist,biasdist,betafreq;for(i=0;i<netsize;i++){n=network[i];dist=Math.abs(n[0]-b)+Math.abs(n[1]-g)+Math.abs(n[2]-r);if(dist<bestd){bestd=dist;bestpos=i}biasdist=dist-(bias[i]>>intbiasshift-netbiasshift);if(biasdist<bestbiasd){bestbiasd=biasdist;bestbiaspos=i}betafreq=freq[i]>>betashift;freq[i]-=betafreq;bias[i]+=betafreq<<gammashift}freq[bestpos]+=beta;bias[bestpos]-=betagamma;return bestbiaspos}function inxbuild(){var i,j,p,q,smallpos,smallval,previouscol=0,startpos=0;for(i=0;i<netsize;i++){p=network[i];smallpos=i;smallval=p[1];for(j=i+1;j<netsize;j++){q=network[j];if(q[1]<smallval){smallpos=j;smallval=q[1]}}q=network[smallpos];if(i!=smallpos){j=q[0];q[0]=p[0];p[0]=j;j=q[1];q[1]=p[1];p[1]=j;j=q[2];q[2]=p[2];p[2]=j;j=q[3];q[3]=p[3];p[3]=j}if(smallval!=previouscol){netindex[previouscol]=startpos+i>>1;for(j=previouscol+1;j<smallval;j++)netindex[j]=i;previouscol=smallval;startpos=i}}netindex[previouscol]=startpos+maxnetpos>>1;for(j=previouscol+1;j<256;j++)netindex[j]=maxnetpos}function inxsearch(b,g,r){var a,p,dist;var bestd=1e3;var best=-1;var i=netindex[g];var j=i-1;while(i<netsize||j>=0){if(i<netsize){p=network[i];dist=p[1]-g;if(dist>=bestd)i=netsize;else{i++;if(dist<0)dist=-dist;a=p[0]-b;if(a<0)a=-a;dist+=a;if(dist<bestd){a=p[2]-r;if(a<0)a=-a;dist+=a;if(dist<bestd){bestd=dist;best=p[3]}}}}if(j>=0){p=network[j];dist=g-p[1];if(dist>=bestd)j=-1;else{j--;if(dist<0)dist=-dist;a=p[0]-b;if(a<0)a=-a;dist+=a;if(dist<bestd){a=p[2]-r;if(a<0)a=-a;dist+=a;if(dist<bestd){bestd=dist;best=p[3]}}}}}return best}function learn(){var i;var lengthcount=pixels.length;var alphadec=30+(samplefac-1)/3;var samplepixels=lengthcount/(3*samplefac);var delta=~~(samplepixels/ncycles);var alpha=initalpha;var radius=initradius;var rad=radius>>radiusbiasshift;if(rad<=1)rad=0;for(i=0;i<rad;i++)radpower[i]=alpha*((rad*rad-i*i)*radbias/(rad*rad));var step;if(lengthcount<minpicturebytes){samplefac=1;step=3}else if(lengthcount%prime1!==0){step=3*prime1}else if(lengthcount%prime2!==0){step=3*prime2}else if(lengthcount%prime3!==0){step=3*prime3}else{step=3*prime4}var b,g,r,j;var pix=0;i=0;while(i<samplepixels){b=(pixels[pix]&255)<<netbiasshift;g=(pixels[pix+1]&255)<<netbiasshift;r=(pixels[pix+2]&255)<<netbiasshift;j=contest(b,g,r);altersingle(alpha,j,b,g,r);if(rad!==0)alterneigh(rad,j,b,g,r);pix+=step;if(pix>=lengthcount)pix-=lengthcount;i++;if(delta===0)delta=1;if(i%delta===0){alpha-=alpha/alphadec;radius-=radius/radiusdec;rad=radius>>radiusbiasshift;if(rad<=1)rad=0;for(j=0;j<rad;j++)radpower[j]=alpha*((rad*rad-j*j)*radbias/(rad*rad))}}}function buildColormap(){init();learn();unbiasnet();inxbuild()}this.buildColormap=buildColormap;function getColormap(){var map=[];var index=[];for(var i=0;i<netsize;i++)index[network[i][3]]=i;var k=0;for(var l=0;l<netsize;l++){var j=index[l];map[k++]=network[j][0];map[k++]=network[j][1];map[k++]=network[j][2]}return map}this.getColormap=getColormap;this.lookupRGB=inxsearch}module.exports=NeuQuant},{}],4:[function(require,module,exports){var GIFEncoder,renderFrame;GIFEncoder=require(\"./GIFEncoder.js\");renderFrame=function(frame){var encoder,page,stream,transfer;encoder=new GIFEncoder(frame.width,frame.height);if(frame.index===0){encoder.writeHeader()}else{encoder.firstFrame=false}encoder.setTransparent(frame.transparent);encoder.setRepeat(frame.repeat);encoder.setDelay(frame.delay);encoder.setQuality(frame.quality);encoder.setDither(frame.dither);encoder.setGlobalPalette(frame.globalPalette);encoder.addFrame(frame.data);if(frame.last){encoder.finish()}if(frame.globalPalette===true){frame.globalPalette=encoder.getGlobalPalette()}stream=encoder.stream();frame.data=stream.pages;frame.cursor=stream.cursor;frame.pageSize=stream.constructor.pageSize;if(frame.canTransfer){transfer=function(){var i,len,ref,results;ref=frame.data;results=[];for(i=0,len=ref.length;i<len;i++){page=ref[i];results.push(page.buffer)}return results}();return self.postMessage(frame,transfer)}else{return self.postMessage(frame)}};self.onmessage=function(event){return renderFrame(event.data)}},{\"./GIFEncoder.js\":1}]},{},[4]);\n//# sourceMappingURL=gif.worker.js.map\n";
"use strict";
// Chroma Key -> Transparent GIF / PNG
// No build step needed at runtime: this file is pre-compiled to app.js.
// Everything here runs locally in the browser. No ffmpeg, no server-side
// processing, no uploads. gif.js (vendor/gif.js + vendor/gif.worker.js)
// is the only third-party piece, and it ships inside this project.
// ---------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------
function $(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Missing #${id}`);
    return el;
}
function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
}
function baseName(fileName) {
    const dot = fileName.lastIndexOf(".");
    return dot > 0 ? fileName.slice(0, dot) : fileName;
}
function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return [r, g, b];
}
function rgbToHex(r, g, b) {
    const h = (n) => n.toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
}
function seekTo(video, time) {
    return new Promise((resolve) => {
        // If we're already effectively at this time (e.g. the very first frame,
        // right after the initial load-time seek to 0), the browser won't fire
        // a "seeked" event because nothing actually changes - so don't wait for one.
        if (Math.abs(video.currentTime - time) < 0.015) {
            resolve();
            return;
        }
        let settled = false;
        const finish = () => {
            if (settled)
                return;
            settled = true;
            video.removeEventListener("seeked", onSeeked);
            clearTimeout(timer);
            resolve();
        };
        const onSeeked = () => finish();
        // Safety net: some browsers silently decline to fire "seeked" when two
        // requested times decode to the same underlying frame. Never hang forever.
        const timer = setTimeout(finish, 600);
        video.addEventListener("seeked", onSeeked);
        video.currentTime = time;
    });
}
// A color that's extremely unlikely to occur in real footage. Keyed-out
// pixels get painted this exact color, then gif.js is told to treat this
// color as the transparent index. This sidesteps any ambiguity about how
// alpha channels are (or aren't) handled during GIF quantization.
const MAGIC_TRANSPARENT = [255, 3, 218];
const MAGIC_HEX = rgbToHex(...MAGIC_TRANSPARENT); // for CSS/canvas use
// gif.js's encoder does raw bitwise math on this value (c & 0xFF0000, etc).
// JS parses "0x01fe03" as a number automatically; it does NOT parse "#01fe03" -
// that silently becomes NaN -> 0, which pointed the "transparent" index at
// whatever palette entry was closest to black instead of our marker color.
const MAGIC_HEX_GIFJS = `0x${MAGIC_HEX.slice(1)}`;
const state = {
    file: null,
    mediaType: null,
    mediaUrl: null,
    keyColor: null,
    tolerance: 28,
    feather: 12,
    fps: 12,
    maxWidth: 480,
    quality: 8,
    glow: false,
    glowStrength: 40,
    previewBg: "checker",
    previewBgCustom: "#3355ff",
};
// ---------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------
const dropzone = $("dropzone");
const fileInput = $("fileInput");
const browseBtn = $("browseBtn");
const fileNameEl = $("fileName");
const sourceVideo = $("sourceVideo");
const previewCanvas = $("previewCanvas");
const previewCtx = previewCanvas.getContext("2d", { willReadFrequently: true });
const pickColorBtn = $("pickColorBtn");
const swatch = $("swatch");
const swatchHex = $("swatchHex");
const clickHint = $("clickHint");
const toleranceSlider = $("tolerance");
const toleranceVal = $("toleranceVal");
const featherSlider = $("feather");
const featherVal = $("featherVal");
const glowToggle = $("glowToggle");
const glowStrengthSlider = $("glowStrength");
const glowStrengthVal = $("glowStrengthVal");
const bgSwatchBtns = Array.from(document.querySelectorAll(".bgSwatchBtn[data-bg]"));
const bgSwatchKeyPreview = $("bgSwatchKeyPreview");
const bgCustomColor = $("bgCustomColor");
const fpsQualityGroup = $("fpsQualityGroup");
const fpsSlider = $("fps");
const fpsVal = $("fpsVal");
const widthSlider = $("maxWidth");
const widthVal = $("maxWidthVal");
const qualitySlider = $("quality");
const qualityVal = $("qualityVal");
const convertBtn = $("convertBtn");
const progressWrap = $("progressWrap");
const progressBar = $("progressBar");
const progressLabel = $("progressLabel");
const statusEl = $("status");
let rawFrameData = null; // first-frame/image pixels, undisturbed
let sourceImageEl = null;
// ---------------------------------------------------------------------
// File loading (drag & drop + browse)
// ---------------------------------------------------------------------
function setStatus(msg, tone = "idle") {
    statusEl.textContent = msg;
    statusEl.dataset.tone = tone;
}
["dragenter", "dragover"].forEach((evt) => dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add("dragActive");
}));
["dragleave", "drop"].forEach((evt) => dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragActive");
}));
dropzone.addEventListener("drop", (e) => {
    var _a, _b;
    const f = (_b = (_a = e.dataTransfer) === null || _a === void 0 ? void 0 : _a.files) === null || _b === void 0 ? void 0 : _b[0];
    if (f)
        loadFile(f);
});
dropzone.addEventListener("click", () => fileInput.click());
browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    fileInput.click();
});
fileInput.addEventListener("change", () => {
    var _a;
    const f = (_a = fileInput.files) === null || _a === void 0 ? void 0 : _a[0];
    if (f)
        loadFile(f);
});
function detectMediaType(file) {
    if (file.type.includes("video") || /\.mp4$/i.test(file.name))
        return "video";
    if (file.type.startsWith("image/") || /\.(png|jpe?g|webp|bmp)$/i.test(file.name))
        return "image";
    return null;
}
function loadFile(file) {
    const mediaType = detectMediaType(file);
    if (!mediaType) {
        setStatus("That doesn't look like a video or image file. Drop an .mp4 or an image instead.", "error");
        return;
    }
    state.file = file;
    state.mediaType = mediaType;
    state.keyColor = null;
    rawFrameData = null;
    sourceImageEl = null;
    swatch.style.background = "transparent";
    swatchHex.textContent = "none picked yet";
    fileNameEl.textContent = file.name;
    if (state.mediaUrl)
        URL.revokeObjectURL(state.mediaUrl);
    state.mediaUrl = URL.createObjectURL(file);
    convertBtn.disabled = true;
    dropzone.classList.add("hasFile");
    // fps/quality only make sense for GIF (video) output.
    fpsQualityGroup.hidden = mediaType === "image";
    convertBtn.textContent = mediaType === "video" ? "Convert & save as GIF" : "Remove background & save as PNG";
    if (mediaType === "video") {
        sourceVideo.src = state.mediaUrl;
        setStatus("Loading first frame…", "busy");
    }
    else {
        setStatus("Loading image…", "busy");
        const img = new Image();
        img.onload = () => {
            sourceImageEl = img;
            drawFirstImageFrame();
            setStatus("Image loaded. Pick the color you want to remove.", "idle");
        };
        img.onerror = () => {
            setStatus("Couldn't load that image.", "error");
        };
        img.src = state.mediaUrl;
    }
}
sourceVideo.addEventListener("loadeddata", async () => {
    if (state.mediaType !== "video")
        return;
    await seekTo(sourceVideo, 0);
    drawFirstFrame();
    setStatus("Frame loaded. Pick the color you want to remove.", "idle");
});
function drawFirstFrame() {
    const vw = sourceVideo.videoWidth;
    const vh = sourceVideo.videoHeight;
    previewCanvas.width = vw;
    previewCanvas.height = vh;
    previewCtx.drawImage(sourceVideo, 0, 0, vw, vh);
    rawFrameData = previewCtx.getImageData(0, 0, vw, vh);
    renderPreviewWithKey();
}
function drawFirstImageFrame() {
    if (!sourceImageEl)
        return;
    const iw = sourceImageEl.naturalWidth;
    const ih = sourceImageEl.naturalHeight;
    previewCanvas.width = iw;
    previewCanvas.height = ih;
    previewCtx.drawImage(sourceImageEl, 0, 0, iw, ih);
    rawFrameData = previewCtx.getImageData(0, 0, iw, ih);
    renderPreviewWithKey();
}
// ---------------------------------------------------------------------
// Color picking: native EyeDropper if available, click-to-pick fallback
// ---------------------------------------------------------------------
const hasEyeDropper = typeof EyeDropper !== "undefined";
if (!hasEyeDropper) {
    clickHint.hidden = false;
    pickColorBtn.textContent = "Click the frame below to pick a color";
    pickColorBtn.disabled = true;
}
pickColorBtn.addEventListener("click", async () => {
    if (!hasEyeDropper)
        return;
    try {
        const dropper = new EyeDropper();
        const result = await dropper.open();
        setKeyColor(hexToRgb(result.sRGBHex));
    }
    catch {
        // user cancelled the eyedropper - no-op
    }
});
previewCanvas.addEventListener("click", (e) => {
    if (!rawFrameData)
        return;
    const rect = previewCanvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * previewCanvas.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * previewCanvas.height);
    const idx = (clamp(y, 0, previewCanvas.height - 1) * previewCanvas.width + clamp(x, 0, previewCanvas.width - 1)) * 4;
    const r = rawFrameData.data[idx];
    const g = rawFrameData.data[idx + 1];
    const b = rawFrameData.data[idx + 2];
    setKeyColor([r, g, b]);
});
function setKeyColor(rgb) {
    var _a;
    state.keyColor = rgb;
    const hex = rgbToHex(...rgb);
    swatch.style.background = hex;
    swatchHex.textContent = hex;
    bgSwatchKeyPreview.style.background = hex;
    (_a = bgSwatchKeyPreview.closest("button")) === null || _a === void 0 ? void 0 : _a.removeAttribute("disabled");
    convertBtn.disabled = !state.file;
    renderPreviewWithKey();
}
// ---------------------------------------------------------------------
// Chroma key core: continuous alpha mask (used for preview, PNG and,
// after binarizing, GIF frames too)
// ---------------------------------------------------------------------
function colorDistance(r, g, b, key) {
    const dr = r - key[0];
    const dg = g - key[1];
    const db = b - key[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
}
// Applies chroma key to a copy of `src`, producing a *real* alpha channel
// (not gif.js's binary color-key trick). Fully transparent inside the hard
// cut, a smooth ramp across the feather band, fully opaque beyond it.
function applyChromaKeyAlpha(src, key, tolerancePct, featherPct) {
    const out = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
    const data = out.data;
    // Map 0-100 UI sliders onto a useful distance range in RGB space (max ~441).
    const hardCut = (tolerancePct / 100) * 200;
    const featherRange = (featherPct / 100) * 120 + 1;
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const dist = colorDistance(r, g, b, key);
        if (dist <= hardCut) {
            data[i + 3] = 0;
        }
        else if (dist <= hardCut + featherRange) {
            const t = (dist - hardCut) / featherRange; // 0 (fully keyed) -> 1 (fully opaque)
            data[i + 3] = Math.round(t * 255);
        }
        // else: beyond the feather band, leave the original (opaque) alpha alone.
    }
    return out;
}
// The cut-out subject on its own transparent canvas.
function buildSubjectCanvas(raw, key, tolerancePct, featherPct) {
    const alphaData = applyChromaKeyAlpha(raw, key, tolerancePct, featherPct);
    const c = document.createElement("canvas");
    c.width = raw.width;
    c.height = raw.height;
    c.getContext("2d").putImageData(alphaData, 0, 0);
    return c;
}
// A soft, blurred halo shaped like the subject but filled with the removed
// key color - this is what hides rough/jagged cutout edges.
function buildGlowCanvas(subjectCanvas, keyColor, strengthPct) {
    const w = subjectCanvas.width;
    const h = subjectCanvas.height;
    const keyHex = rgbToHex(...keyColor);
    // Silhouette: same alpha shape as the subject, flat-filled with the key color.
    const silhouette = document.createElement("canvas");
    silhouette.width = w;
    silhouette.height = h;
    const sCtx = silhouette.getContext("2d");
    sCtx.drawImage(subjectCanvas, 0, 0);
    sCtx.globalCompositeOperation = "source-in";
    sCtx.fillStyle = keyHex;
    sCtx.fillRect(0, 0, w, h);
    sCtx.globalCompositeOperation = "source-over";
    // Blur the silhouette so it spreads into a soft halo past the subject edge.
    const blurPx = 2 + (strengthPct / 100) * 28; // ~2-30px
    const glow = document.createElement("canvas");
    glow.width = w;
    glow.height = h;
    const gCtx = glow.getContext("2d");
    gCtx.filter = `blur(${blurPx}px)`;
    gCtx.drawImage(silhouette, 0, 0);
    gCtx.filter = "none";
    return glow;
}
// Full pipeline: subject cutout + optional colored glow, composited onto a
// transparent canvas. Used by the live preview, GIF frame export and PNG
// export alike, so all three always match.
function renderKeyedComposite(raw, key, tolerancePct, featherPct, glowEnabled, glowStrengthPct) {
    const subject = buildSubjectCanvas(raw, key, tolerancePct, featherPct);
    const out = document.createElement("canvas");
    out.width = raw.width;
    out.height = raw.height;
    const ctx = out.getContext("2d");
    if (glowEnabled) {
        const glow = buildGlowCanvas(subject, key, glowStrengthPct);
        const glowOpacity = 0.55 + (glowStrengthPct / 100) * 0.45; // 0.55-1.0
        ctx.globalAlpha = glowOpacity;
        ctx.drawImage(glow, 0, 0);
        ctx.globalAlpha = 1;
    }
    ctx.drawImage(subject, 0, 0);
    return out;
}
// gif.js only supports binary transparency (via color-keying, not real
// alpha). A flat 50% cutoff turns any smooth gradient - most importantly the
// blurred glow - into a hard-edged, flat-colored blob. Ordered (Bayer 4x4)
// dithering instead scatters the opaque/transparent decision per pixel with
// a density that tracks the original alpha, so a fade reads as a fading
// stipple instead of a cliff. The pattern is fixed to pixel position (not
// randomized per frame), so it stays stable across frames instead of
// flickering/sparkling during playback.
const BAYER_4X4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
];
function binarizeForGif(img) {
    const data = img.data;
    const width = img.width;
    for (let i = 0; i < data.length; i += 4) {
        const pixelIndex = i / 4;
        const x = pixelIndex % width;
        const y = Math.floor(pixelIndex / width);
        // Each Bayer cell maps to an evenly-spaced threshold in (0, 1).
        const threshold = (BAYER_4X4[y % 4][x % 4] + 0.5) / 16;
        const alpha01 = data[i + 3] / 255;
        if (alpha01 < threshold) {
            data[i] = MAGIC_TRANSPARENT[0];
            data[i + 1] = MAGIC_TRANSPARENT[1];
            data[i + 2] = MAGIC_TRANSPARENT[2];
        }
        data[i + 3] = 255;
    }
}
// ---------------------------------------------------------------------
// Live "what will be removed" preview (checkerboard = transparent)
// ---------------------------------------------------------------------
function renderPreviewWithKey() {
    if (!rawFrameData)
        return;
    const w = previewCanvas.width;
    const h = previewCanvas.height;
    if (!state.keyColor) {
        previewCtx.putImageData(rawFrameData, 0, 0);
        return;
    }
    drawPreviewBackground(previewCtx, w, h);
    const composite = renderKeyedComposite(rawFrameData, state.keyColor, state.tolerance, state.feather, state.glow, state.glowStrength);
    previewCtx.drawImage(composite, 0, 0);
}
// Test-only backdrop behind the preview cutout - lets you check the edges
// (and the glow) against whatever background you actually plan to use.
// Purely cosmetic: never affects the exported GIF/PNG, which stay transparent.
function drawPreviewBackground(ctx, w, h) {
    switch (state.previewBg) {
        case "white":
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
            break;
        case "black":
            ctx.fillStyle = "#000000";
            ctx.fillRect(0, 0, w, h);
            break;
        case "keycolor":
            ctx.fillStyle = state.keyColor ? rgbToHex(...state.keyColor) : "#000000";
            ctx.fillRect(0, 0, w, h);
            break;
        case "custom":
            ctx.fillStyle = state.previewBgCustom;
            ctx.fillRect(0, 0, w, h);
            break;
        case "checker":
        default:
            drawCheckerboard(ctx, w, h);
            break;
    }
}
function drawCheckerboard(ctx, w, h) {
    const size = 12;
    for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
            const even = ((x / size) + (y / size)) % 2 === 0;
            ctx.fillStyle = even ? "#2a2d34" : "#1c1e23";
            ctx.fillRect(x, y, size, size);
        }
    }
}
function setPreviewBg(bg) {
    state.previewBg = bg;
    bgSwatchBtns.forEach((b) => b.classList.toggle("active", b.dataset.bg === bg));
    bgCustomColor.classList.toggle("active", bg === "custom");
    renderPreviewWithKey();
}
// ---------------------------------------------------------------------
// Slider wiring
// ---------------------------------------------------------------------
function wireSlider(slider, label, onChange, suffix = "") {
    const update = () => {
        label.textContent = `${slider.value}${suffix}`;
        onChange(Number(slider.value));
    };
    slider.addEventListener("input", update);
    update();
}
wireSlider(toleranceSlider, toleranceVal, (n) => {
    state.tolerance = n;
    renderPreviewWithKey();
});
wireSlider(featherSlider, featherVal, (n) => {
    state.feather = n;
    renderPreviewWithKey();
});
wireSlider(glowStrengthSlider, glowStrengthVal, (n) => {
    state.glowStrength = n;
    renderPreviewWithKey();
});
wireSlider(fpsSlider, fpsVal, (n) => (state.fps = n), " fps");
wireSlider(widthSlider, widthVal, (n) => (state.maxWidth = n), "px");
wireSlider(qualitySlider, qualityVal, (n) => (state.quality = n));
glowToggle.addEventListener("change", () => {
    state.glow = glowToggle.checked;
    glowStrengthSlider.disabled = !state.glow;
    renderPreviewWithKey();
});
glowStrengthSlider.disabled = !state.glow;
bgSwatchBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        const bg = btn.dataset.bg;
        if (bg)
            setPreviewBg(bg);
    });
});
bgCustomColor.addEventListener("input", () => {
    state.previewBgCustom = bgCustomColor.value;
    setPreviewBg("custom");
});
setPreviewBg(state.previewBg); // sync active-swatch styling on load
// ---------------------------------------------------------------------
// Conversion
// ---------------------------------------------------------------------
convertBtn.addEventListener("click", () => {
    void convert();
});
async function convert() {
    if (!state.file || !state.keyColor)
        return;
    convertBtn.disabled = true;
    progressWrap.hidden = false;
    progressBar.style.width = "0%";
    progressLabel.textContent = state.mediaType === "video" ? "Reading video…" : "Preparing image…";
    setStatus("Converting…", "busy");
    try {
        if (state.mediaType === "video") {
            await runVideoConversion();
        }
        else {
            await runImageConversion();
        }
    }
    catch (err) {
        console.error(err);
        setStatus(`Conversion failed: ${err instanceof Error ? err.message : String(err)}`, "error");
        convertBtn.disabled = false;
    }
}
// -------- Video -> GIF --------
async function runVideoConversion() {
    const keyColor = state.keyColor;
    const duration = sourceVideo.duration;
    if (!isFinite(duration) || duration <= 0) {
        setStatus("Couldn't read a duration for this video.", "error");
        convertBtn.disabled = false;
        return;
    }
    const scale = Math.min(1, state.maxWidth / sourceVideo.videoWidth);
    const outW = Math.max(1, Math.round(sourceVideo.videoWidth * scale));
    const outH = Math.max(1, Math.round(sourceVideo.videoHeight * scale));
    const work = document.createElement("canvas");
    work.width = outW;
    work.height = outH;
    const workCtx = work.getContext("2d", { willReadFrequently: true });
    const workerBlobUrl = URL.createObjectURL(new Blob([GIF_WORKER_SRC], { type: "application/javascript" }));
    const gif = new GIF({
        workers: 2,
        quality: state.quality,
        workerScript: workerBlobUrl,
        width: outW,
        height: outH,
        transparent: MAGIC_HEX_GIFJS,
        dither: false,
        repeat: 0,
    });
    const frameDelay = Math.round(1000 / state.fps);
    const totalFrames = Math.max(1, Math.floor(duration * state.fps));
    for (let i = 0; i < totalFrames; i++) {
        const t = Math.min(duration - 1e-3, i / state.fps);
        await seekTo(sourceVideo, t);
        workCtx.drawImage(sourceVideo, 0, 0, outW, outH);
        const frame = workCtx.getImageData(0, 0, outW, outH);
        const composite = renderKeyedComposite(frame, keyColor, state.tolerance, state.feather, state.glow, state.glowStrength);
        const compositeData = composite.getContext("2d").getImageData(0, 0, outW, outH);
        binarizeForGif(compositeData);
        workCtx.putImageData(compositeData, 0, 0);
        gif.addFrame(work, { delay: frameDelay, copy: true });
        const pct = Math.round(((i + 1) / totalFrames) * 45); // reading = first 45%
        progressBar.style.width = `${pct}%`;
        progressLabel.textContent = `Reading frame ${i + 1} / ${totalFrames}`;
    }
    gif.on("progress", (p) => {
        const pct = 45 + Math.round(p * 55); // encoding = remaining 55%
        progressBar.style.width = `${pct}%`;
        progressLabel.textContent = `Encoding GIF… ${Math.round(p * 100)}%`;
    });
    gif.on("finished", (blob) => {
        progressBar.style.width = "100%";
        progressLabel.textContent = "Done";
        downloadBlob(blob, `${baseName(state.file.name)}.gif`);
        setStatus("Saved. Check your downloads folder.", "ok");
        convertBtn.disabled = false;
        URL.revokeObjectURL(workerBlobUrl);
    });
    gif.render();
}
// -------- Still image -> PNG --------
async function runImageConversion() {
    if (!sourceImageEl || !state.keyColor) {
        convertBtn.disabled = false;
        return;
    }
    progressLabel.textContent = "Removing background…";
    progressBar.style.width = "30%";
    const iw = sourceImageEl.naturalWidth;
    const ih = sourceImageEl.naturalHeight;
    const scale = Math.min(1, state.maxWidth / iw);
    const outW = Math.max(1, Math.round(iw * scale));
    const outH = Math.max(1, Math.round(ih * scale));
    const work = document.createElement("canvas");
    work.width = outW;
    work.height = outH;
    const workCtx = work.getContext("2d", { willReadFrequently: true });
    workCtx.drawImage(sourceImageEl, 0, 0, outW, outH);
    const frame = workCtx.getImageData(0, 0, outW, outH);
    progressBar.style.width = "60%";
    progressLabel.textContent = "Rendering…";
    // Real (non-binary) alpha, since PNG - unlike GIF - supports full transparency.
    const composite = renderKeyedComposite(frame, state.keyColor, state.tolerance, state.feather, state.glow, state.glowStrength);
    composite.toBlob((blob) => {
        if (!blob) {
            setStatus("Could not create the PNG.", "error");
            convertBtn.disabled = false;
            return;
        }
        progressBar.style.width = "100%";
        progressLabel.textContent = "Done";
        downloadBlob(blob, `${baseName(state.file.name)}.png`);
        setStatus("Saved. Check your downloads folder.", "ok");
        convertBtn.disabled = false;
    }, "image/png");
}
function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}
