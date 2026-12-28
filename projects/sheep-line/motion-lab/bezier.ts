// The lab emits absolute M/L/Q/C/Z paths. Inspect the final cubics after
// trimming, not a set of samples along their arc or the unsliced source.
const token=/[A-Za-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
export function controls(d:string) {
  const data=d.match(token)??[];
  let anchors='',arms='',handles='',i=0,start='',last='';
  const point=()=>`${data[i++]},${data[i++]}`;
  function lever(a:string,b:string) {
    if(a===b) return;
    arms+=`M${a}L${b}`;
    handles+=`M${b}h0`;
  }
  while(i<data.length) {
    const op=data[i++];
    if(op==='Z') {last=start; continue;}
    if(!['M','L','Q','C'].includes(op)) throw new Error(`Unexpected motion path command: ${op}`);
    const a=op==='Q'||op==='C'?point():'';
    const b=op==='C'?point():a;
    const end=point();
    if(op==='M') start=end;
    if(a) {lever(last,a);lever(end,b);}
    anchors+=`M${end}h0`;
    last=end;
  }
  return {anchors,arms,handles};
}
