// Monotone cubic interpolation. Passing through a timing mark should not
// brake the pen unless the channel actually changes direction there.
type Key = [number,number];
export function channel(f:number,...keys:Key[]) {
  const i=keys.findIndex(([at])=>at>f);
  if(i<0) return keys.at(-1)![1];
  if(i===0) return keys[0][1];
  const slope=(j:number)=>(keys[j+1][1]-keys[j][1])/(keys[j+1][0]-keys[j][0]);
  const velocity=(j:number)=>{
    if(!j || j===keys.length-1) return 0;
    const a=slope(j-1),b=slope(j);
    return a*b>0 ? 2*a*b/(a+b) : 0;
  };
  const span=keys[i][0]-keys[i-1][0], u=(f-keys[i-1][0])/span;
  return keys[i-1][1]+(keys[i][1]-keys[i-1][1])*u*u*(3-2*u) +
    span*u*(1-u)*((1-u)*velocity(i-1)-u*velocity(i));
}
