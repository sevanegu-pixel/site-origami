# Le réseau qui trouve le sujet d'une photo

`sujet.bin` sert à l'outil « Détourer » du Studio photo (`editeur/studio-sujet.js`). On lui montre un endroit d'une image, il rend la forme de ce qui s'y trouve. Il ne dessine rien et n'invente rien.

- Origine : « MagicTouch », de Google (MediaPipe, « interactive segmenter »), licence Apache 2.0, dont le texte est dans `LICENSE`.
  https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite
- Ce qui a changé : rien dans ses nombres. `outils/sujet.py` les range seulement autrement, en demi-précision, pour que la carte graphique les lise tels quels.
- Le programme de Google qui le fait tourner d'ordinaire n'est pas repris. Tout se calcule dans cet ordinateur, et aucune image n'en sort.
