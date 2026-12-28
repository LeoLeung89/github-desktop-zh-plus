from pathlib import Path
import sys,tempfile
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base/'explore'))
import update as u
out=base/'build'
out.mkdir(exist_ok=False)
with tempfile.TemporaryDirectory(dir=out) as tmp:
 t=Path(tmp)
 u.fetch('https://desktop.githubusercontent.com/releases/4.0.1-53be01da/GitHubDesktop-arm64.zip',t/'official.zip',1600000000,900)
 a,counts=u.build(t/'official.zip',base/'explore/dict.json',base/'explore',base/'Explore.icns','4.0.1',t)
 a.rename(out/'GitHub 中文增强版.app')
 print(counts)
