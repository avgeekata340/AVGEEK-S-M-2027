"""Create a network-independent photo viewer from original game captures."""
from base64 import b64encode
from pathlib import Path
from zipfile import ZipFile
root=Path(__file__).resolve().parents[2]
out=root if (root/'konya/jet.glb').exists() else root/'output'
photos=[
 ('ucus-sonust','Şehir üzerinde','Dış kamera'),
 ('yildiz-acik','İniş takımları açık','Gövde altı'),
 ('yildiz-kapali','İniş takımları kapalı','Gövde altı'),
 ('kokpit-genis','Kokpit','Yatay ekran'),
 ('kokpit-dikey','Kokpit','Dikey ekran'),
 ('yatis-746','Yatışta','Takip kamerası'),
]
page="""<!doctype html>
<html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>SOLOTÜRK 88-0021 · Uçuş görüntüleri</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;background:#0b0c0d;color:#f5f5f3;font:15px system-ui;max-width:1180px;padding:24px clamp(14px,3vw,34px) 50px}nav,figcaption{display:flex;align-items:center;justify-content:space-between;gap:12px}nav{border-bottom:1px solid #373839;padding-bottom:19px}a{display:inline-flex;align-items:center;min-height:42px;color:inherit;text-decoration:none;border:1px solid #48494c;font-size:14px;padding:8px 13px;border-radius:4px}nav a:last-child{color:#121416;background:#f4f2ed}h1{font-size:clamp(26px,4vw,48px);margin:7px 0 10px;letter-spacing:-.04em}p{color:#b6b8ba;margin:0 0 24px;line-height:1.5}small{display:block;font:12px monospace;text-transform:uppercase;letter-spacing:.1em;color:#d8bd88;margin:28px 0 6px}figure{margin:0 0 28px;border-top:1px solid #343538;padding-top:16px}figcaption{margin-bottom:12px}strong{font-size:17px}span{display:block;color:#bcbdc1;font:13px system-ui;margin-top:4px}img{display:block;max-height:80vh;max-width:100%;height:auto;margin:auto;cursor:zoom-in}.image{background:#141517;overflow:auto}.image.zoom img{max-height:none;max-width:none;min-width:145%;cursor:zoom-out}a:focus-visible,img:focus-visible{outline:2px solid #e7c481}
</style><nav><a href="ucus.html">← Uçuşa dön</a><a href="AVGEEK-Fotograflar.zip" download>Tümünü indir ↓</a></nav>
<small>F-16C　/　88-0021</small><h1>SOLOTÜRK</h1>
<p>Görüntüyü büyütmek için dokun. Kaydırarak ayrıntıları inceleyebilirsin.</p><main>"""
with ZipFile(out/'AVGEEK-Fotograflar.zip','w') as z:
 for i,(name,title,note) in enumerate(photos,1):
  data=(out/'inceleme'/(name+'.jpg')).read_bytes()
  assert data.startswith(b'\xff\xd8') and data.endswith(b'\xff\xd9')
  z.writestr(name+'.jpg',data)
  src=b64encode(data).decode()
  page+=f'<figure id="{name}"><figcaption><div><strong>{i:02}　{title}</strong><span>{note}</span></div><a aria-label="{title} JPEG indir" download="{name}.jpg" href="inceleme/{name}.jpg">İndir ↓</a></figcaption><div class="image"><img tabindex="0" role="button" aria-pressed="false" alt="{title} · {note}" src="data:image/jpeg;base64,{src}"></div></figure>'
page+="""</main><script>
document.querySelectorAll('img').forEach(img=>{
 const parent=img.parentNode;
 img.onclick=()=>{const z=parent.classList.toggle('zoom');img.setAttribute('aria-pressed',z);parent.scrollLeft=(parent.scrollWidth-parent.clientWidth)/2};
 img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}};
 img.closest('figure').querySelector('a').href=img.src;
})
</script></html>"""
(out/'galeri.html').write_text(page,encoding='utf8')
