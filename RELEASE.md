## Schematics by Paker 0.6.0

- **Składanie wsadu BIOS z dwóch odczytów.** W panelu Naprawa → BIOS wczytujesz dwa odczyty tej samej kości, a program pokazuje mapę regionów (Descriptor, BIOS, ME, GbE) i pozwala wybrać dla każdego z osobna, z którego pliku ma pochodzić. To typowa naprawa po nieudanej aktualizacji: ME lub deskryptor bierzesz z dobrego wsadu, a BIOS z numerem seryjnym i klucz zostawiasz z oryginału (albo odwrotnie). Zapisujesz gotowy plik.
- Program składa tylko dwa odczyty tej samej kości (ten sam rozmiar i układ) i odmawia, gdy region wykracza poza plik — nie zrobi wadliwego wsadu.
- Wszystko liczone na urządzeniu; plik nigdzie nie jest wysyłany.
