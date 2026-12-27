"""Rebuild the 52-second stereo trailer mix using FFmpeg and Python 3.
Only the local, original Sound recordings are used. No model is called.
"""
from pathlib import Path
from array import array
from subprocess import run, PIPE
from math import log10, sqrt
import sys

root = Path(__file__).resolve().parents[2]
cache = root/'.local'/'rushes'
cache.mkdir(parents=True,exist_ok=True)
stems = root/'production'/'audio'/'masters'
audio = root/'docs'/'audio'
hz = 48000
length = 52
# Voice regions are trimmed at zeroes in the surrounding room tone.
regions = [
    (.36,4.39),(4.98,7.64),(8.19,10.19),(10.55,11.85),(12.52,14.95),
    (15.25,19.55),(20.04,24.32),(25.04,27.14),(27.42,31.08),(31.58,36.49),
    (37.20,42.57),(43.24,46.21),(47.04,50.56),
]
# start, cue in the release library, gain dB, pan, pitch and optional duration.
fx = [
    (.0,'velvet',-10,.02,.92,1.78),
    (1.88,'wood',-11,-.27,.87), (4.30,'switch',-5,.19,.86),
    (5.37,'rope',-.5,-.17,1), (6.17,'ding',-16,-.19,1.26,1.2),
    (7.79,'clack',-5,.12,1.1), (8.64,'tick',-9,0,.92),
    (8.99,'trap',1,.22,1), (9.86,'down',-16,.24,1.18,1),
    (10.82,'claps',-6,.01,1), (12.38,'coins',-8,-.06,1.2,.81),
    (12.94,'wood',-6,-.2,.93), (14.38,'wind',2,.02,1.16,1.83),
    (15.79,'rope',-4,-.31,1.13), (16.39,'tick',-11,0,1.05),
    (16.99,'tick',-11,0,1.08), (17.60,'trap',-3,.2,1.06),
    (19.36,'claps',-5,.1,1.05), (20.16,'roll',-2,.28,1,1.72),
    (21.99,'thunder',4,.21,1,2.46), (22.03,'trap',-2,-.26,.93),
    (23.80,'rattle',-7,.2,.96,1.24), (25.36,'wood',-5,-.1,.83),
    (26.62,'laugh',-12,.16,1.04,1.53), (28.97,'trap',-.8,-.25,.98),
    (29.81,'down',-15,.18,1.31,1.28), (30.72,'up',-13,-.1,1.35,.84),
    (31.74,'clack',-6,.12,1.03), (32.33,'clack',-4,.1,1.22),
    (32.92,'switch',-7,-.12,1.35), (33.18,'up',-14,.21,1.34,1.24),
    (34.92,'coins',-6,.1,1.12,1.55), (36.64,'wood',-4,-.23,1.36),
    (37.62,'switch',-5,.25,1), (39.23,'chime',-10,.12,.95,2.65),
    (41.29,'ding',-15,-.28,1.06,1.6), (42.80,'wind',-5,.33,1.55,1.39),
    (42.85,'chime',-9,.07,1.07,1.66), (44.59,'velvet',-9,-.08,1.3,1.8),
    (44.69,'trap',-6,-.3,1.15), (46.39,'ovation',-10.7,0,1,5.07),
    (47.12,'ding',-12,.07,.94,2.03), (50.36,'clack',-4,.12,.89),
]

def pull(path,pitch=1,offset=0):
    cmd=['ffmpeg','-nostdin','-v','error','-ss',str(offset),'-i',str(path),
        '-af',f'aresample={hz},asetrate={round(hz*pitch)},aresample={hz}',
        '-f','f32le','-ac','2','-']
    src=array('f',run(cmd,stdout=PIPE,check=True).stdout)
    if sys.byteorder!='little':
        src.byteswap()
    return src

def db(n):
    return 20*log10(max(n,1e-8))

def gain(level):
    return 10**(level/20)

def stereo():
    return array('f',[0])*(hz*length*2)

def save(clip,path,filters='anull'):
    if sys.byteorder!='little':
        clip.byteswap()
    run(['ffmpeg','-nostdin','-v','error','-y','-f','f32le','-ar',str(hz),'-ac','2','-i','-',
         '-af',filters,'-ar',str(hz),'-c:a','pcm_s24le',str(path)],input=clip.tobytes(),check=True)

def limit(x):
    return max(0,min(1,x))

if __name__=='__main__':
    narration=pull(stems/'opening.flac')+pull(stems/'narration.flac')
    voice=stereo()
    duck=array('f',[1])*len(voice)
    for begin,end in regions:
        start,stop=round(hz*begin),round(hz*end)
        # Set the level by the audible part of each line. A little headroom
        # remains for transients, including the sharp breath before "Oh".
        span=narration[start*2:stop*2]
        rms=db(sqrt(sum(v*v for v in span)/len(span)))
        peak=db(max(abs(v) for v in span))
        scale=gain(min(-19.1-rms,-2.4-peak))
        for n in range(start,stop):
            level=scale*limit(min(n-start,stop-n)/880)
            v=(narration[2*n]+narration[2*n+1])*.5*level
            voice[2*n]=voice[2*n+1]=v
        for n in range(max(0,start-9000),min(length*hz,stop+16500)):
            down=limit(min((n-start+9000)/16500,(stop-n+16500)/28400))
            duck[2*n]=duck[2*n+1]=min(duck[2*n],1-down*.57)
    mix=stereo()
    # A five-second pizzicato lead-in, then the accordion theme and final flourish.
    score=pull(stems/'housetops.flac',offset=32.64)
    for i in range(min(len(score),len(mix))):
        t=i/(hz*2)
        lift=limit(min(t/.84,(length-t)/.7))
        mix[i]=score[i]*lift*gain(-5.1)*duck[i]
    for event in fx:
        at,id,db_gain,pan,rate,*trim=event
        src=pull(audio/(id+'.mp3'),rate)
        samples=min(len(src)//2,int((trim[0] if trim else length)*hz),round((length-at)*hz))
        left=gain(db_gain)*sqrt(1-pan)
        right=gain(db_gain)*sqrt(1+pan)
        off=2*round(hz*at)
        fade=min(16560,int(samples*.2)) if trim else 900
        for n in range(samples):
            j=off+2*n
            level=limit(min(n/210,(samples-n)/fade))*(.57+.43*duck[j])
            mix[j]+=src[n*2]*left*level
            mix[j+1]+=src[n*2+1]*right*level
    # Sparse voice-safe mix plus a transparent peak ceiling.
    for j in range(len(mix)):mix[j]+=voice[j]
    save(mix,cache/'programme.wav','highpass=f=39,volume=.8dB,alimiter=limit=0.735:attack=6:release=100:level=0:latency=1')
