import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const crcTable = Array.from({length: 256}, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const tag = Buffer.from(type);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tag, data])));
  return Buffer.concat([size, tag, data, crc]);
}
function icon(n) {
  const raw = Buffer.alloc((n*4+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const dx = (x/n-.5)*2;
    const dy = (y/n-.5)*2;
    const r = Math.hypot(dx,dy);
    const ring = Math.abs(r-.73)<.025 || Math.abs(r-.55)<.016;
    const orbit = Math.abs(Math.hypot((dx*.86+dy*.5)/.55,(-dx*.5+dy*.86)/.19)-1)<.07;
    const core = r<.28;
    const glow = Math.max(0,1-r)*20;
    const color = ring || orbit ? [69,232,182] : core ? [29+45*(1-r/.28),174+45*(1-r/.28),137+48*(1-r/.28)] : [9+glow*.3,22+glow,32+glow*.8];
    const p = y*(n*4+1)+1+x*4;
    raw[p]=color[0]; raw[p+1]=color[1]; raw[p+2]=color[2]; raw[p+3]=255;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(n,0); header.writeUInt32BE(n,4); header[8]=8; header[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
mkdirSync('public',{recursive:true});
for (const n of [192,512]) writeFileSync('public/icon-'+n+'.png',icon(n));

