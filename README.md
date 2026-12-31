# Quill · AI Autocorrect

[Open Quill](https://div68143.github.io/AI-Autocorrect/)

A statistical English spell checker. The editor uses a local unigram model, insertion/deletion/substitution and adjacent transposition costs, and common typo overrides. Review alternatives individually, apply the first suggestions in a batch, undo or teach the browser a name. Automatic mode only applies known typo pairs at word boundaries.

Run python3 -m http.server 8000 in the repository and visit localhost:8000. Regenerate model.json with python3 train.py using [Peter Norvig’s corpus](https://norvig.com/big.txt). No text is sent to a model API. The vocabulary is limited and can miss valid words, especially names and specialist terms. Review suggestions before accepting them.
