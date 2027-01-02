#!/usr/bin/env python3
"""Refait editeur/pictos.js : les petits symboles au trait des menus, des cartes et des sections toutes faites d'Origami Atelier.

    python3 -I outils/pictos.py

Ils sont pris dans les collections livrées avec l'appli (editeur/symboles/, refaites par outils/symboles.py) : Lucide d'abord (licence ISC),
Tabler pour ceux qui y manquent (licence MIT). Tous sont dessinés au trait dans un carré de 24 sur 24 : ils vont ensemble.
Pour en ajouter un : une ligne dans LISTE (nom court, nom affiché, nom dans la collection), puis relancer.
"""
import gzip, json, os, re

ICI = os.path.dirname(os.path.abspath(__file__))
SYMBOLES, SORTIE = os.path.join(ICI, "..", "editeur", "symboles"), os.path.join(ICI, "..", "editeur", "pictos.js")

LISTE = """
# Repères
maison|Maison|house
agenda|Agenda|calendar-days
lieu|Lieu|map-pin
carte|Carte|map
recherche|Recherche|search
info|Information|info
question|Question|tabler:help-circle
menu|Menu|menu
grille|Grille|layout-grid
etoile|Étoile|star
coeur|Cœur|heart
drapeau|Drapeau|flag
cible|Cible|target
boussole|Boussole|compass
horloge|Horloge|clock
globe|Globe|globe
cle|Clé|key
cadenas|Cadenas|lock
fleche|Flèche|arrow-right
dehors|Vers ailleurs|arrow-up-right
plus|Plus|plus
coche|Coche|check
# Scène et arts
masques|Théâtre|drama
chapiteau|Chapiteau|tent
grandeRoue|Grande roue|ferris-wheel
billet|Billet|ticket
affiche|Affiche|tabler:photo-scan
clap|Clap|clapperboard
film|Film|film
video|Vidéo|video
lecture|Lecture|circle-play
musique|Musique|tabler:music
micro|Micro|mic-vocal
casque|Casque|headphones
guitare|Guitare|guitar
piano|Piano|piano
tambour|Tambour|drum
palette|Palette|palette
pinceau|Pinceau|brush
ciseaux|Ciseaux|scissors
appareil|Appareil photo|camera
image|Image|image
images|Images|images
livre|Livre|book-open
journal|Journal|newspaper
plume|Plume|feather
megaphone|Mégaphone|megaphone
fete|Fête|party-popper
baguette|Baguette magique|wand-sparkles
eclats|Éclats|sparkles
puzzle|Puzzle|puzzle
# Gens et contact
personne|Personne|user
equipe|Équipe|users
mains|Poignée de main|handshake
main|Main|hand
bulle|Bulle|message-circle
mail|Enveloppe|mail
arobase|Arobase|at-sign
envoi|Envoi|send
telephone|Téléphone|phone
mobile|Téléphone portable|smartphone
cloche|Cloche|bell
partage|Partage|share-2
lien|Lien|link
citation|Citation|quote
enfant|Enfant|baby
diplome|Diplôme|graduation-cap
yoga|Yoga|tabler:yoga
pas|Pas|footprints
oreille|Oreille|ear
oeil|Œil|eye
# Métiers et boutique
panier|Panier|shopping-cart
sac|Sac|shopping-bag
boutique|Boutique|store
cadeau|Cadeau|gift
etiquette|Étiquette|tag
carteBancaire|Carte bancaire|credit-card
valise|Mallette|briefcase
crayon|Crayon|pencil
marteau|Marteau|hammer
cle_|Clé à molette|wrench
document|Document|file-text
telecharger|Télécharger|download
dossier|Dossier|folder
imprimante|Imprimante|printer
trophee|Trophée|trophy
medaille|Médaille|award
bouclier|Bouclier|shield
ecran|Écran|monitor
reglages|Réglages|settings
fusee|Fusée|rocket
ampoule|Ampoule|tabler:bulb
# Manger, dormir, voyager
couverts|Couverts|utensils
cafe|Café|coffee
verre|Verre de vin|wine
biere|Bière|beer
toque|Toque|chef-hat
croissant|Croissant|croissant
gateau|Gâteau|cake
carotte|Carotte|carrot
lit|Lit|bed-double
fauteuil|Canapé|sofa
roulant|Fauteuil roulant|tabler:disabled
lampe|Lampe|lamp
immeuble|Immeuble|building
monument|Monument|landmark
ecole|École|school
train|Train|train-front
bus|Bus|bus
velo|Vélo|tabler:bike
voiture|Voiture|car
avion|Avion|plane
bateau|Bateau|sailboat
ancre|Ancre|anchor
# Nature
feuille|Feuille|leaf
fleur|Fleur|flower-2
pousse|Pousse|sprout
arbre|Arbres|trees
montagne|Montagne|mountain
vagues|Vagues|tabler:ripple
soleil|Soleil|sun
lune|Lune|moon
nuage|Nuage|cloud
parapluie|Parapluie|umbrella
flocon|Flocon|snowflake
feu|Feu|flame
eclair|Éclair|zap
patte|Patte|paw-print
poisson|Poisson|fish
recycle|Recyclage|recycle
diamant|Diamant|gem
# Réseaux
instagram|Instagram|tabler:brand-instagram
facebook|Facebook|tabler:brand-facebook
youtube|YouTube|tabler:brand-youtube
vimeo|Vimeo|tabler:brand-vimeo
linkedin|LinkedIn|tabler:brand-linkedin
tiktok|TikTok|tabler:brand-tiktok
whatsapp|WhatsApp|tabler:brand-whatsapp
spotify|Spotify|tabler:brand-spotify
"""

