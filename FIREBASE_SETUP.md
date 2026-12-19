# Konfiguracja Firebase dla gabinetu Logopedia

Strona działa od razu w trybie lokalnym, dopóki w `firebase-config.js` są wartości zaczynające się od `YOUR_`. Żeby rezerwacje zapisywały się w chmurze, wykonaj cztery kroki w konsoli Firebase.

## 1. Utwórz projekt

Wejdź na [Firebase Console](https://console.firebase.google.com/), utwórz projekt i dodaj aplikację internetową. Skopiuj obiekt `firebaseConfig`.

## 2. Włącz Firestore i logowanie e-mailem

W projekcie włącz **Cloud Firestore** oraz **Authentication**. W Authentication włącz metodę **E-mail/Hasło** i dodaj konto administratora.

## 3. Wklej reguły

W Firestore otwórz zakładkę **Reguły**, wklej zawartość pliku `firestore.rules` i opublikuj je.

Reguły pozwalają każdemu czytać terminy i utworzyć oczekującą rezerwację. Odczyt, akceptacja i usuwanie rezerwacji oraz pełna edycja kalendarza wymagają zalogowanego administratora.

## 4. Wklej konfigurację

W `firebase-config.js` zamień placeholdery (`YOUR_API_KEY`, `YOUR_PROJECT_ID` i pozostałe) na wartości z `firebaseConfig`. Po publikacji na GitHub Pages panel `logopedia-admin.html` pokaże logowanie e-mailem i hasłem.

Jeśli kolekcja `slots` jest pusta, zaloguj się do panelu i użyj przycisku **Załaduj przykładowe terminy do Firestore**.
