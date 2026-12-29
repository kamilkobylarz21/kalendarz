# Kalendarz życia

Prywatny kalendarz w przeglądarce: wydatki, kalorie, dziennik treningowy i ważne wydarzenia.

- `index.html`, `app.js`: wygląd i logika
- `products.js`: podstawowa baza produktów (wartości na 100 g)
- `technika.js`: animacje techniki ćwiczeń
- `skaner/`: czytnik kodów kreskowych zxing-wasm (licencja MIT)
- `cloud.js`: logowanie i zapis w Supabase
- `sw.js`: otwieranie bez zasięgu
- `baza.sql`: tabela i reguły dostępu, uruchamiane raz w Supabase

W repozytorium jest tylko kod. Wpisy leżą w bazie za logowaniem, a adres bazy i klucz publishable podaje się w aplikacji przy pierwszym uruchomieniu. Nie dodawaj tu kopii danych, haseł ani klucza secret.

Każda zmiana w gałęzi `main` trafia automatycznie na Vercel.
