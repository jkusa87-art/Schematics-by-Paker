#!/bin/sh
# Kopiuje pliki wspólne do web/, desktop/app/ i android/app/src/main/assets/ (kopii nie trzymamy w repozytorium).
set -e
cd "$(dirname "$0")"
for d in web desktop/app android/app/src/main/assets; do
  mkdir -p "$d"
  cp -R shared/. "$d/"
done
