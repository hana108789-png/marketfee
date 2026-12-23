# Draws static/favicon.ico (16-48) and static/favicon.png (192) from the same shapes as LOGO in build.js.
# Real files, not a data: URI: search engines fetch the icon by URL to show it next to a result.
from PIL import Image, ImageDraw

S = 1536 // 24  # one unit of the 24x24 logo, drawn large and scaled down
im = Image.new('RGBA', (24 * S, 24 * S), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
dot = lambda x, y, r: d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill='white')
d.rounded_rectangle([0, 0, 24 * S - 1, 24 * S - 1], 6 * S, fill='#2f5bd0')
pts = [(7, 15.5), (10.2, 11), (12.8, 13.6), (17, 8)]
d.line([(x * S, y * S) for x, y in pts], fill='white', width=2 * S)
for x, y in pts:
    dot(x, y, 1)
dot(17, 8, 1.6)
im.resize((192, 192), Image.LANCZOS).save('static/favicon.png', optimize=True)
im.resize((256, 256), Image.LANCZOS).save('static/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
