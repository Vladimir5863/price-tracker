# Price Tracker

Aplikacija za praćenje troškova kupovine, upravljanje planovima kupovine i evidenciju računa.

## Tehnologije

- **React Native** – razvoj mobilne aplikacije
- **Expo** – razvojno okruženje i build aplikacije
- **Expo Router** – navigacija
- **NativeWind** – stilizovanje komponenti pomoću Tailwind CSS klasa
- **Expo SQLite** – lokalna baza podataka
- **TypeScript** – tipizacija i sigurniji razvoj

## Funkcionalnosti

### Početna stranica

- Pregled ukupnih troškova.
- Pregled mesečne i godišnje potrošnje.
- Izbor datuma pomoću kalendara.

### Planovi kupovine

- Kreiranje i izmena planova kupovine.
- Dodavanje proizvoda, količina i jedinica mere.
- Aktiviranje i deaktiviranje planova.
- Filtriranje aktivnih i neaktivnih planova.

### Računi

- Evidencija računa i prodavnica.
- Povezivanje računa sa planovima kupovine.
- Dodavanje proizvoda, količina i cena.
- Automatski obračun ukupne vrednosti računa.
- Označavanje računa kao plaćenih ili neplaćenih.
- Filtriranje računa prema statusu.

### Podešavanja

- Light, Dark i System tema.
- Uvoz i izvoz podataka.
- Izvoz pojedinačnih planova i računa.
- Upravljanje podacima aplikacije.

## Instalacija

### Preduslovi

- Node.js
- pnpm
- Expo CLI (koristi se kroz `npx` ili `pnpm exec`)
- Expo Go ili Android uređaj/emulator

### Preuzimanje projekta

```bash
git clone https://github.com/Vladimir5863/price-tracker.git
cd price-tracker
```

### Instalacija zavisnosti

```bash
pnpm install
```

### Pokretanje aplikacije

```bash
pnpm exec expo start
```

Za Android uređaj možeš koristiti Expo Go ili odgovarajući development build.

## Android build

Za pravljenje Android aplikacije koristi se [Expo EAS Build](https://docs.expo.dev/build/introduction/).

### APK – instalacija na Android uređaj

```bash
pnpm exec eas build --platform android --profile preview
```

Ovaj build generiše APK fajl koji možeš direktno instalirati na Android uređaj.

### AAB – Google Play Store

```bash
pnpm exec eas build --platform android --profile production
```

Ovaj build generiše AAB fajl namenjen objavljivanju na Google Play Store-u.

## Baza podataka

Aplikacija koristi SQLite za lokalno čuvanje podataka.

Podaci se čuvaju na uređaju, a izvoz i uvoz omogućavaju pravljenje rezervnih kopija i prenos podataka između uređaja.

## Licenca

Licenca trenutno nije definisana.
