"""Run python3 train.py to regenerate local word-frequency weights."""
from collections import Counter
import json,re,urllib.request
text=urllib.request.urlopen('https://norvig.com/big.txt').read().decode('utf8','ignore').lower()
words=Counter(re.findall(r"[a-z]+(?:'[a-z]+)?",text))
with open('model.json','w') as f:
 json.dump(dict(words.most_common(12500)),f,separators=(',',':'))
