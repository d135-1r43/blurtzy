#!/usr/bin/env python3
"""Lays the game's own one-shots (Suno) on the film's beats -> source/sfx.wav"""
import subprocess,os
here=os.path.dirname(os.path.abspath(__file__));sfx=os.path.join(here,'../../src/main/webui/public/sfx')
ff=os.path.expanduser('~/.claude/skills/prodvid/scripts/node_modules/ffmpeg-static/ffmpeg')
D=[.229,1.926,3.61,5.288,6.967,8.647,10.326,12.003,13.675,15.348,17.027,18.702,20.371,22.04,23.706,25.373,27.04,28.706,30.373,32.038,33.705,35.373,37.04,38.704,40.368,42.034,43.698,45.354,47.002,48.644,50.302,51.984,53.67,55.356,57.04]
b=lambda n,q=0:D[n]+(D[n+1]-D[n])*q/4
C=[('pop',b(0),.8),('pop',b(0,1),.8),('pop',b(0,2),.8),('pop',b(0,3),.8),('blurt-big',b(1),1.2),('scores',b(2)-.3,.7),
('blurt-small',b(3),.7),('blurt-small',b(3,2),.8),('blurt-small',b(4),.9),('fizz',b(4,2),1),('blurt-mega',b(5),1.4),('pop',b(6),.8),
('scores',b(7)-.3,.7),('scores',b(9)-.3,.7),('tick',b(10),1.2),('tick',b(10,4/3),1.2),('tick',b(10,8/3),1.2),
('blurt-small',b(11),1.1),('blurt-big',b(12),1.1),('fizz',b(13),1),('blurt-mega',b(14),1.6),('right',b(15),1),
('scores',b(21)-.3,.7),('fizz',b(22),.9),('leave',b(23),1.4),('times-up',b(24)-.2,.7),('join',b(25),1),('join',b(26),1),('drumroll',b(28)-3.35,1),
('champion',b(28),1.3),('blurt-big',b(30),.9),('fizz',b(32,2),.8),('pop',b(33,1),1.6)]
C+=[('join',b(7,.5+i*.42)+.3,.45) for i in range(16)]+[('pop',b(9,.7+i*.75),.9) for i in range(4)]
C+=[('blurt-small',b(15,2+i*.84),.4) for i in range(7)]+[('right',b(n,2),.8) for n in(17,18,19)]+[('times-up',b(20,2),.8)]
C+=[('pop',b(28,2.2)+i*.24,.7) for i in range(8)]
cmd=[ff,'-v','error','-y'];g=''
for i,(n,t,v) in enumerate(C):
    cmd+=['-i',f'{sfx}/{n}.mp3'];g+=f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume={v},adelay={int(t*1000)}:all=1[a{i}];'
g+=''.join(f'[a{i}]' for i in range(len(C)))+f'amix=inputs={len(C)}:normalize=0:duration=longest,alimiter=limit=0.9:level=false,apad,atrim=0:56.4[o]'
subprocess.run(cmd+['-filter_complex',g,'-map','[o]',f'{here}/source/sfx.wav'],check=True)
