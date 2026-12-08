# 2 Euro Collection dla Obsidian

[![Dependency Security](https://github.com/wkasjanowicz/Obsidian-Two-Euro-Collection/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/wkasjanowicz/Obsidian-Two-Euro-Collection/actions/workflows/security.yml)

Mobilna wtyczka do Obsidian służąca do prowadzenia uporządkowanego katalogu monet 2 euro. Każda moneta jest zapisywana jako notatka Markdown z frontmatter YAML, okładki są przechowywane lokalnie w vault, a katalog może być synchronizowany z Numista. Wtyczka udostępnia dashboard z wyszukiwaniem, filtrami i oznaczaniem posiadanych monet.

<!-- VERSION-START -->
> Aktualna wersja wtyczki: **0.7.14**
<!-- VERSION-END -->

> Minimalna wersja Obsidian: **1.13.0**  
> Tylko desktop: **Nie**. Wtyczka działa również w Obsidian Mobile.

![Dashboard kolekcji 2 euro](Assets/desktop-main.png)

## Najważniejsze funkcje

- Generowanie i utrzymywanie katalogu monet 2 euro w plikach Markdown: osobna notatka dla każdej emisji i wariantu mennicy.
- Synchronizacja oficjalnych monet 2 euro z Numista. Domyślnie dodawane są tylko monety, których brakuje w kolekcji, więc posiadane monety nie zużywają zapytań API.
- Rozpoznawanie monet dodanych ręcznie i łączenie ich z Numista zamiast tworzenia duplikatów.
- Aktualizacja cen Numista na żądanie z przypomnieniem, gdy są nieaktualne, historia wartości kolekcji i historia cen każdej monety.
- Statystyki: postęp według krajów i lat, wartość kolekcji (UNC), koszt skompletowania, wydatki i monety do wymiany oraz mapa Europy pokolorowana według postępu w każdym kraju.
- Wspólne emisje wszystkich krajów strefy euro (2007, 2009, 2012, 2015, 2022) z postępem kraj po kraju.
- Własne zestawy monet (np. Zamki albo Na sprzedaż), każdy z postępem, filtrem, eksportami i stroną do udostępnienia.
- Sprawdzanie danych kolekcji (duplikaty, błędne daty, podejrzane ceny, brakujące pliki okładek…) z naprawą części problemów jednym kliknięciem.
- Grupowanie siatki według kraju lub roku; filtry: tekst, kraj, rok, zestaw, posiadanie, typ, monety do wymiany i kolor kropki okładki.
- Sortowanie według roku, kraju lub historii: ostatnio dodane, ostatnio nabyte i ostatnio zmienione monety.
- Eksport list brakujących, posiadanych lub wymiennych monet do listy Markdown oraz lista monet do druku (tabela dla każdego rocznika z nakładem, ceną zapłaconą i oznaczeniem posiadania); każda także jako plik CSV. Lista zakupów brakujących monet od najtańszych, z kosztem skompletowania.
- Zapis kolekcji jako strony internetowej w jednym pliku do udostępnienia: postęp, mapa i wszystkie monety z małymi zdjęciami.
- Własne nazwy monet (np. po polsku) wyświetlane zamiast angielskich tytułów z Numista.
- Cotygodniowe sprawdzanie w Numiście nowych monet 2 euro, których nie ma jeszcze w kolekcji, z propozycją synchronizacji.
- Widok kolekcji w Bazach (Bases) Obsidiana: galeria okładek i tabele wszystkich, brakujących, posiadanych monet i monet do wymiany.
- Pobieranie okładek do vaulta; własne okładki, blokada okładki, okładki referencyjne i dane o autorze zdjęcia.
- Usuwanie tła ze zdjęć (białego, czarnego lub dowolnego jednolitego) i zapis okładek w lekkim formacie WebP.
- Oznaczanie posiadania, liczby sztuk, daty i ceny zakupu za sztukę, waluty, stanu oraz uwag, z historią zmian każdej monety.
- Zaznaczanie wielu monet, duplikowanie, usuwanie i przetwarzanie obrazów.
- Interfejs po polsku, angielsku, niemiecku i francusku.
- Obsługa desktopu i telefonu.

## Instalacja

### Instalacja ręczna

1. Zamknij Obsidian albo wyłącz poprzednią wersję wtyczki.
2. W docelowym vault utwórz katalog:

   ```text
   .obsidian/plugins/two-euro-collection/
   ```

3. Skopiuj do niego pliki:

   ```text
   main.js
   manifest.json
   styles.css
   ```

4. Uruchom Obsidian.
5. Otwórz **Ustawienia → Wtyczki społecznościowe**.
6. W razie potrzeby wyłącz tryb ograniczony.
7. Włącz **2 Euro Collection**.

Docelowa struktura katalogu wtyczki:

```text
.obsidian/plugins/two-euro-collection/
├── main.js
├── manifest.json
└── styles.css
```

> Po podmianie istniejącej wersji przeładuj Obsidian. Na telefonie upewnij się, że cały katalog `.obsidian/plugins/two-euro-collection` został zsynchronizowany z urządzeniem.

### Pierwsze uruchomienie i konfiguracja początkowa

Po zainstalowaniu wtyczki otwórz **Ustawienia → 2 Euro Collection**.

Przed rozpoczęciem pracy sprawdź ustawienia lokalizacji kolekcji:

- **Katalog główny** – katalog nadrzędny, w którym będzie przechowywana kolekcja;
- **Nazwa kolekcji** – nazwa katalogu kolekcji 2 euro;
- **Katalog monet** – katalog zawierający notatki poszczególnych monet;
- **Katalog okładek** – katalog przeznaczony na lokalne obrazy monet.

W sekcji **Konfiguracja początkowa** dostępne są dwa kroki inicjalizacji.

#### Krok 1: Utwórz strukturę kolekcji

Wybierz **Utwórz strukturę**.

Wtyczka utworzy katalogi wymagane do działania kolekcji oraz główny dashboard. Ten krok należy wykonać jako pierwszy podczas konfiguracji nowego vault.

Przykładowa struktura:

`````text
2 Euro/
├── 🪙 Kolekcja 2 Euro.md
├── Coins/
└── Covers/

Notatka dashboardu zawiera blok kodu:

````markdown
```two-euro-collection

`````

````

Nie usuwaj tego bloku, jeżeli dashboard ma być nadal wyświetlany.

#### Krok 2: Zainstaluj kolekcję startową

Ten krok jest opcjonalny.

Wybierz **Zainstaluj kolekcję startową**, aby dodać przygotowany zestaw przykładowych monet wraz z lokalnymi okładkami.

Kolekcja startowa ma ułatwić rozpoczęcie pracy z wtyczką. Nie reprezentuje kolekcji autora i wszystkie zaimportowane monety są początkowo oznaczone jako nieposiadane.

Podczas instalacji:

- tworzone są tylko brakujące monety;
- istniejące monety nie są zastępowane;
- istniejące dane użytkownika nie są modyfikowane;
- przygotowane okładki są zapisywane lokalnie;
- okładki z kolekcji startowej są chronione przed automatycznym zastąpieniem.

Ponowne uruchomienie instalacji kolekcji startowej nie powinno tworzyć duplikatów istniejących monet.

Po zakończeniu konfiguracji otwórz kolekcję za pomocą ikony wstążki lub polecenia 2 Euro Collection: Otwórz kolekcję.

#### Dalsze uzupełnianie kolekcji

Po wykonaniu konfiguracji początkowej katalog można rozwijać na dwa sposoby:

**1. Synchronizacja z Numista**
- Skonfiguruj klucz API Numista.
- Otwórz dashboard kolekcji.
- Otwórz prawy panel 2 Euro Collection, jeżeli nie jest widoczny.
- Wybierz Synchronizuj.
- Poczekaj na zakończenie synchronizacji.
- W razie potrzeby wybierz Pobierz okładki, aby pobrać brakujące obrazy.

Synchronizacja tworzy lub aktualizuje notatki dla oficjalnych emisji 2 euro. Zachowywane są lokalne informacje o posiadaniu oraz chronione lub własne okładki.

**2. Ręczne dodawanie monet**
- Wybierz + Dodaj w prawym panelu albo uruchom polecenie 2 Euro Collection: Dodaj monetę.
- Uzupełnij co najmniej pola Kraj, Rok i Tytuł / motyw.
- Wybierz typ Narodowa albo Okolicznościowa.
- Dodaj oznaczenie mennicy, jeżeli emisja ma wariant menniczy.
- Wybierz Zapisz.

## Konfiguracja API Numista

Numista udostępnia API do swojego katalogu numizmatycznego. Zaloguj się do Numista, aktywuj dostęp do API i wygeneruj klucz na stronie API. Dokumentacja: [oficjalna strona Numista API](https://pl.numista.com/api/index.php) oraz [dokumentacja API](https://en.numista.com/api/doc/index.php).

Konfiguracja we wtyczce:

1. Otwórz **Ustawienia Obsidian → 2 Euro Collection**.
2. Wklej klucz w polu **Klucz API Numista**.
3. Opuść stronę ustawień. Obsidian zapisuje ustawienia wtyczki automatycznie.
4. Uruchom **Synchronizuj**.

> Klucz API jest przechowywany w bezpiecznym magazynie sekretów Obsidiana (wybierz lub utwórz sekret w polu **Klucz API Numista**); klucz zapisany w `data.json` przez starsze wersje wtyczki zostanie tam przeniesiony automatycznie.

### Synchronizacja, ceny i zapytania API

- **Tylko nowe monety (domyślnie).** Synchronizacja pomija monety, które już są w kolekcji, i nie wysyła o nie żadnych zapytań. Moneta jest rozpoznawana po identyfikatorze Numista, a monety dodane ręcznie po kraju, roku, tytule i mennicy (bez względu na wielkość liter i interpunkcję). Monety dodane ręcznie są łączone z Numista zamiast duplikowane. Aby ponownie sprawdzać i aktualizować istniejące monety, włącz w ustawieniach **Aktualizuj istniejące monety podczas synchronizacji**.
- **Monety narodowe** to w Numista jeden typ obejmujący wiele lat. Bez filtra roku plugin dodaje tylko brakujące roczniki. Najszybciej działa synchronizacja z wybranym rokiem.
- **Ceny** nie są pobierane podczas synchronizacji. Użyj **Aktualizuj ceny** w panelu bocznym: aktualizuje monety widoczne na dashboardzie (bieżące filtry) i przed startem podaje liczbę zapytań. W oknie każdej monety jest też **Uaktualnij dane z Numista**.
- **Przypomnienie o cenach.** Gdy ceny nie były aktualizowane przez 30 dni (do zmiany w ustawieniach, 0 wyłącza), dashboard pokazuje przypomnienie z przyciskami **Aktualizuj ceny** i **Później**, który ukrywa je na tydzień. Pojawia się tylko, gdy jest ustawiony klucz API Numista, a kolekcja ma monety połączone z Numista. Regularne aktualizacje utrzymują aktualną wartość kolekcji i uzupełniają [historię cen](#historia-cen).
- **Licznik zapytań.** Po każdej operacji powiadomienie pokazuje liczbę zużytych zapytań Numista, a ustawienia wtyczki — sumę w bieżącym miesiącu.
- **Pamięć podręczna.** Dane katalogu pobrane z Numista są używane ponownie przez 7 dni (do zmiany, 0 wyłącza), więc powtórna synchronizacja tego samego zakresu prawie nic nie kosztuje.
- **Przerwanie.** W trakcie synchronizacji, aktualizacji cen, pobierania okładek lub konwersji panel boczny pokazuje przycisk **Przerwij** (dostępny też jako polecenie).
- Jeśli Numista odrzuci klucz API (HTTP 401/403), synchronizacja od razu się zatrzymuje z czytelnym komunikatem.
- **Nowe monety.** Po uruchomieniu wtyczka sprawdza w Numiście (domyślnie co 7 dni, do zmiany w ustawieniach, 0 wyłącza) monety 2 euro z bieżącego roku — od października także z następnego — których nie ma w kolekcji. Zużywa 3–6 zapytań, a gdy coś znajdzie, pokazuje powiadomienie z przyciskiem **Synchronizuj** dla danego roku. Polecenie **Sprawdź w Numiście nowe monety 2 euro** uruchamia sprawdzenie w dowolnej chwili.
- Polecenie **Pokaż raport ostatniej synchronizacji** wyświetla typy Numista pominięte przy ostatniej synchronizacji wraz z powodem (inny kraj, nie jest oficjalną monetą 2 euro, dopasowano istniejącą monetę…) — pomaga, gdy jakiejś monety brakuje.

### Dane odczytywane z Numista

Dla obsługiwanych oficjalnych emisji wtyczka może pobrać i zapisać:

- emitenta/kraj;
- rok i oznaczenie mennicy;
- tytuł/motyw;
- typ narodowy lub okolicznościowy;
- identyfikator typu i emisji Numista;
- adres wpisu w Numista;
- nakład;
- adres zdjęcia awersu;
- autora/prawa do zdjęcia i licencję, jeśli są dostępne;
- wartości numizmatyczne według stanów zachowania w EUR, jeśli API je udostępnia.

Synchronizator ogranicza wyniki do oficjalnych emitentów 2 euro oraz obiektów typu standardowa moneta obiegowa lub obiegowa moneta okolicznościowa. Medale, żetony, próby, wzory, emisje fantasy, pamiątki, repliki i kopie są odrzucane. Polecenie **Usuń nieoficjalne importy Numista** może oczyścić starsze dane, zachowując monety posiadane, zablokowane okładki, własne okładki i wpisy ręczne.

## Odczytywanie lokalnych danych monet

Każda pozycja katalogu jest zwykłym plikiem Markdown w katalogu `Coins`. Wtyczka odczytuje frontmatter YAML i przedstawia dane jako kartę na dashboardzie.

Przykład:

```yaml
---
coin_id: coin-12345-67890
denomination: 2
currency: EUR
country: Finland
year: '1999'
coin_type: national
title: 2 Euro (1st type, 1st map)
title_custom: ''
mint_mark: M
owned: true
quantity: 1
acquisition_date: 2026-01-15
acquisition_price: 4.50
acquisition_currency: EUR
condition: UNC
source: numista
numista_id: '12345'
numista_issue_id: '67890'
cover: '[[11 - Collections/2 Euro/Covers/Finland-1999-National-M.png]]'
reference_year: '1999'
cover_locked: true
own_cover: false
added: 2026-01-15T10:30
change_log:
  - date: 2026-01-15T10:32
    field: owned
    from: false
    to: true
---
````

`title_custom` to Twoja własna nazwa monety (zob. [Własne nazwy monet](#własne-nazwy-monet)); pole jest puste, jeśli jej nie ustawisz. `added` zapisuje moment utworzenia notatki i służy do sortowania **Ostatnio dodane**; notatki utworzone przed wersją 0.7.5 nie mają tego pola i używana jest data utworzenia pliku. `change_log` to lista zmian wprowadzonych w edytorach (zob. [Historia zmian](#historia-zmian)). `price_history` przechowuje ceny z Numista w czasie (zob. [Historia cen](#historia-cen)).

Notatki można przeglądać i edytować bezpośrednio, ale bezpieczniej używać edytora wtyczki, ponieważ normalizuje on pola i odświeża dashboard.

## Okładki i obrazy

Okładki są zapisywane w skonfigurowanym katalogu `Covers` i linkowane z frontmatter notatki monety.

### Pobieranie brakujących okładek

Wybierz **Pobierz okładki** w panelu albo uruchom polecenie **2 Euro Collection: Pobierz brakujące okładki**. Operacja:

- przetwarza wpisy Numista bez lokalnej okładki;
- pomija okładki zablokowane;
- pobiera zdjęcie awersu z Numista;
- zapisuje obraz lokalnie;
- aktualizuje notatkę Markdown.

### Zarządzanie okładką pojedynczej monety

Kliknij obraz monety, aby otworzyć okno **Okładka i dane monety**.

![Okładka i dane monety](Assets/desktop-coin-editor.png)

Dostępne akcje:

- **Usuń tło**: usuwa jasne tło i zapisuje chroniony plik PNG.
- **Moneta katalogowa**: usuwa tło, kadruje i centruje monetę, lekko koryguje kontrast i światła, zapisuje PNG oraz blokuje okładkę.
- **Pobierz okładkę z dysku**: importuje lokalny obraz, oznacza go jako własny, ustawia rok referencyjny na rok monety i blokuje okładkę.
- **Pobierz okładkę z Numista**: pobiera obraz Numista dla danej monety.
- **Uaktualnij dane z Numista**: odświeża dane katalogowe, autora/licencję zdjęcia, nakład i dostępne wartości.
- **Cofnij zmianę**: przywraca ostatni zapisany stan notatki i okładki danej monety.

### Ochrona okładki i okładki referencyjne

- **Zablokuj okładkę** (`cover_locked: true`) chroni obraz przed podmianą podczas synchronizacji i masowego pobierania.
- **Własny cover** (`own_cover: true`) również wymusza ochronę okładki.
- **Rok referencyjny okładki** pozwala użyć obrazu z innego rocznika tego samego kraju i typu monety.
- Podpowiedzi roku referencyjnego pochodzą z zablokowanych monet o tym samym kraju, tytule i typie.

### Kolory kropek na obrazach

Kropka w prawym górnym rogu obrazu opisuje stan okładki:

- **Zielona**: obraz jest zgodny z rokiem monety.
- **Pomarańczowa**: karta korzysta z obrazu referencyjnego z innego roku.
- **Czerwona**: brakuje roku referencyjnego albo nie udało się odnaleźć wskazanej okładki referencyjnej.
- **Niebieska**: używana jest własna, chroniona okładka.

Kolory kropek opisują obraz i referencję. Nie oznaczają posiadania monety. Aby wyświetlić tylko monety z kropką w jednym kolorze, użyj filtra **Kropka okładki** w panelu bocznym.

## Filtrowanie i sortowanie

Otwórz prawy panel poleceniem **2 Euro Collection: Otwórz panel kolekcji**. Dostępne filtry:

- **Szukaj**: kraj, tytuł, rok lub mennica;
- **Kraj**;
- **Rok**;
- **Wszystkie**;
- **Posiadane**;
- **Brakujące**;
- **Okolicznościowe**;
- **Narodowe**;
- **Do wymiany (2+)**: posiadane monety, których masz co najmniej dwie sztuki;
- **Kropka okładki**: monety, których [kropka na obrazie](#kolory-kropek-na-obrazach) jest zielona, pomarańczowa, czerwona lub niebieska.

Dostępne sortowanie:

- Rok: rosnąco;
- Rok: malejąco;
- Kraj: rosnąco;
- Kraj: malejąco;
- **Ostatnio dodane**: najnowsze notatki monet na początku (pole `added`, a gdy go brak — data utworzenia pliku). Monety dodane jedną synchronizacją mają tę samą datę i zachowują kolejność według roku;
- **Ostatnio nabyte**: według daty nabycia, od najnowszej; monety bez daty są na końcu;
- **Ostatnio zmienione**: według ostatniej zmiany notatki, od najnowszej. Zmianą jest też aktualizacja cen i okładek z Numista.

**Grupowanie** według kraju lub roku dodaje nagłówki z postępem każdej grupy (na przykład `France 34 / 41`). Kolejność grup idzie za kierunkiem sortowania.

Licznik nad siatką jest obliczany dla aktualnie przefiltrowanej listy, na przykład `Posiadane: 6 / 48` po zastosowaniu filtrów. Filtry, sortowanie i grupowanie są zapamiętywane po ponownym uruchomieniu Obsidiana.

Klawiatura: strzałki przechodzą między kartami, **Enter** otwiera monetę, **spacja** ją zaznacza.

![Widok pięciu kolumn i filtrów](Assets/desktop-five-columns.png)

## Statystyki i historia wartości

Rozwiń **Statystyki** nad siatką. Wszystkie liczby dotyczą monet pasujących do bieżących filtrów:

![Statystyki z mapą postępu](Assets/desktop-statistics-pl.png)

Na zrzucie od góry: karty podsumowania (posiadane monety, wartość kolekcji, wydatki, koszt skompletowania, monety do wymiany), mapa postępu Europy z legendą, paski postępu według kraju i według roku oraz historia wartości całej kolekcji ze zmianą od poprzedniej migawki. Na mapie im jaśniejsza zieleń, tym więcej monet danego kraju masz; kraje spoza strefy euro są ciemnoszare, a małe kółka oznaczają mikropaństwa i Maltę. Liczby na zrzucie to przykładowe dane.

Sekcja zawiera:

- posiadane monety i postęp, na przykład `34 / 41 (83%)`;
- **wartość kolekcji (UNC)**: cena UNC z Numista × liczba sztuk posiadanych monet;
- **wydano na zakupy**: cena zakupu za sztukę × liczba sztuk, osobno dla każdej waluty;
- **do skompletowania (UNC)**: suma cen UNC z Numista brakujących monet oraz liczba brakujących bez ceny; ✓, gdy zakres jest kompletny;
- **monety do wymiany** i liczba zapasowych sztuk;
- postęp **według kraju** i **według roku** z paskami postępu;
- **mapa postępu** Europy: każdy kraj strefy euro jest pokolorowany od jasnego odcienia (nic nie posiadasz) do pełnej zieleni (komplet), kraje bez monet w filtrach są szare. Andora, Monako, San Marino, Watykan, Malta i Luksemburg mają też kropki, łatwiejsze do kliknięcia. Najedź na kraj, aby zobaczyć `posiadane / wszystkie (procent)`; kliknij, aby pokazać tylko jego monety, kliknij ponownie, aby pokazać wszystkie kraje. Mapa uwzględnia wszystkie filtry poza krajem, więc po kliknięciu jednego kraju pozostałe nadal są widoczne.

### Wspólne emisje

Pod statystykami zwijana sekcja **Wspólne emisje** pokazuje monety okolicznościowe wydane przez wszystkie kraje strefy euro z tym samym wzorem: 2007 Traktaty Rzymskie, 2009 Unia Gospodarcza i Walutowa, 2012 10 lat banknotów i monet euro, 2015 Flaga Unii Europejskiej i 2022 Program Erasmus. Moneta należy do wspólnej emisji, gdy zgadzają się jej rok i tytuł z Numista; uczestnikami są kraje, które mają monetę tej emisji w Twojej kolekcji.

![Sekcja Wspólne emisje](Assets/desktop-joint-issues-pl.png)

Zrzut pokazuje rozwiniętą sekcję: osobny blok dla każdej wspólnej emisji, po lewej rok i nazwa, po prawej liczba krajów, które już masz, zielony pasek postępu, a pod nim wszystkie kraje uczestniczące. Niemcy mają pięć mennic (A, D, F, G, J), więc ich etykieta je liczy (`4/5`); w 2015 Holandia wydała też warianty kolorowe (`3/4`). Kraje są ułożone alfabetycznie według nazw angielskich. Posiadanie na zrzucie to przykładowe dane.

Dla każdej emisji widać `posiadane / wszystkie kraje`, pasek postępu i etykietę każdego kraju:

- zielona ✓: masz wszystkie monety tego kraju z tej emisji;
- pomarańczowa ✓ z licznikiem, np. `Germany 4/5`: masz część mennic lub wariantów;
- szara ○: brak.

Kliknij etykietę, aby otworzyć edytor pierwszej brakującej monety tego kraju i zaznaczyć **Mam tę monetę**. Sekcja zawsze obejmuje całą kolekcję, niezależnie od filtrów, i pamięta, czy jest rozwinięta.

**Historia wartości** zapisuje jedną migawkę całej kolekcji dziennie. Migawka zapisuje się automatycznie po **Aktualizuj ceny** albo ręcznie poleceniem **Zapisz migawkę wartości kolekcji**.

### Zestawy

Zestawy to Twoje własne grupy monet w kolekcji, np. *Zamki*, *Prezent dla Tomka* albo *Na sprzedaż*. Moneta może należeć do kilku zestawów. Są zapisywane w notatce we właściwości `sets` (lista), więc można ich też używać w Bazach i wyszukiwaniu.

- **Dodawanie do zestawu:** zaznacz monety na dashboardzie, w panelu bocznym w polu **Zestaw zaznaczonych monet** wpisz nazwę (istniejące nazwy są podpowiadane) i kliknij **Dodaj do zestawu**; **Usuń z zestawu** je wyjmuje. Można też wpisać zestawy, oddzielone przecinkami, w polu **Zestawy** w edytorze monety.
- **Pokazanie zestawu:** wybierz go w filtrze **Zestaw** w panelu bocznym (**Bez zestawu** pokazuje monety spoza zestawów) albo kliknij go w sekcji **Zestawy** na dashboardzie.
- Sekcja **Zestawy**: pod statystykami zwijana sekcja pokazuje każdy zestaw z `posiadane / wszystkie (%)` i paskiem postępu. Zawsze obejmuje całą kolekcję; aktywny zestaw jest wyróżniony, a ponowne kliknięcie wyłącza filtr.

Gdy zestaw jest wybrany, statystyki, mapa, eksporty (listy, lista zakupów) i strona do udostępnienia obejmują tylko jego monety, więc każdy zestaw ma własny postęp i własną stronę. Synchronizacja nigdy nie zmienia zestawów, a dodanie lub usunięcie monety trafia do jej historii zmian.

## Eksport list

W panelu bocznym wybierz **Brakujące monety**, **Posiadane monety** albo **Monety do wymiany** (pozostałe opcje są opisane niżej) i kliknij **Eksportuj listę** (dostępne też jako polecenia). Eksport uwzględnia bieżące filtry kraju, roku, typu i wyszukiwania i tworzy w folderze kolekcji dwa pliki:

- notatkę Markdown z listą do odhaczania, pogrupowaną po krajach, z linkami do Numista — otwiera się automatycznie;
- plik CSV do arkusza kalkulacyjnego (UTF-8, poprawnie otwiera się w Excelu).

Lista do wymiany zawiera liczbę zapasowych sztuk, lista posiadanych — liczbę sztuk.

### Lista monet (tabela)

Wybierz **Lista monet (tabela)** i kliknij **Eksportuj listę** albo użyj polecenia **Eksportuj listę monet (wybrany zakres) jako tabelę do Markdown i CSV**. Lista obejmuje wszystkie monety z przefiltrowanego zakresu (posiadane i brakujące), jak drukowana lista kolekcjonera: osobna tabela dla każdego rocznika, z postępem rocznika w nagłówku, na przykład `2004 (2 / 6)`. Kolumny:

| Lp. | Kraj | Rodzaj | Motyw | Nakład | Cena zapłacona (PLN) | Mam |
| --: | --- | --- | --- | --: | --: | :-: |
| 1. | Finland | Okolicznościowa | Rozszerzenie Unii Europejskiej o 10 nowych państw | 1 000 000 | 12,50 | ✓ |
| 2. | Greece | Okolicznościowa | Igrzyska Olimpijskie w Atenach w 2004r. | 35 000 000 | 9,00 | ✓ ×3 |
| 3. | Vatican | Okolicznościowa | 75-ta rocznica istnienia Państwa Watykańskiego | 85 000 | | |

- numeracja biegnie przez wszystkie roczniki;
- motyw to własna nazwa monety, gdy interfejs nie jest po angielsku (zob. [Własne nazwy monet](#własne-nazwy-monet)), a w przeciwnym razie tytuł z Numista bez otoczki „2 Euro (...)”; po nim dopisywana jest mennica, na przykład `Holstentor · A`;
- cena zapłacona jest pokazywana tylko dla posiadanych monet. Waluta większości cen jest w nagłówku kolumny; cena w innej walucie zachowuje swój symbol, na przykład `4,00 €`;
- **Mam** pokazuje ✓, a ×N, gdy masz więcej niż jedną sztukę.

Aby wydrukować listę lub zapisać ją jako PDF, otwórz notatkę i użyj **Eksportuj do PDF** w Obsidianie. Plik CSV zawiera te same monety z osobnymi kolumnami rocznika, mennicy i waluty.

### Lista zakupów

Wybierz **Lista zakupów (od najtańszych)** i kliknij **Eksportuj listę**. Lista obejmuje brakujące monety z przefiltrowanego zakresu i pomaga planować zakupy, np. przed giełdą:

- **koszt skompletowania** zakresu według cen UNC z Numista oraz tabelę liczby brakujących monet i ich kosztu dla każdego kraju;
- listę do odhaczania brakujących monet od najtańszej, z ceną, krajem, rokiem, motywem, mennicą i linkiem do Numista, np. `- [ ] 3,00 € · Malta · 2021 · Hagar Qim`;
- na końcu monety bez ceny z Numista.

Ceny pochodzą z **Aktualizuj ceny**, więc najpierw je zaktualizuj. Plik CSV ma tę samą kolejność z osobnymi kolumnami ceny i waluty.

### Strona do udostępnienia

Wybierz **Strona do udostępnienia (HTML)** i kliknij **Eksportuj listę**. Po potwierdzeniu wtyczka zapisuje w folderze kolekcji plik `Kolekcja 2 euro <data>.html`: jeden plik, który otworzysz w każdej przeglądarce na komputerze i telefonie, wyślesz komuś albo umieścisz na stronie. Zawiera:

- ogólny postęp i mapę Europy pokolorowaną według postępu, z podpowiedzią dla każdego kraju;
- postęp według kraju;
- wszystkie monety z przefiltrowanego zakresu z małym zdjęciem okładki (lub okładki referencyjnej), rokiem, mennicą i motywem; posiadane mają ✓, brakujące są szare. Przyciski przełączają między wszystkimi, posiadanymi i brakującymi monetami.

Strona uwzględnia bieżące filtry i język interfejsu oraz dopasowuje się do jasnego i ciemnego motywu. Nie zawiera cen, zakupów, liczby sztuk ani uwag. Zdjęcia są zmniejszane do miniatur zapisanych w pliku, więc cała kolekcja daje plik o wielkości kilku MB, a jego przygotowanie może chwilę potrwać.

## Widok w Bazach (Bases)

Polecenie **Otwórz kolekcję w Bazach (Bases)** (albo **Ustawienia → Widok w Bazach → Otwórz**) tworzy plik `.base` obok panelu kolekcji i go otwiera. [Bazy (Bases)](https://help.obsidian.md/bases) to wbudowany w Obsidiana widok notatek w formie bazy danych; plik zawiera:

- **Galerię** – karty z okładką każdej monety;
- **Wszystkie monety**, **Brakujące**, **Posiadane** i **Do wymiany** – tabele właściwości monet.

Możesz tam natywnie sortować, filtrować, grupować i edytować monety, dodawać własne widoki i kolumny. Wtyczka nigdy nie zmienia istniejącego pliku; **Utwórz od nowa** przywraca domyślne widoki (po potwierdzeniu).

## Edycja monet i filtry edycyjne

### Edycja pełnych danych monety

Kliknij opis pod obrazem, aby otworzyć standardowy edytor. Kliknij obraz, aby otworzyć łączony edytor okładki i danych.

Pola edytowalne:

- Kraj;
- Rok;
- Tytuł / motyw;
- Własna nazwa (`title_custom`, zob. [Własne nazwy monet](#własne-nazwy-monet));
- Typ;
- Mennica;
- Mam tę monetę;
- Liczba egzemplarzy;
- Data nabycia;
- Cena zakupu **za sztukę** i waluta;
- Stan;
- URL okładki;
- Rok referencyjny okładki;
- Zablokuj okładkę;
- Własny cover;
- Uwagi;
- Autor/prawa do zdjęcia;
- Licencja zdjęcia.

Pole wartości numizmatycznej jest tylko do odczytu, ponieważ jest uzupełniane z Numista.

### Historia cen

Gdy moneta ma ceny z Numista, oba edytory pokazują zwijaną sekcję **Historia cen**: wykres liniowy ceny w jednym stanie w czasie (domyślnie UNC; inny stan wybierzesz z listy) oraz tabelę wszystkich zapisanych cen, od najnowszych, z kolumną dla każdego stanu. Najedź na punkt, aby zobaczyć datę i cenę.

Historia jest zapisywana w notatce we właściwości `price_history`, od najstarszych, bez limitu liczby wpisów. Uaktualnia się z Numista:

- **Aktualizuj ceny** i **Uaktualnij dane z Numista** (w edytorze okładki i danych) dodają wpis, gdy ceny różnią się od ostatniego; niezmienione ceny niczego nie dodają;
- tego samego dnia ostatni wpis jest zastępowany, więc jest najwyżej jeden wpis dziennie;
- monety, które miały ceny przed tą wersją, zaczynają historię przy najbliższej aktualizacji cen.

Wykres pojawia się od drugiego wpisu, więc co jakiś czas użyj **Aktualizuj ceny**.

### Historia zmian

Oba edytory pokazują zwijaną sekcję **Historia zmian** z tym, co i kiedy zmieniono, od najnowszych, np. `Mam tę monetę: nie → tak` albo `Cena zakupu (za sztukę): — → 12.5`. Historia jest zapisywana w notatce we właściwości `change_log` (30 najnowszych wpisów) i obejmuje:

- zmiany zapisane w edytorach monety (posiadanie, liczba sztuk, dane zakupu, stan, nazwy, typ, mennica, ustawienia okładki; w przypadku uwag tylko fakt zmiany);
- dodanie monety w edytorze;
- zmiany okładki: usunięcie tła, styl katalogowy, wczytanie własnego obrazu.

Synchronizacja z Numista i aktualizacja cen nie są zapisywane. **Cofnij zmianę** przywraca notatkę razem z jej wcześniejszą historią.

### Filtr podpowiedzi roku referencyjnego

Podczas edycji pola **Rok referencyjny okładki** wtyczka proponuje lata wyłącznie z monet spełniających wszystkie warunki:

1. ten sam kraj;
2. ta sama znormalizowana nazwa;
3. ten sam typ monety;
4. zablokowana okładka kandydata;
5. dostępna lokalna okładka kandydata.

Dzięki temu obrazy niezwiązanych monet nie są proponowane jako referencje.

### Operacje masowe i przetwarzanie obrazu

1. Zaznacz karty polem wyboru w lewym górnym rogu.
2. Panel pokaże liczbę zaznaczonych monet.
3. W sekcji **Sposób przetwarzania** wybierz **Moneta katalogowa** albo **Usuń tło**.
4. Naciśnij **Przetwórz obraz**.
5. Po zakończeniu wybierz **Wyczyść zaznaczenie**.

Zaznaczone monety można również duplikować lub usuwać. Usunięcie wymaga potwierdzenia i nie może zostać cofnięte z poziomu operacji masowej.

## Oznaczanie posiadania

Moneta jest posiadana, gdy włączone jest pole **Mam tę monetę**, co zapisuje `owned: true` we frontmatter.

- Karta posiadanej monety pokazuje `✓ Posiadana`.
- Karta brakującej monety pokazuje `○ Brakująca`.
- W wersji 0.5.46 posiadane monety mają czerwono zabarwione tło karty.
- Licznik u góry pokazuje liczbę posiadanych względem wszystkich pozycji pozostałych po zastosowaniu filtrów.
- Pole **Liczba egzemplarzy** służy do rejestrowania wielu sztuk.

> Posiadanie jest sygnalizowane tłem karty. Zielona, pomarańczowa, czerwona i niebieska kropka na obrazie oznaczają stan okładki lub referencji.

## Używanie na telefonie

Wtyczka nie jest ograniczona do desktopu. Zainstaluj albo zsynchronizuj cały katalog wtyczki do mobilnego vault, włącz wtyczkę w **Wtyczkach społecznościowych** i otwórz notatkę kolekcji.

Na telefonie:

- dashboard automatycznie korzysta z siatki trzech kolumn;
- panel kolekcji można otworzyć ikoną panelu wtyczki;
- filtry, synchronizacja, pobieranie okładek i operacje masowe pozostają dostępne;
- edytor monety przełącza się na układ jednokolumnowy;
- dotknięcie obrazu otwiera okładkę i dane monety;
- dotknięcie tekstu pod obrazem otwiera standardowy edytor.

### Dashboard mobilny

![Dashboard na telefonie](Assets/mobile-main.jpg)

### Akcje, filtry i sortowanie na telefonie

![Panel na telefonie](Assets/mobile-sidebar.jpg)

### Mobilny edytor okładki i danych

![Edytor na telefonie](Assets/mobile-coin-editor.jpg)

## Język interfejsu i układ

W prawym panelu lub ustawieniach wtyczki można wybrać:

- **Automatyczny** (według języka Obsidiana);
- **English**;
- **Polski**;
- **Deutsch**;
- **Français**.

### Własne nazwy monet

Tytuły z Numista są po angielsku. Każda notatka monety ma pole `title_custom` na Twoją własną nazwę monety, na przykład po polsku; jest puste, dopóki go nie wypełnisz. Ustawisz je w edytorze monety (**Własna nazwa**) albo bezpośrednio w notatce.

Gdy język interfejsu jest inny niż angielski, karty, lista monet i pozostałe eksportowane listy pokazują własną nazwę; po przełączeniu interfejsu na angielski znów widać tytuły z Numista. Monety bez własnej nazwy zawsze pokazują tytuł z Numista. Wyszukiwarka znajduje monety po obu nazwach. Synchronizacja z Numista nigdy nie zmienia ani nie usuwa pola `title_custom`.

### Foldery i domyślna waluta

Nazwy folderów, nazwę notatki dashboardu i domyślną walutę zakupu ustawiasz w ustawieniach wtyczki. Zmiany folderów zatwierdzasz przyciskiem **Zastosuj ustawienia folderów**: istniejące monety, okładki i dashboard zostaną przeniesione w nowe miejsce, a odnośniki do okładek w notatkach monet — zaktualizowane.

Suwak **Monet w wierszu** obsługuje wartości od 4 do 10 na desktopie. Na telefonie układ responsywny używa trzech kolumn.

## Sprawdzanie danych kolekcji

**Sprawdź dane kolekcji** (przycisk w części **Konfiguracja** panelu bocznego albo polecenie o tej samej nazwie) otwiera raport problemów w notatkach monet, pogrupowanych według rodzaju. Każdy rodzaj ma krótkie wyjaśnienie, a każda moneta przycisk **Otwórz**, który otwiera jej edytor.

| Rodzaj | Co oznacza | Naprawa jednym kliknięciem |
| --- | --- | --- |
| Notatki, które nie są monetami | notatki w folderze monet bez kraju lub roku, niewidoczne w kolekcji | – |
| Duplikaty | ten sam kraj, rok, tytuł i mennica | **Usuń duplikaty** (zostawia posiadaną kopię, zob. *Konserwacja: usuń duplikaty*) |
| Nieznany kraj | nie jest krajem strefy euro ani emitentem dodanym w ustawieniach | – |
| Błędny rok | nie jest rokiem od 1999 do przyszłego roku | – |
| Posiadane bez liczby sztuk | posiadane z liczbą sztuk 0, więc nie liczą się do wydatków i wymiany | **Ustaw 1 sztukę** |
| Dane zakupu monety, której nie masz | cena zakupu (powyżej 0) lub data przy monecie nieoznaczonej jako posiadana | – |
| Błędna data zakupu | nie RRRR-MM-DD albo w przyszłości | – |
| Podejrzana cena zakupu | ponad 5 × cena UNC z Numista w tej samej walucie | – |
| Brak pliku okładki | link do okładki wskazuje plik, którego nie ma w vaulcie | – |
| Bez okładki | szara kropka | **Pokaż na dashboardzie** ustawia filtr okładki |
| Niepołączone z Numista | brak identyfikatora Numista, więc bez cen i aktualizacji | – |
| Bez ceny z Numista | połączone, ale bez ceny UNC | **Aktualizuj ceny** |
| Spacje na początku lub końcu | w kraju, roku, tytule, własnej nazwie lub mennicy | **Usuń spacje** |
| Bez daty dodania | data dodania jest brana z pliku i zmienia się przy kopiowaniu vaulta | **Zapisz datę z pliku** |

Sprawdzenie tylko czyta notatki; nic się nie zmienia, dopóki nie klikniesz naprawy. Notatki utworzone, zanim wtyczka zaczęła zapisywać datę dodania, trafiają wszystkie do *Bez daty dodania*; jedno kliknięcie zapisuje ją dla wszystkich.

## Przydatne polecenia

Otwórz paletę poleceń i wyszukaj **2 Euro Collection**. Najważniejsze polecenia:

- Otwórz kolekcję;
- Otwórz panel kolekcji;
- Dodaj monetę;
- Synchronizuj katalog z Numista;
- Aktualizuj ceny Numista przefiltrowanych monet;
- Pobierz brakujące okładki;
- Eksportuj brakujące / posiadane / wymienne monety do Markdown i CSV;
- Eksportuj listę monet (wybrany zakres) jako tabelę do Markdown i CSV;
- Zapisz migawkę wartości kolekcji;
- Przerwij trwającą synchronizację lub operację wsadową;
- Usuń tło z okładki aktualnej monety;
- Zastosuj preset Moneta katalogowa do aktualnej monety;
- Sprawdź dane kolekcji;
- Skopiuj diagnostykę do zgłoszenia błędu.

Polecenia naprawcze zaczynają się od **Konserwacja:**, na przykład *Konserwacja: usuń duplikaty*, *Konserwacja: konwertuj okładki PNG do WebP*, *Konserwacja: usuń nieoficjalne importy Numista* i *Konserwacja: ujednolić tytuły „2 Euros” → „2 Euro”*.

### Okładki w formacie WebP

Usuwanie tła i preset Moneta katalogowa zapisują okładki jako WebP (do 1200 px) — wielokrotnie mniejsze niż PNG, z zachowaniem przezroczystości. Polecenie **Konserwacja: konwertuj okładki PNG do WebP** przerabia istniejące okładki PNG i przenosi pliki PNG do kosza.

## Kopia zapasowa i bezpieczeństwo zmian

Przed dużą synchronizacją, czyszczeniem, normalizacją nazw, migracją okładek albo masowym usuwaniem:

1. zamknij otwarte edytory monet;
2. wykonaj kopię vault albo commit Git;
3. sprawdź, czy własne okładki mają włączone **Własny cover** lub **Zablokuj okładkę**;
4. przy aktualizacji ze starszej wersji przetestuj operację na kopii vault.

## Rozwiązywanie problemów

### Zgłaszanie problemu

Uruchom **Skopiuj diagnostykę do zgłoszenia błędu** i wklej wynik do zgłoszenia. Zawiera wersję wtyczki i Obsidiana, platformę, liczby monet oraz ustawienia, ale nigdy klucza API Numista.

### Wtyczka nie jest widoczna na liście wtyczek społecznościowych

- Sprawdź, czy katalog nazywa się dokładnie `.obsidian/plugins/two-euro-collection`.
- Sprawdź, czy `manifest.json`, `main.js` i `styles.css` są bezpośrednio w tym katalogu.
- Przeładuj Obsidian.
- Sprawdź `.obsidian/community-plugins.json` i upewnij się, że po włączeniu wtyczki znajduje się tam `two-euro-collection`.

### Brak języka polskiego

Od wersji 0.6.4 język polski jest wbudowany we wtyczkę. Wybierz go w ustawieniach wtyczki
(**Język interfejsu**) albo zostaw **Automatycznie** przy polskim języku Obsidiana.

Tłumaczenia umieszczone w `.obsidian/plugins/two-euro-collection/Languages/` nadal mają
pierwszeństwo przed wbudowanymi. Nazwa katalogu zaczyna się wielką literą `L`.

### Synchronizacja prosi o klucz API

Otwórz **Ustawienia → 2 Euro Collection**, wprowadź poprawny klucz Numista i ponownie uruchom synchronizację.

### Okładki nie są wyświetlane

- Uruchom **Migruj odwołania do okładek** dla starych linków zawierających tylko nazwę pliku.
- Sprawdź, czy pliki znajdują się w skonfigurowanym katalogu `Covers`.
- Uruchom **Pobierz brakujące okładki** dla niezablokowanych wpisów Numista.
- Sprawdź pola `cover_locked`, `own_cover` i `reference_year` w notatce monety.

### Synchronizacja jest wolna albo pojawia się HTTP 429

Wtyczka zachowuje odstępy między wywołaniami API i ponawia żądania ograniczone przez usługę z rosnącym opóźnieniem. Pozostaw Obsidian uruchomiony do zakończenia komunikatu postępu. Nie uruchamiaj jednocześnie kilku synchronizacji lub pobierań okładek.

## Własność danych i treści zewnętrzne

Notatki monet i pobrane okładki są zapisywane w vault użytkownika. Dane katalogowe i zdjęcia z Numista podlegają warunkom Numista oraz informacjom o licencji i autorze dostarczonym z obrazem. Przy dalszym udostępnianiu obrazów lub wygenerowanych materiałów zachowaj pola `photo_author`, `photo_license` i informacje o źródle.

## Zrzuty ekranu

Zrzuty w katalogu `Assets/` są przykładami dokumentacyjnymi. Zrzuty desktopowe zostały przycięte tak, aby pokazywać wtyczkę bez prywatnego głównego menu Obsidian autora.

## Licencja

W aktualnym pakiecie wtyczki nie zadeklarowano licencji oprogramowania. Przed publiczną dystrybucją dodaj plik `LICENSE`, jeżeli inni użytkownicy mają mieć prawo do ponownego użycia kodu.
