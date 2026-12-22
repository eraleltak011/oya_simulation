"""Browser integration for room animation assets and interaction."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from os import environ
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[1] / 'dist'
with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'))
    width, height = map(int, environ.get('ROOM_MOTION_VIEWPORT', '390x844').split('x'))
    page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    if page.is_visible('#intro'):
        page.click('#intro-skip')
    page.wait_for_function("teaMotion && bedMotion")
    # Compare alpha extents in the same 2x source coordinate space as the draw anchors.
    portraits = page.evaluate("""async () => {
      async function measure(image, spec, headRows) {
        const {frameWidth:w,frameHeight:h,anchor,frames}=spec;
        const view=document.createElement('canvas');view.width=w;view.height=h;
        const c=view.getContext('2d',{willReadFrequently:true});
        return frames.map(frame=>{
          c.clearRect(0,0,w,h);c.drawImage(image,frame*w,0,w,h,0,0,w,h);
          const alpha=c.getImageData(0,0,w,h).data;
          let top=h, bottom=-1, head=0;
          for(let y=0;y<h;y++){
            let l=w,r=-1;
            for(let x=0;x<w;x++)if(alpha[(y*w+x)*4+3]>127){l=Math.min(l,x);r=x;}
            if(r<0)continue;
            top=Math.min(y,top);bottom=y;
            if(y<top+headRows)head=Math.max(head,r-l+1);
          }
          return {top:top-anchor[1],bottom:bottom+1-anchor[1],head};
        });
      }
      async function pose(folder,file,headRows){
        const {layers}=await (await fetch(folder+'layout.json')).json();
        const {sourceSize:[frameWidth,frameHeight],anchor}=layers.find(l=>l.file===file);
        const img=new Image();img.src=folder+file;await img.decode();
        return (await measure(img,{frameWidth,frameHeight,anchor,frames:[0]},headRows))[0];
      }
      const tamaki=await pose('rooms/201-tea/','tamaki-seat.webp',72);
      const ritsu=await pose('rooms/202-bed/','ritsu-rest.webp',84);
      const sip=teaMotion['tamaki-sip'],cross=teaMotion['tamaki-cross'],phone=bedMotion['ritsu-phone'];
      return {tamaki,ritsu,
        sip:await measure(sip.image,sip,72),cross:await measure(cross.image,cross,72),
        phone:await measure(phone.image,phone,84)};
    }""")
    tamaki = portraits['tamaki']
    assert tamaki == {'top': -118, 'bottom': 84, 'head': 92}, tamaki
    for frame in portraits['sip'] + portraits['cross']:
        assert (frame['top'], frame['bottom']) == (tamaki['top'], tamaki['bottom']), frame
        assert abs(frame['head'] - tamaki['head']) <= 2, frame
    for frame in portraits['phone']:
        assert frame['top'] == portraits['ritsu']['top'], frame
        assert abs(frame['head'] - portraits['ritsu']['head']) <= 1, frame
    page.evaluate("game.minute=1091;syncWorld();Object.assign(p,{x:161,y:205});interact()")
    page.click('#next202')
    page.click('#enter202')
    page.wait_for_function("room==='room' && teaRoom")
    assert page.evaluate("!!teaMotion['tamaki-sip'] && !!teaMotion['tamaki-cross']")
    page.evaluate("Object.assign(p,{x:252,y:282});interact()")
    assert page.evaluate("seated && mapZoom===1.35")
    page.click('#close202')
    page.click('#stand')
    assert page.evaluate("!seated && mapZoom===1")
    page.evaluate("goTo('hall');game.minute=1211;syncWorld();Object.assign(p,{x:333,y:205});interact()")
    page.click('#next202')
    page.click('#enter202')
    page.wait_for_function("room==='ritsu' && bedRoom")
    # Frame timing is covered by room-motion.test.cjs. Check the interaction here
    # without requiring the browser to be observed inside the first 180ms.
    assert page.evaluate("Object.assign(p,{x:350,y:150});interact(); !seated && Number.isFinite(recordStart)")
    # Inspect both passes of the same frame on either side of Ritsu.
    assert page.evaluate("""() => {
        const record=currentRecord(), [x,y]=record.spec.position;
        if(!occupied(x,y)||!occupied(x,y-15))return false;
        const original=c.drawImage, oldY=p.y, order=[];
        c.drawImage=image=>{
            if(image===record.spec.image)order.push('ritsu');
            if(image.src.endsWith('/record-shelf.webp'))order.push('shelf');
        };
        try {
            for(const offset of [-25,25]){
                p.y=y+offset;
                drawRoomArt(null,record);
                order.push('player');
                coverForeground(null,record);
            }
            return order.join(',')==='shelf,player,shelf,ritsu,shelf,ritsu,player';
        } finally {c.drawImage=original;p.y=oldY;}
    }""")
    page.evaluate("recordStart-=3000")
    page.wait_for_function("recordStart===null")
    assert not page.evaluate('occupied(401,180)')
    assert '選んでいる' not in page.inner_text('#notice')
    page.keyboard.down('e')
    start = page.evaluate("recordStart")
    page.keyboard.down('e')
    page.keyboard.up('e')
    assert start is not None and page.evaluate("recordStart") == start
    page.evaluate("Object.assign(p,{x:130,y:210});interact()")
    assert page.evaluate("seated && recordStart===null && mapZoom===1.65")
    assert '選んでいる' not in page.inner_text('#notice')
    page.click('#close202')
    assert not errors, errors
    browser.close()
    server.shutdown()
