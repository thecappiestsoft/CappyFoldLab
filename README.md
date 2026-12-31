# CappyFoldLab

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappyFoldLab na CappySoft.pl](https://cappysoft.pl/2026/12/26/cappyfoldlab/)

Laboratorium geometrii z kartki papieru. Uczniowie składają prawdziwy kwadrat, a ekran pokazuje ten sam krok w 3D, rysuje wzór zgięć i mierzy kąty, długości, pola i warstwy. Dla klas 4–8 i liceum. Działa w przeglądarce, bez internetu, bez konta i bez instalacji, po polsku i angielsku.

**Aplikacja:** https://app.cappysoft.pl/CappyFoldLab/

## Co potrafi

- **Sześć lekcji:** Połowy i ćwiartki, Przekątna i 45°, Trójkąt równoboczny z kwadratu, Trzy równe części bez linijki (twierdzenie Hagi), Kapibara z kwadratu, Trysekcja kąta.
- **Krok po kroku:** animacja zgięcia, suwak kąta od 0° do 180°, obracanie, zbliżanie, przezroczyste i rozsunięte warstwy.
- **Wzór zgięć obok modelu:** doliny i grzbiety różnią się kolorem i rodzajem linii.
- **Pomiar:** kąt, długość, pole ściany, pole całości, obwód, liczba warstw. Wynik jest też ułamkiem lub pierwiastkiem, na przykład 2/3 albo √2 − 1.
- **Pytania z ukrytą odpowiedzią:** najpierw hipoteza i pomiar na papierze, potem wynik i uzasadnienie.
- **Edytor wzoru zgięć:** każdy wierzchołek sprawdza warunki Kawasakiego i Maekawy.
- **Druk na A4:** kwadrat 180 mm, karta zadań (także z większymi rysunkami i mniejszą ilością tekstu), szablon do papieru 15 cm.
- **Pliki:** wczytywanie i zapis FOLD, zapis SVG i PNG.

Skróty klawiszowe pokazuje klawisz `?`.

## Czego nie robi

- Zna tylko proste zgięcia: cały plik warstw wzdłuż jednej prostej. Nie ma zgięć wpuszczanych ani rozpłaszczanych.
- Edytor sprawdza każdy wierzchołek osobno. Zielone wierzchołki nie gwarantują, że cały wzór da się złożyć na płasko.
- Papier w modelu jest idealny. Prawdziwa kartka ma grubość, więc pomiary uczniów będą się trochę różnić.
- Bez WebGL nie ma widoku 3D. Zostaje komunikat, wzór zgięć, rysunek złożonej kartki, pytania i druk.

## Uruchomienie

Otwórz `index.html` albo jeden plik `dist/CappyFoldLab.html`. Przed drukiem ustaw skalę 100% i sprawdź linijką odcinek kontrolny 100 mm.

## Budowa

Geometria (`js/geom.js`, `js/axioms.js`, `js/fold.js`) nie zależy od ekranu i działa też w Node. Obraz 3D rysuje własny kod WebGL (`js/gl.js`), a program nie używa żadnych bibliotek. Lekcje są w `js/lessons.js`: krok podaje aksjomat i punkty, a linię zgięcia liczy program. Model kapibary powstał dla tego projektu.

## Testy

```
node tests/test.js
node tools/bundle.js
node tests/przegladarka.js
python tools/wzorzec.py
```

- `test.js`: siedem aksjomatów, suma pól równa 1 po każdym kroku, kolejność warstw, warunki Kawasakiego i Maekawy, pliki FOLD, wartości z lekcji.
- `przegladarka.js`: gotowy plik w Chrome. Sprawdza lekcje, pomiary, edytor, strony papieru pod różnymi kątami, układ na kilku ekranach, wymiary wydruku, pracę bez WebGL i brak zapytań do sieci. Można podać część, na przykład `druk`.
- `wzorzec.py`: liczy wartości wzorcowe osobnym programem (Python i Shapely) i zapisuje je w `tests/wzorzec.json`.

Nie sprawdzono: składania z prawdziwej kartki, drukarki, słabego szkolnego laptopa, przeglądarek Safari i Firefox ani czytnika ekranu.

## English

An origami geometry lab for grades 4–12. Students fold a real paper square while the screen shows the same step in 3D, draws the crease pattern and measures angles, lengths, areas and layers. Six lessons, a crease pattern editor with Kawasaki and Maekawa checks, FOLD import and export, SVG and PNG export, and A4 worksheets. Works offline in one HTML file, with no account. Simple folds only.

© 2026 CappySoft.pl · Licencja MIT

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappyFoldLab/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.
