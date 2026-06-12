# Koń w Świdniku — przygodowa gra 3D

Przeglądarkowa gra przygodowa 3D, w której wcielasz się w konia Kasztana zwiedzającego
Świdnik: rynek, fabrykę PZL-Świdnik, ogródki działkowe i lotnisko. Bez instalacji,
bez bundlera — czysty JavaScript + Three.js.

## Jak uruchomić

```bash
python3 -m http.server 8000
# otwórz http://localhost:8000
```

(albo dowolny inny serwer statyczny — gra nie ma zależności poza dołączonym `vendor/three.module.js`)

## Sterowanie

| Klawisz | Akcja |
|---|---|
| `W` / `S` (lub strzałki) | jazda przód / tył |
| `A` / `D` | skręt |
| `Shift` | galop |
| `Spacja` | skok |
| `E` | rozmowa / dalej w dialogu |

## Fabuła i zadania

1. Wyjdź z łąki i dotrzyj na rynek Świdnika.
2. Pomóż pani Krysi pozbierać 5 jabłek rozsypanych na rynku.
3. Zanieś list do inżyniera Heńka w fabryce PZL-Świdnik.
4. Przynieś Heńkowi 3 marchewki z ogródków działkowych.
5. Galopuj na lotnisko i obejrzyj start śmigłowca — finał pokazu należy do Ciebie.

Niebieska świetlna kolumna zawsze wskazuje aktualny cel.

## Struktura projektu

```
index.html      — strona gry + nakładki UI (start, HUD, dialogi, koniec)
css/style.css   — stylowanie interfejsu
js/main.js      — pętla gry, kamera, światła, finał ze śmigłowcem
js/world.js     — proceduralny Świdnik (rynek, ratusz, kościół, bloki, PZL, lotnisko, działki, łąka)
js/horse.js     — proceduralny model konia + sterowanie, fizyka, animacja
js/people.js    — proceduralne postacie NPC
js/quests.js    — system zadań, znaczniki celu, przedmioty, dialogi
js/ui.js        — HUD, dialogi, ekrany start/koniec, komunikaty
js/audio.js     — dźwięki syntezowane WebAudio (kopyta, fanfary, śmigłowiec)
js/input.js     — klawiatura
js/collision.js — kolizje (okręgi i prostokąty)
js/util.js      — tekstury canvas, etykiety 3D
vendor/         — Three.js r165 (dołączony lokalnie, działa offline)
```

## Parametry debugowania

- `?autostart=1` — pomija ekran startowy (przydatne do testów).
- `?tp=x,z,yaw` — teleportuje konia, np. `?tp=78,-18,1.57` (fabryka PZL).
- `?step=n` — przeskakuje do zadania `n` (1–8, wymaga `autostart=1`).

---

## Ulepszony prompt

Poniżej dopracowana wersja oryginalnego polecenia („napisz grę przygodową 3d koń
w świdniku"), użyta jako specyfikacja tej gry:

> Napisz kompletną przeglądarkową **grę przygodową 3D pt. „Koń w Świdniku"**
> w Three.js (czysty JavaScript ES Modules, bez bundlera i bez zewnętrznych
> zasobów — cała grafika proceduralna, dźwięk syntezowany przez WebAudio).
>
> **Bohater i sterowanie:** grasz koniem Kasztanem widzianym z kamery
> trzecioosobowej płynnie podążającej za nim. Sterowanie: WASD/strzałki
> (jazda i skręt), Shift — galop, Spacja — skok, E — interakcja. Koń ma być
> proceduralnym modelem low-poly z animowanymi nogami, głową i ogonem,
> z fizyką skoku, kolizjami z budynkami/drzewami i odgłosem kopyt zależnym
> od tempa.
>
> **Świat:** stylizowany low-poly Świdnik o wymiarach ok. 400×400 m:
> rynek z fontanną, ratusz z zegarem, kościół, osiedle bloków, fabryka
> **PZL-Świdnik** z hangarem i szyldem, **lotnisko z pasem startowym
> i śmigłowcem** (wirniki się kręcą), ogródki działkowe, łąka startowa
> ze stajnią i płotem, drogi, latarnie, ławki, drzewa, dryfujące chmury,
> cienie od słońca i mgła dystansowa.
>
> **Rozgrywka:** liniowy ciąg zadań prowadzony świetlnym znacznikiem celu
> i tekstem misji w HUD: (1) dotrzyj na rynek, (2) porozmawiaj z panią
> Krysią i zbierz 5 jabłek, (3) zanieś list inżynierowi Heńkowi do PZL,
> (4) przynieś 3 marchewki z działek, (5) galopuj na lotnisko — finał:
> śmigłowiec startuje i okrąża miasto, gra pokazuje ekran końcowy
> z czasem przejścia. NPC mają imiona nad głowami, obracają się do gracza
> i prowadzą dialogi po polsku z lekkim humorem.
>
> **UI/UX:** ekran startowy z fabułą i sterowaniem, HUD (cel misji, licznik
> przedmiotów, czas gry), okno dialogowe, komunikaty „toast", ekran końcowy
> z przyciskiem ponownej gry. Całość po polsku, czytelna typografia,
> nowoczesny wygląd (zaokrąglone panele, rozmycie tła).
>
> **Jakość:** kod podzielony na moduły (świat, koń, NPC, zadania, UI, audio,
> wejście, kolizje), stały krok logiki niezależny od FPS (ogranicz `dt`),
> obsługa zmiany rozmiaru okna, brak błędów w konsoli, uruchamianie przez
> dowolny serwer statyczny oraz parametr `?autostart=1` do testów
> automatycznych.
