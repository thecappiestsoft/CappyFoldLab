"""Wartości wzorcowe 6 lekcji policzone BEZ kodu aplikacji: linie zgięć wyprowadzone ręcznie, składanie i obrysy w bibliotece Shapely.
Użycie: python tools/wzorzec.py  (zapisuje tests/wzorzec.json). Potrzebuje: pip install shapely"""
import json, math, os
from shapely.geometry import Polygon, LineString, box
from shapely.ops import split, unary_union
from shapely import affinity

s2, s3 = math.sqrt(2), math.sqrt(3)

def odbicie(p, a, b):
    """Odbicie wielokąta względem prostej przez a i b."""
    (x1, y1), (x2, y2) = a, b
    t = math.atan2(y2 - y1, x2 - x1); c, s = math.cos(2 * t), math.sin(2 * t)
    return affinity.affine_transform(p, [c, s, s, -c, x1 - c * x1 - s * y1, y1 - s * x1 + c * y1])

def zegnij(warstwy, a, b, punkt, rozloz=False):
    """Każda warstwa to osobny wielokąt; przesuwa się strona zawierająca punkt."""
    strona = lambda q: (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])
    d = math.dist(a, b); u = ((b[0] - a[0]) / d, (b[1] - a[1]) / d)
    linia = LineString([(a[0] - 9 * u[0], a[1] - 9 * u[1]), (a[0] + 9 * u[0], a[1] + 9 * u[1])])
    wynik = []
    for w, slad in warstwy:
        czesci = [g for g in split(w, linia).geoms if g.area > 1e-10]
        for g in czesci:
            ruch = strona(g.representative_point().coords[0]) * strona(punkt) > 0 and not rozloz
            wynik.append((odbicie(g, a, b), slad + [(a, b)]) if ruch else (g, slad))
    return wynik

def rozloz(warstwy):
    wynik = []
    for w, slad in warstwy:
        for a, b in reversed(slad): w = odbicie(w, a, b)
        wynik.append((w, []))
    return wynik

def ile_warstw(warstwy):
    """Największa liczba nakładających się wielokątów: punkty próbne w komórkach podziału wszystkimi krawędziami."""
    from shapely.ops import polygonize
    siatka = unary_union([w.exterior.buffer(0) if False else LineString(w.exterior.coords) for w, _ in warstwy])
    naj = 0
    for k in polygonize(siatka):
        if k.area < 1e-9: continue
        p = k.representative_point(); naj = max(naj, sum(1 for w, _ in warstwy if w.buffer(-1e-9).contains(p)))
    return naj

def opis(warstwy):
    o = unary_union([w.buffer(1e-10, join_style=2) for w, _ in warstwy])
    assert o.geom_type == 'Polygon' and not o.interiors
    return {'sciany': len(warstwy), 'poleScian': sum(w.area for w, _ in warstwy), 'poleObrysu': o.area, 'obwod': o.exterior.length, 'warstwy': ile_warstw(warstwy)}

def lekcja(kroki):
    w = [(box(0, 0, 1, 1), [])]; stany = [opis(w)]
    for k in kroki:
        w = rozloz(w) if k == 'rozloz' else zegnij(w, *k)
        stany.append(opis(w))
    return stany

R = True
A, B, C, D, S = (0, 0), (1, 0), (1, 1), (0, 1), (.5, .5)
t = s2 - 1                      # tangens 22,5 stopnia
P = (.5, s3 / 2)
g20, g40 = math.radians(20), math.radians(40)
# Trysekcja: A' = (x, 1/4) leży na półprostej pod kątem 20 stopni; zgięcie to symetralna odcinka AA'
Ap = (.25 / math.tan(g20), .25); m = (Ap[0] / 2, .125)
# Kapibara: S po kroku 3 jest w (0,65; 0,7), R w (1/2; 1/2), stąd W w połowie odcinka RS
N, W = (0, .5), (.575, .6)
Sk, K3 = (.65, .7), (.5, .8125)
def odb(p, a, b):
    q = odbicie(LineString([p, (p[0] + 1, p[1])]), a, b); return q.coords[0]
