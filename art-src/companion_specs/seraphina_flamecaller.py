ID = 'seraphina-flamecaller'
TARGET_HEIGHT = 250
PARTS = {
    'body': dict(box=(34, 96, 384, 638), tol=34, holes=None, main=0.05, bars=False),
}


def layout(Layout):
    L = Layout(ID, unit=1.0)
    w, h = L.size['body']
    L.unit = TARGET_HEIGHT / h
    L.add('torso', 'body', at=(0, -h / 2), pivot=(0.5, 1.0), idle={'sy': 0.008, 'scaleSpeed': 1.3, 'rot': 0.004, 'rotSpeed': 1.1})
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
