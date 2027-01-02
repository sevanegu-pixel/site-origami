#!/usr/bin/env python3
"""Le petit réseau de neurones qui trouve l'objet qu'on montre (Studio photo, « Détourer »), rangé pour la carte graphique.

    pip install tflite numpy
    python3 -I outils/sujet.py magic_touch.tflite

Il vient de Google (MediaPipe, « MagicTouch », licence Apache 2.0) :
    https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite
Ses nombres ne changent pas ; ils sont seulement rangés autrement, pour qu'editeur/studio-sujet.js les pose tels quels dans des textures.
Le programme de Google qui le fait tourner d'ordinaire n'est pas repris : il pèse 14 Mo et envoie des mesures d'usage à Google. Ici, rien ne part.

editeur/sujet/sujet.bin : « OSJ1 », la longueur de la liste (4 octets), la liste des opérations (JSON), puis les nombres (demi-précision, quatre par case).
  { o: "c", a: l'entrée, r: la sortie, k: côté du noyau, s: pas, m: marge d'avant, f: coupe ("6" : 0 à 6, "r" : 0 et plus, "" : rien), L, H, C: la sortie, e: canaux d'entrée, t: [début, largeur, hauteur] de sa texture }
  "p" : la même, canal par canal ; "+" : a + b ; "j" : a puis b ; "m" : la moyenne ; "x" : a fois la sigmoïde de b ; "z" : agrandi au double ; "s" : la sigmoïde.
"""
import hashlib, json, os, struct, sys
import numpy as np
import tflite

SHA = "e24338a717c1b7ad8d159666677ef400babb7f33b8ad60c4d96db4ecf694cd25"
ICI = os.path.dirname(os.path.abspath(__file__))
B = open(sys.argv[1], "rb").read()
if hashlib.sha256(B).hexdigest() != SHA: sys.exit("ce n'est pas le fichier attendu : " + hashlib.sha256(B).hexdigest())
M = tflite.Model.GetRootAsModel(B, 0); G = M.Subgraphs(0)
NOMS = {v: k for k, v in vars(tflite.BuiltinOperator).items() if isinstance(v, int)}
forme = lambda i: G.Tensors(i).ShapeAsNumpy().tolist() if G.Tensors(i).ShapeLength() else []
demi = {}          # un tableau en demi-précision est « déquantifié » avant de servir : le tableau servi → l'original
ops, poids, debut = [], [], 0

def nombres(i):
    i = demi.get(i, i); t = G.Tensors(i); d = M.Buffers(t.Buffer()).DataAsNumpy(); return np.frombuffer(d.tobytes(), {1: np.float16, 0: np.float32, 2: np.int32}[t.Type()]).reshape(forme(i))

def range_(a):     # a : (hauteur, largeur, 4)
    global debut
    a = np.ascontiguousarray(a.astype("<f2")); poids.append(a.tobytes()); d = debut; debut += a.size; return [d, a.shape[1], a.shape[0]]

def quatre(a):     # le premier axe (les canaux de sortie), par quatre, complété de zéros
    n = -a.shape[0] % 4; a = np.concatenate([a, np.zeros((n,) + a.shape[1:], a.dtype)]) if n else a; return a.reshape((a.shape[0] // 4, 4) + a.shape[1:])

for k in range(G.OperatorsLength()):
    o = G.Operators(k); c = M.OperatorCodes(o.OpcodeIndex()); n = NOMS[max(c.BuiltinCode(), c.DeprecatedBuiltinCode())]
    E, S = o.InputsAsNumpy().tolist(), o.OutputsAsNumpy().tolist(); r = S[0]; q = o.BuiltinOptions()
    if n == "DEQUANTIZE": demi[r] = E[0]; continue
    f = forme(r); x = {"a": E[0], "r": r, "H": f[1], "L": f[2], "C": f[3]}
    if n in ("CONV_2D", "DEPTHWISE_CONV_2D"):
        p = (tflite.Conv2DOptions if n == "CONV_2D" else tflite.DepthwiseConv2DOptions)(); p.Init(q.Bytes, q.Pos); w, b = nombres(E[1]), nombres(E[2]); K, s, e = w.shape[1], p.StrideW(), forme(E[0])
        assert w.shape[1] == w.shape[2] and p.StrideH() == s and p.DilationWFactor() == 1 and e[1] == e[2]
        plein = max((f[1] - 1) * s + K - e[1], 0) if p.Padding() == 0 else 0; x.update(k=K, s=s, m=plein // 2, f={0: "", 1: "r", 3: "6"}[p.FusedActivationFunction()], e=e[3])
        seuil = quatre(b)[:, None, :]      # (tranches, 1, 4)
        if n == "CONV_2D": w = quatre(w).transpose(0, 2, 3, 4, 1).reshape(len(seuil), K * K * e[3], 4); x["o"] = "c"      # (sortie, k, k, entrée) → une ligne par tranche de sortie, une case par nombre d'entrée
        else: w = quatre(w[0].transpose(2, 0, 1)).transpose(0, 2, 3, 1).reshape(len(seuil), K * K, 4); x["o"] = "p"
        x["t"] = range_(np.concatenate([w, seuil], 1))
    elif n == "ADD": x.update(o="+", b=E[1])
    elif n == "CONCATENATION": x.update(o="j", b=E[1], e=forme(E[0])[3])
    elif n == "MEAN": f = forme(E[0]); x.update(o="m", H=1, L=1, C=f[3])
    elif n == "RESIZE_BILINEAR": x["o"] = "z"
    elif n == "LOGISTIC": x["o"] = "s"
    elif n == "MUL": x.update(o="x", b=E[1])
    else: sys.exit("opération inconnue : " + n)
    ops.append(x)
# la sigmoïde d'avant le produit s'y range ; l'avant-dernière étape garde la sienne
s = {x["r"]: x["a"] for x in ops if x["o"] == "s"}
for x in ops:
    if x["o"] == "x": x["b"] = s.pop(x["b"])
ops = [x for x in ops if x["o"] != "s" or x["r"] in s]
t = json.dumps({"entree": G.InputsAsNumpy().tolist()[0], "sortie": G.OutputsAsNumpy().tolist()[0], "cote": forme(G.InputsAsNumpy().tolist()[0])[1], "ops": ops}, separators=(",", ":")).encode(); t += b" " * (-(8 + len(t)) % 8)
f = os.path.join(ICI, "..", "editeur", "sujet", "sujet.bin"); open(f, "wb").write(b"OSJ1" + struct.pack("<I", len(t)) + t + b"".join(poids)); print(len(ops), "opérations,", debut, "nombres,", os.path.getsize(f), "octets")