def dessins(nom, memoire={}):
    if nom not in memoire:
        memoire[nom] = json.load(gzip.open(os.path.join(SYMBOLES, nom + ".json.gz")))["i"]
    return memoire[nom]

def corps(source):
    banque, nom = source.split(":") if ":" in source else ("lucide", source)
    d = dessins(banque).get(nom)
    if not d:
        raise SystemExit(f"{source} : introuvable dans {banque}")
    b = d["b"]
    for a in ('fill="none"', 'stroke="currentColor"', 'stroke-linecap="round"', 'stroke-linejoin="round"', 'stroke-width="2"'):
        b = b.replace(a, "")      # dits une fois pour toutes sur le <svg> (picto)
    b = re.sub(r"\s+", " ", b).replace(" />", "/>").replace("< ", "<").replace(" >", ">").strip()
    m = re.fullmatch(r"<g>(.*)</g>", b)
    b = m.group(1) if m else b
    if re.search(r"<(?!/?(path|circle|rect|ellipse|line|polyline|polygon|g)\b)|url\(|href|style=", b):
        raise SystemExit(f"{source} : dessin inattendu : {b}")
    return b.replace('"', "'")

lignes, groupe = [], None
for l in LISTE.strip().splitlines():
    if l.startswith("#"):
        groupe = l[1:].strip(); lignes.append(f'  // {groupe}'); rang = groupe
    else:
        cle, nom, source = l.split("|")
        lignes.append(f'  {cle}: ["{nom}", "{groupe}", "{corps(source)}"],')
n = sum(1 for l in lignes if not l.strip().startswith("//"))
open(SORTIE, "w", encoding="utf-8").write(f"""/* Origami Atelier : {n} petits symboles au trait, pour les liens d'un menu, les cartes et les sections toutes faites. Fichier écrit par outils/pictos.py.
   Dessins de Lucide (© Lucide, licence ISC, https://lucide.dev/license) et de Tabler (© Paweł Kuna, licence MIT, https://tabler.io/icons).
   PICTOS[nom] = [nom affiché, famille, dessin dans un carré de 24 sur 24] ; picto(nom) rend le <svg>, de la couleur et de la taille du texte. */
"use strict";
const PICTOS = {{
{chr(10).join(lignes)}
}};
function picto(n, classe) {{           // n : un nom d'PICTOS, ou un dessin pris dans « Symboles » {{ vb, corps }} ; tout autre nom ne donne rien
  const g = '"', I = typeof n === "string" && Object.prototype.hasOwnProperty.call(PICTOS, n) ? PICTOS[n] : null, d = I ? {{ vb: "0 0 24 24", corps: I[2].replace(/'/g, g) }} : n && typeof n === "object" && n.corps ? n : null; if (!d) return "";
  return `<svg class="${{classe || "mepw-ic"}}" viewBox="${{String(d.vb).replace(/[^\\d. -]/g, "")}}"${{I ? ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : ' fill="currentColor"'}} aria-hidden="true">${{d.corps}}</svg>`;
}}
""")
print(n, "symboles,", os.path.getsize(SORTIE), "octets")
