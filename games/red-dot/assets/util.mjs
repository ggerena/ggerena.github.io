// © Gery Gerena — https://ggerena.cl
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const ease=(k,dt)=>1-Math.exp(-k*dt);
