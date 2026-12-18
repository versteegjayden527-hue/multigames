/* Canonical, browser-compatible 16 kHz, mono, signed PCM WAV. */
(function(root,factory){const v=factory();if(typeof module==="object"&&module.exports)module.exports=v;else root.VoiceCodec=v})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const RATE=16000,MAX_SECONDS=8,MAX_FRAMES=RATE*MAX_SECONDS,MAX_BYTES=44+MAX_FRAMES*2,MIN_FRAMES=RATE/20;
 function chars(view,at,text){for(let i=0;i<text.length;i++)view.setUint8(at+i,text.charCodeAt(i))}
 function match(view,at,text){for(let i=0;i<text.length;i++)if(view.getUint8(at+i)!==text.charCodeAt(i))return false;return true}
 function asBytes(data){if(data instanceof Uint8Array)return data;if(ArrayBuffer.isView(data))return new Uint8Array(data.buffer,data.byteOffset,data.byteLength);return new Uint8Array(data)}
 function validate(data){try{let b=asBytes(data);if(b.length<44+MIN_FRAMES*2||b.length>MAX_BYTES||(b.length-44)%2)return false;let v=new DataView(b.buffer,b.byteOffset,b.byteLength);return match(v,0,"RIFF")&&v.getUint32(4,true)===b.length-8&&match(v,8,"WAVE")&&match(v,12,"fmt ")&&v.getUint32(16,true)===16&&v.getUint16(20,true)===1&&v.getUint16(22,true)===1&&v.getUint32(24,true)===RATE&&v.getUint32(28,true)===RATE*2&&v.getUint16(32,true)===2&&v.getUint16(34,true)===16&&match(v,36,"data")&&v.getUint32(40,true)===b.length-44}catch{return false}}
 function encode(channels,sourceRate){if(!Array.isArray(channels)||!channels.length||!Number.isFinite(sourceRate)||sourceRate<1000)throw Error("Geen bruikbaar geluid.");let len=Math.min(...channels.map(c=>c.length)),frames=Math.min(MAX_FRAMES,Math.floor(len*RATE/sourceRate));if(frames<MIN_FRAMES)throw Error("De opname is te kort.");let samples=new Float32Array(frames),peak=0;
 for(let i=0;i<frames;i++){let p=i*sourceRate/RATE,j=Math.min(len-1,Math.floor(p)),k=Math.min(len-1,j+1),f=p-j,sum=0;for(let ch of channels){let a=Number.isFinite(ch[j])?ch[j]:0,b=Number.isFinite(ch[k])?ch[k]:0;sum+=a+(b-a)*f}let sample=sum/channels.length;samples[i]=sample;peak=Math.max(peak,Math.abs(sample))}
 let gain=peak>.001?Math.min(2,.92/peak):1,buffer=new ArrayBuffer(44+frames*2),v=new DataView(buffer);chars(v,0,"RIFF");v.setUint32(4,buffer.byteLength-8,true);chars(v,8,"WAVE");chars(v,12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);chars(v,36,"data");v.setUint32(40,frames*2,true);
 for(let i=0;i<frames;i++){let x=Math.max(-1,Math.min(1,samples[i]*gain));v.setInt16(44+2*i,Math.round(x<0?x*32768:x*32767),true)}return buffer
 }
 function audible(data){if(!validate(data))return false;const b=asBytes(data),v=new DataView(b.buffer,b.byteOffset,b.byteLength);let peak=0;for(let i=44;i<b.length;i+=2)peak=Math.max(peak,Math.abs(v.getInt16(i,true)));return peak>=32}
 function duration(data){return validate(data)?(asBytes(data).length-44)/(RATE*2):0}
 return {RATE,MAX_SECONDS,MAX_BYTES,encode,validate,audible,duration}
});
