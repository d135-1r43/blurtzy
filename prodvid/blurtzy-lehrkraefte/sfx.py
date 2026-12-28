#!/usr/bin/env python3
"""Lays the game's own one-shots (Suno) on the film's beats -> source/sfx.wav"""
import subprocess,os
here=os.path.dirname(os.path.abspath(__file__));sfx=os.path.join(here,'../../src/main/webui/public/sfx')
ff=os.path.expanduser('~/.claude/skills/prodvid/scripts/node_modules/ffmpeg-static/ffmpeg')
D=[.229,1.926,3.61,5.288,6.967,8.647,10.326,12.003,13.675,15.348,17.027,18.702,20.371,22.04,23.706,25.373,27.04,28.706,30.373,32.038,33.705,35.373,37.04,38.704,40.368,42.034,43.698,45.354,47.002,48.644,50.302,51.984,53.67,55.356,57.04]
b=lambda n,q=0:D[n]+(D[n+1]-D[n])*q/4
# Few and quiet: a sound only where something new arrives
C=[('pop',b(8,2)+i*.09,.3) for i in range(5)]+[('join',b(9)+i*.24+.25,.22) for i in range(8)]+[('pop',b(11,2.2)+i*.3,.45) for i in range(4)]
C+=[('blurt-small',b(14,3)+.3,.7),('blurt-big',b(16,.5)+2,.6)]+[('pop',b(19)+i*.55,.4) for i in range(4)]
C+=[('pop',b(22,2)+i*.95,.45) for i in range(4)]+[('pop',b(26,1),.45),('right',b(27,1),.45),('pop',b(31,2),.5)]
cmd=[ff,'-v','error','-y'];g=''
for i,(n,t,v) in enumerate(C):
    cmd+=['-i',f'{sfx}/{n}.mp3'];g+=f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume={v},adelay={int(t*1000)}:all=1[a{i}];'
g+=''.join(f'[a{i}]' for i in range(len(C)))+f'amix=inputs={len(C)}:normalize=0:duration=longest,alimiter=limit=0.9:level=false,apad,atrim=0:56.4[o]'
subprocess.run(cmd+['-filter_complex',g,'-map','[o]',f'{here}/source/sfx.wav'],check=True)