S4, K4 = odb(Sk, N, W), odb(K3, N, W)
cw = lambda p, q, k=.25: (p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k)

U = lambda u, v: (.5 + (u + v) / 2, .5 + (v - u) / 2)  # układ przekątnych: u wzdłuż DB, v wzdłuż AC, jednostka to pół przekątnej
ucho = 3 / 8 * math.sin(2 * math.atan2(5 / 8 - 1 / 3, 2 / 3)) / 2  # połowa wysokości czubka ucha nad DB
lekcje = {
    'halves': [((0, .5), (1, .5), D), ((.5, 0), (.5, 1), B), ((.5, 0), (0, .5), A), 'rozloz', (A, C, B), (B, D, A)],
    'diagonal': [(B, D, A, R), (A, C, B, R), (B, (0, t), A), (B, (1 - t, 1), C), (B, D, (.9, .9))],
    'equilateral': [((.5, 0), (.5, 1), B, R), (A, (1, 1 / s3), B), 'rozloz', (A, P, D), (B, P, C), (A, P, (0, 1))],
    'haga': [((.5, 0), (.5, 1), D, R), ((0, 5 / 8), (1, 1 / 8), A), 'rozloz', ((0, 1 / 3), (1, 1 / 3), A), ((0, 2 / 3), (1, 2 / 3), C)],
    'capybara': [(A, C, B, R), (D, B, C), (U(5 / 8, 0), U(1 / 3, -2 / 3), U(.9, 0)), (U(-5 / 8, 0), U(-1 / 3, -2 / 3), U(-.9, 0)), (U(-1, -3 / 4), U(1, -3 / 4), A),
                 (U(-1, ucho), U(1, ucho), U(0, 1)), (U(.5, -1), U(.5, 1), U(.6, 0)), (U(-.5, -1), U(-.5, 1), U(-.6, 0))],
    'trisection': [(A, (1 / s3, 1), D, R), ((0, .5), (1, .5), D, R), ((0, .25), (1, .25), A, R), (m, (m[0] - Ap[1], m[1] + Ap[0]), A, R), (A, (1, math.tan(g20)), B, R), (A, (1, math.tan(g40)), B, R)],
}
wynik = {k: lekcja(v) for k, v in lekcje.items()}
# Wartości znane z rachunku na kartce
bl = lambda x, y: abs(x - y) < 1e-8
assert bl(wynik['halves'][3]['poleObrysu'], 1 / 8) and bl(wynik['equilateral'][6]['poleObrysu'], s3 / 4) and bl(wynik['equilateral'][6]['obwod'], 3)
assert bl(wynik['diagonal'][4]['poleObrysu'], 2 - s2) and bl(wynik['haga'][5]['poleObrysu'], 1 / 3) and bl(wynik['haga'][2]['poleObrysu'], 61 / 96)
wynik['pomiary'] = {  # odpowiedzi policzone wzorami
    'halves': {'1': 1 / 2, '2': 1 / 4, '3': 8, '4': 1 / 8, '6': 1 / 4}, 'diagonal': {'1': 45, '2': 90, '3': 22.5, '4': s2 - 1, '5': 45},
    'equilateral': {'3': 60, '6': s3 / 4}, 'haga': {'2': 2 / 3, '3': 1 / 3, '5': 1 / 3}, 'capybara': {'3': 45, '8': 2}, 'trisection': {'1': 60, '5': 20, '6': 20}}
plik = os.path.join(os.path.dirname(__file__), '..', 'tests', 'wzorzec.json')
json.dump(wynik, open(plik, 'w', encoding='utf8'), indent=1); print('zapisano', os.path.normpath(plik))
for k in lekcje: print(k, [(s['sciany'], s['warstwy'], round(s['poleObrysu'], 4)) for s in wynik[k]])
