"""Build the standalone GitHub Pages guide from the app's offline guides."""
import base64
import html
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
repo = "https://github.com/LeoLeung89/github-desktop-zh-plus"
text = (root/"README.md").read_text()
page = Path(__file__).with_name("guide.html.in").read_text()
page = page.replace("@repo@", repo)
topics = []
for key, folder, label in [("lite", "lite", "轻量版"), ("full", "explore", "完整版")]:
    v, link = re.search(r"\[下载"+label+r" ([\d.]+)\]\((https://github.com/[^)]+\.zip)\)", text).groups()
    release = link.rsplit("/",1)[0].replace("/download/", "/tag/")
    page = page.replace("@"+key+"@", link).replace("@"+key[0]+"v@", v).replace("@"+key[0]+"r@", release)
    guide = (root/folder/"GUIDE.md").read_text()
    for section in guide.split("\n## ")[1:]:
        title, *body = html.escape(section.strip()).split("\n\n")
        safe = 'data-safe="yes"' if title=="注意事项" else ""
        if safe and key=="lite":
            safe += ' id="safety"'
        topics.append(f'<details data-kind="{key}" {safe}><summary>{label} · {title}</summary>'+
                      "".join(f"<p>{s}</p>" for s in body)+"</details>")
page = page.replace("@topics@", "\n".join(topics))
for key, filename in {"icon":"branding/preview", "dark":"screenshots/lite-dark",
                      "light":"screenshots/lite-light","handoff":"screenshots/develop",
                      "git":"screenshots/repository"}.items():
    data = base64.b64encode((root/(filename+".png")).read_bytes()).decode()
    page = page.replace("@"+key+"@", "data:image/png;base64,"+data)
assert len(topics)>=14 and not re.search("@[a-z]+@",page)
dest = root/"docs"
dest.mkdir(exist_ok=True)
(dest/"index.html").write_text(page)
(dest/".nojekyll").touch()
print("Offline sections", len(topics), "bytes", len(page.encode()))
