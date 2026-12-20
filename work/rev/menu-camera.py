from pathlib import Path
source=Path('render.py').read_text()
s=source.replace("cam=camera(*views[cfg][:3])","""views['hangar']=((14.1,-12.35,8.44),(3.04,-.6,2.33),39.2,2.64)
views['hangarFront']=((-15,-27,9),(-.4,0,2.64),56.5,2.64)
cam=camera(*views[cfg][:3])""")
exec(compile(s,"render.py","exec"))
