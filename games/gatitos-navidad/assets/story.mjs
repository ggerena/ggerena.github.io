import {ART,C,SKIN,ICON,mkCanvas,box,blit,label,measure} from './pixel.mjs?v=10';

const W=360,H=640,SCALE=3,MID=W/2;
const LINK='ggerena.cl/games/gatitos-navidad/';
export const STORY_NAME='gatitos-navidad-story.png';
const WIN_ICONS=['gift','clock','ball','ring','star','chevron','sound','tree','heart','arrow','cat','flake','hand','ball','flame','hand','snowball','tree'];

export function storyCanvas({T,stacks,score,best,rec,nick,cover,wins=[],fail=null}){
  const won=cover?[]:Array.from(new Set(wins)).filter(i=>Number.isInteger(i)&&i>=0&&i<WIN_ICONS.length);
  const low=mkCanvas(W,H),g=low.getContext('2d');
  g.imageSmoothingEnabled=false;

  g.fillStyle=g.createPattern(ART.bg(),'repeat');
  g.fillRect(0,0,W,H);
  const glow=g.createRadialGradient(MID,H*.48,0,MID,H*.48,Math.hypot(W,H)*.54);
  glow.addColorStop(0,'#fff6d466');
  glow.addColorStop(.6,'#f0b45c12');
  glow.addColorStop(1,'#7a2f1b70');
  g.fillStyle=glow;
  g.fillRect(0,0,W,H);
  for(const [x,y,s] of [[24,86,2],[318,96,2],[14,372,1],[332,356,2],[30,450,1],[322,470,1]])blit(g,'flake',x,y,s);

  const title={edge:C.ink,drop:4,line:6,max:W-32};
  label(g,T.titleA.trim(),MID,T.htmlLang==='ja'||T.htmlLang==='zh-Hans'||T.htmlLang==='ko'?100:108,44,C.red,title);
  label(g,T.titleB.trim(),MID,144,34,C.pineL,title);

  box(g,34,156,292,204,SKIN.red,{drop:8,line:3,r:4,lip:5});
  box(g,45,167,270,181,SKIN.cream,{line:2,r:3,lip:5});
  if(cover){
    T.cardInvite.forEach((line,i)=>label(g,line,MID,246+i*44,32,i?C.redD:C.pine,{max:254}));
  }else if(won.length){
    label(g,nick,MID,187,21,C.red,{max:254});
    label(g,String(score),MID,247,64,C.pine,{edge:C.creamD,drop:4,line:5,max:254});
    label(g,T.points,MID,267,15,C.ink);
    label(g,T.bestLabel+best,MID,rec?282:288,15,C.redD);
    if(rec){
      const w=Math.min(230,Math.ceil(measure(g,T.newRec,16))+36);
      box(g,MID-w/2,291,w,23,SKIN.gold,{drop:2,line:2,r:3,lip:3});
      blit(g,'star',MID-w/2+6,296);
      blit(g,'star',MID+w/2-17,296);
      label(g,T.newRec,MID,307,16,C.ink,{max:w-34});
    }
    const slot=Math.min(20,228/won.length),total=Math.round(slot*won.length);
    box(g,MID-total/2-7,320,total+14,25,SKIN.pine,{drop:2,line:2,r:3,lip:3});
    won.forEach((idx,i)=>{
      const img=ICON[WIN_ICONS[idx]],side=Math.min(17,slot-1),s=Math.min(side/img.width,side/img.height);
      const w=Math.max(1,Math.round(img.width*s)),h=Math.max(1,Math.round(img.height*s));
      const cx=MID-total/2+slot*(i+.5),cy=332;
      g.drawImage(img,Math.round(cx-w/2),Math.round(cy-h/2),w,h);
    });
  }else{
    label(g,nick,MID,194,23,C.red,{max:254});
    label(g,String(score),MID,269,80,C.pine,{edge:C.creamD,drop:5,line:6,max:254});
    label(g,T.points,MID,297,17,C.ink);
    label(g,T.bestLabel+best,MID,rec?316:324,17,C.redD);
    if(rec){
      const w=Math.min(250,Math.ceil(measure(g,T.newRec,18))+44);
      box(g,MID-w/2,323,w,26,SKIN.gold,{drop:3,line:2,r:3,lip:3});
      blit(g,'star',MID-w/2+6,330);
      blit(g,'star',MID+w/2-17,330);
      label(g,T.newRec,MID,341,18,C.ink,{max:w-40});
    }
  }

  const floor=524;
  g.drawImage(ART.ground(),MID-192,floor-10,384,24);
  const figure=(key,turn,x,base,scale,rot=0)=>{
    const frame=stacks.get(key)(turn);
    const w=frame.width*scale,h=frame.height*scale;
    g.fillStyle='#2b142033';
    g.beginPath();
    g.ellipse(x,base-7,w*.4,7,0,0,Math.PI*2);
    g.fill();
    g.save();g.translate(Math.round(x),Math.round(base));g.rotate(rot);
    g.drawImage(frame,Math.round(-w/2),Math.round(-h),w,h);
    g.restore();
  };
  const gag=cover?-1:fail;
  if(gag===0){
    figure('fir',.4,282,floor-4,2);
    figure('catHatHappy',0,150,floor-36,2);
    figure('gift',-.2,150,floor+10,2.1);
    figure('gift2',.48,292,floor+10,1);
  }else if(gag===1){
    figure('fir',.4,292,floor-4,2,-.42);
    figure('catHatSad',0,150,floor+4,2);
    figure('gift',-.39,60,floor+8,2);
  }else if(gag===3){
    figure('fir',.4,92,floor-8,1.75);
    figure('gift',-.39,165,floor+2,1.6);
    figure('catUp',.16,242,floor+78,3.9,-.14);
  }else{
    figure('fir',.4,282,floor-4,2);
    figure('catHatHappy',0,158,floor+4,2);
    figure('gift',-.39,68,floor+8,2);
    figure('gift2',.48,292,floor+10,1);
  }

  const pill=Math.ceil(measure(g,LINK,15))+28;
  box(g,MID-pill/2,532,pill,24,SKIN.pine,{drop:3,line:2,r:4,lip:3});
  label(g,LINK,MID,548,15,C.cream);

  const card=mkCanvas(W*SCALE,H*SCALE),out=card.getContext('2d');
  out.imageSmoothingEnabled=false;
  out.drawImage(low,0,0,card.width,card.height);
  return card;
}

export async function storyFile(data){
  if(data.T.htmlLang==='ja')await document.fonts.load('16px "DotGothic16"').catch(()=>{});
  const card=storyCanvas(data);
  const blob=await new Promise((done,fail)=>card.toBlob(b=>b?done(b):fail(new Error('toBlob')),'image/png'));
  return new File([blob],STORY_NAME,{type:'image/png'});
}
