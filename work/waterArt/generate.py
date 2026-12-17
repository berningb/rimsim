"""Build looping pond maps from pixel layers. Pass a fresh output directory."""
import json, random, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

dest = Path(sys.argv[1]).resolve()
dest.mkdir(parents=True, exist_ok=False)
photo = "C:/Program Files/ArtCraft/PhotoCraft/photocraft-cli.exe"
rng = random.Random(24058)
rand = rng.randrange
N = 256
z, x = np.indices((N, N))
a, b = x * np.pi * 2 / N, z * np.pi * 2 / N

def craft(name, layers):
    master = dest / (name + ".pcraft")
    args = []
    for title, pixels in layers:
        path = dest / (title + ".png")
        Image.fromarray(pixels).save(path)
        info = json.loads(subprocess.check_output([photo, "info", path]))
        if not args:
            args = [photo, "run", path]
        else:
            args += ["--cmd", "file.placeEmbedded", "--params",
                     json.dumps(dict(path=str(path), smartObject=False, scale=100))]
        args += ["--cmd","layer.renameLayer","--params", json.dumps(dict(name=title))]
    subprocess.run(args + ["--out", master], check=True)
    subprocess.run([photo, "convert", master, dest / (name + ".png")], check=True)

def blank():
    return np.zeros((N,N,4), np.uint8)

def dot(layer, i, j, color):
    layer[j % N, i % N] = (*bytes.fromhex(color), 255)

def stroke(layer, i, j, length, color):
    for k in range(length):
        dot(layer, i + k, j, color)

# Pale gravel drifts, mossy shelf, darting shadows.
mix = (np.sin(3*a + 2*b + np.sin(7*b)) + .65*np.cos(5*b - 2*a)
       + .55*np.sin(8*a - 9*b + 1.6*np.cos(5*a)) + .32*np.sin(26*b+14*a)
       + .18*np.cos(41*a-17*b))
palette = np.array([list(bytes.fromhex(s)) for s in
                    "365959 466760 677858 89885e a79869 bea976 dcc391 ead39d".split()],np.uint8)
sand = palette[np.clip(np.floor(mix*1.5+4).astype(int),0,7)]
stones, plants = blank(), blank()
for i in range(1250):
    u,v = rand(N),rand(N)
    stroke(stones,u,v,rand(1,4),rng.choice(["6d765e","dac58d","8b8159","cab78a"]))
for group in range(72):
    cx,cz = rand(N),rand(N)
    for _ in range(rand(3,9)):
        u,v = cx+rand(-9,10),cz+rand(-7,8)
        w = rng.choice([3,4,5,6,8,10])
        h = max(2,int(w*rng.uniform(.55,.88)))
        tones = rng.choice(["354e49 44554f 76817b b4b39a",
                            "494c3f 655d4d 978468 ddc69a",
                            "294a47 415a54 60817a 98aaa0"]).split()
        for j in range(h):
            inset = int((2*(j+.5)/h-1)**2*w*.38+.5)
            stroke(stones,u+inset+1,v+j+1,w-2*inset,tones[0])
            stroke(stones,u+inset,v+j,w-2*inset,tones[1])
            if j<h*.67:
                stroke(stones,u+inset,v+j,max(1,w-2*inset-1),tones[2])
        stroke(stones,u+w//3,v,max(1,w//3),tones[3])
for _ in range(54):
    cx,cz = rand(N),rand(N)
    for k in range(6):
        u,v = cx+rand(-5,6),cz+rand(-3,4)
        stem = rand(4,10)
        for j in range(stem):
            dx = round(1.5*np.sin(j*.65+k)+j*.4)
            stroke(plants,u+dx,v-j,2,"29574a")
            dot(plants,u+dx,v-j,"84a54c" if j>stem*.6 else "50834c")
craft("riverbed",[("Sand",sand),("Cobbles",stones),("Pondweed",plants)])

# Red caustics, green wave bands, blue reflected sky. Periodic Voronoi.
X = x + 3*np.sin(a*4+b*5) + 1.6*np.sin(b*12-a*5)
Z = z + 3*np.cos(a*6-b*3) + 1.2*np.cos(a*9+b*12)
first = np.full_like(X,1e6)
second = first.copy()
for i in range(12):
    for j in range(16):
        dx = (X - (i+rng.random()) * N/12 + N/2)%N-N/2
        dz = (Z - (j+rng.random()) * N/16 + N/2)%N-N/2
        dist = np.sqrt(dx*dx+dz*dz*1.7)
        second = np.minimum(second,np.maximum(first,dist))
        first = np.minimum(first,dist)
waves = np.sin(3*a+6*b+np.sin(4*a)) + np.cos(15*b-a*3+np.cos(7*a))*.6
light = np.clip((1.9-(second-first))*.6,0,1) * np.clip(.49+.28*waves,.1,1)
bands = np.clip(.48+.22*waves+.11*np.cos(b*33+a*5),0,1)
data = np.stack([np.floor(light*6)/6,np.floor(bands*7)/7,0*X],axis=-1)
glints = blank()
for i in range(90):
    u,v = rand(N),rand(N)
    for _ in range(rand(2,5)):
        w = rand(2,10)
        stroke(glints,u+rand(-6,7),v+rand(-4,5),w,rng.choice(["008062","00b599","00c4e8","00924f"]))
    if i%7==0:
        stroke(glints,u-2,v,5,"00ffff")
        for j in [-1,1]:
            dot(glints,u,v+j,"00dcda")
craft("refraction",[("Light network",(data*255).astype(np.uint8)),("Sky glints",glints)])
