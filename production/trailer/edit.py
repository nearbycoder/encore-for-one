"""Conform the actual gameplay takes and lay back the stereo programme.

Run record.mjs and sound.py first. No still images replace gameplay. The
end title is a transparency over the last few seconds of the live scene.
"""
from pathlib import Path
from subprocess import run, check_output
from json import loads
import sys

root = Path(__file__).resolve().parents[2]
rushes = root/'.local'/'rushes'
out = root/'docs'/'media'
out.mkdir(exist_ok=True)
run(['node',str(Path(__file__).with_name('title.mjs'))],check=True)
preview = '--proof' in sys.argv
# (exclusive frame, initial and final camera positions)
# Each position is the normalized centre and the lens multiplier.
# Interrupted moves are straight cuts at the listed frame.
wide = (.5,.5,1)
edit = {
    'house': [(144,(.471,.342,2.34),(.468,.348,1.999))],
    'live': [(69,wide,wide),
             (126,(.369,.773,2.73),(.383,.780,2.83)),
             (243,(.51,.349,2.084),(.488,.35,2.025))],
    'key': [(47,(.502,.502,1.026),(.502,.502,1.072)),
            (81,(.501,.498,1.51),(.501,.498,1.56))],
    'understudy': [(135,wide,wide)],
    'storm': [(55,wide,wide),
              (147,(.486,.346,2.04),(.524,.339,2.12))],
    'villain': [(92,wide,wide),
                (198,(.514,.349,2.003),(.523,.358,2.035))],
    'street': [(42,(.364,.775,2.645),(.38,.778,2.727)),
               (176,wide,wide)],
    'light': [(160,(.499,.339,2.11),(.502,.354,2.007))],
    'call': [(87,wide,wide),
             (276,(.506,.35,2.025),(.499,.355,2.189))],
}
total = sum(cuts[-1][0] for cuts in edit.values())
assert total == 30 * 52

def move(a,b,start,stop):
    if a == b:
        return str(a)
    return f'({a}+({b}-{a})*(.5-.5*cos(PI*(on-{start})/{stop-start-1})))'

def coordinates(cuts,corner):
    axis='xy'.index(corner[0])
    sign=(-1,1)[int(corner[1])//2 if axis else int(corner[1])%2]
    start=0
    choices=[]
    for stop,a,b in cuts:
        for x,y,lens in (a,b):
            assert .5/lens<=x<=1-.5/lens and .5/lens<=y<=1-.5/lens
        mid=move(a[axis],b[axis],start,stop)
        zoom=move(a[2],b[2],start,stop)
        choices.append((stop,f'{mid}{sign*.5:+}/{zoom}'))
        start=stop
    value=choices.pop()[1]
    for stop,prior in reversed(choices):
        value=f'if(lt(on,{stop}),{prior},{value})'
    return ('W','H')[axis]+'*('+value+')'

def camera(cuts):
    if all(a==wide and b==wide for _,a,b in cuts):
        return ''
    # Cubic perspective filtering avoids the pixel steps of integer crops.
    corners=['xy'[i%2]+str(i//2) for i in range(8)]
    lens=':'.join(f"{key}='{coordinates(cuts,key)}'" for key in corners)
    return ',perspective='+lens+':eval=frame:interpolation=cubic'

def inspect(path):
    probe=['ffprobe','-v','error','-count_packets','-show_entries',
        'stream=width,height,codec_name,nb_read_packets,r_frame_rate','-of','json',str(path)]
    return loads(check_output(probe))['streams']

def confirm(path,w,h):
    video,sound = inspect(path)
    assert (video['width'],video['height'])==(w,h)
    assert (video['codec_name'],sound['codec_name'])==('h264','aac')
    assert video['r_frame_rate']=='30/1' and int(video['nb_read_packets'])==total
    with path.open('rb') as f:
        assert b'moov' in f.read(512)
    assert path.stat().st_size<95_000_000
    print(path.name,w,h,total,'frames',path.stat().st_size,'bytes',flush=True)

def settings(crf,peak,buf):
    return ['-r','30','-pix_fmt','yuv420p','-c:v','libx264','-profile:v','high','-level:v','4.1',
        '-threads','4','-crf',str(crf),'-preset','veryfast' if preview else 'slow',
        '-maxrate',peak,'-bufsize',buf,'-g','60','-movflags','+faststart','-t','52']

master=out/'encore.mp4' if not preview else rushes/'proof.mp4'
base=['ffmpeg','-nostdin','-hide_banner','-v','error','-y','-filter_complex_threads','4']
inputs=[]
graph=[]
size='scale=960:540,' if preview else ''
for i,(name,cuts) in enumerate(edit.items()):
    file=rushes/(name+'.mkv')
    take,=inspect(file)
    assert take['width']==1920 and take['height']==1080
    assert int(take['nb_read_packets'])==cuts[-1][0],name
    inputs+=['-threads','2','-i',str(file)]
    graph.append(f'[{i}:v]{size}setsar=1,settb=1/30,setpts=N'+camera(cuts)+f'[take{i}]')
n=len(edit)
inputs += ['-framerate','30','-loop','1','-t','5','-i',str(rushes/'close.png'),
    '-i',str(rushes/'programme.wav')]
graph+=[
    ''.join(f'[take{i}]' for i in range(n))+f'concat=n={n}:v=1:a=0,settb=1/30,setpts=N[show]',
    f'[{n}:v]{size}format=yuva444p,fade=t=in:st=0:d=0.56:alpha=1,settb=1/30,setpts=N+1415[mask]',
    '[show][mask]overlay=shortest=1:format=yuv444,settb=1/30,setpts=N,format=yuv420p[complete]',
]
print('Conforming nine takes and closing title',flush=True)
run(base+inputs+['-filter_complex',';'.join(graph),'-map','[complete]','-map',f'{n+1}:a',
    '-c:a','aac','-b:a','192k','-ar','48000']+settings(21 if preview else 19,'11M','15M')+[str(master)],check=True)
if preview:
    confirm(master,960,540)
else:
    confirm(master,1920,1080)
    small=out/'encore-720.mp4'
    run(base+['-threads','3','-i',str(master),'-vf','scale=1280:720:flags=lanczos','-c:a','copy']+
        settings(22,'3400k','4600k')+[str(small)],check=True)
    confirm(small,1280,720)
