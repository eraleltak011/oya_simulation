'use strict';
// Short movements a resident makes on one line of an event: write act:'<name>' on her line.
// Each is a one-row sheet at dist/actions/<resident>/<name>.webp, played once in the talk frame
// in place of her standing figure. hold keeps the last frame until her next line.
const residentActs={
  tamaki:{
    teacup:{label:'湯のみを手に取る',ms:[130,160,210,420],hold:true},
    bow:{label:'小さく会釈',ms:[100,120,220,140]}
  },
  ritsu:{
    wave:{label:'片手で手を振る',ms:[110,130,280,140]},
    'fold-arms':{label:'腕を組んで目をそらす',ms:[100,140,200,320],hold:true}
  }
};
if(typeof module==='object')module.exports=residentActs;
