"""Adobe Illustrator EPS (AI private data) -> SVG. Decodes the ASCII85+zlib AI9 stream, parses AI path operators (m l c v y h f s b n ...).
usage: python3 ai2svg.py in.eps out.svg"""
import sys, re, base64, zlib
def decode(path):
    raw = open(path, 'rb').read()
    i = raw.find(b'%AI9_DataStream'); j = raw.find(b'%AI9_PrivateDataEnd', i)
    seg = raw[i + 15:j]
    t = b''.join(l[1:] if l.startswith(b'%') else l for l in seg.splitlines()).strip().split(b'~>')[0]
    return zlib.decompress(base64.a85decode(t, adobe=False, ignorechars=b' \t\n\r\v')).decode('latin1')
def convert(path):
    txt = decode(path)
    bb = re.search(r'%%HiResBoundingBox:\s*([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)', txt)
    x0, y0, x1, y1 = [float(v) for v in bb.groups()]
    body = txt[txt.find('%%EndSetup'):] if '%%EndSetup' in txt else txt
    out = []; d = []; fill = '#000'; stroke = '#000'; sw = 1; cur = (0, 0); stats = {'paths': 0}
    col = lambda r, g, b: '#%02x%02x%02x' % tuple(max(0, min(255, round(float(v) * 255))) for v in (r, g, b))
    def cmyk(c, m, y, k): c, m, y, k = map(float, (c, m, y, k)); return col((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k))
    def flush(op):
        nonlocal d
        if not d: return
        ds = ' '.join(d); d = []
        if op in 'nN': return
        f = fill if op in 'fFbB' else 'none'; s = stroke if op in 'sSbB' else 'none'
        out.append(f'<path d="{ds}" fill="{f}" stroke="{s}" stroke-width="{sw}" fill-rule="nonzero"/>'); stats['paths'] += 1
    for line in body.replace('\r', '\n').split('\n'):
        p = line.strip().split()
        if not p: continue
        op = p[-1]; a = p[:-1]
        try:
            if op == 'm' and len(a) == 2: flush('N') if False else None; d.append(f'M{a[0]},{a[1]}'); cur = (a[0], a[1])
            elif op in ('l', 'L') and len(a) == 2: d.append(f'L{a[0]},{a[1]}'); cur = (a[0], a[1])
            elif op in ('c', 'C') and len(a) == 6: d.append('C' + ','.join(a)); cur = (a[4], a[5])
            elif op in ('v', 'V') and len(a) == 4: d.append(f'C{cur[0]},{cur[1]},' + ','.join(a)); cur = (a[2], a[3])
            elif op in ('y', 'Y') and len(a) == 4: d.append(f'C{a[0]},{a[1]},{a[2]},{a[3]},{a[2]},{a[3]}'); cur = (a[2], a[3])
            elif op in ('h', 'H'): d.append('Z')
            elif op in ('f', 'F', 's', 'S', 'b', 'B', 'n', 'N'):
                if op in 'fsbn': d.append('Z') if d and d[-1] != 'Z' else None
                flush(op)
            elif op == 'Xa' and len(a) >= 7: fill = col(*a[-3:])
            elif op == 'XA' and len(a) >= 7: stroke = col(*a[-3:])
            elif op == 'k' and len(a) == 4: fill = cmyk(*a)
            elif op == 'K' and len(a) == 4: stroke = cmyk(*a)
            elif op == 'g' and len(a) == 1: fill = col(a[0], a[0], a[0])
            elif op == 'G' and len(a) == 1: stroke = col(a[0], a[0], a[0])
            elif op == 'w' and len(a) == 1: sw = float(a[0])
        except Exception: pass
    w, h = x1 - x0, y1 - y0
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {-y1} {w} {h}" width="{w:.0f}" height="{h:.0f}"><rect x="{x0}" y="{-y1}" width="{w}" height="{h}" fill="#fff"/><g transform="scale(1,-1)">' + '\n'.join(out) + '</g></svg>'
    return svg, stats
if __name__ == '__main__':
    svg, st = convert(sys.argv[1]); open(sys.argv[2], 'w').write(svg); print(st, len(svg), 'bytes')
