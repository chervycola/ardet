#!/usr/bin/env bash
# Качает открытые записи MEVA (школьный спортзал, две камеры) и склеивает пятиминутки.
#   ./skachat.sh 2      матч 1, 2 или razminki; без ключа — матч 2 (1,2 ГБ)
# Нужны curl и ffmpeg. Файлы ложатся рядом: match2.G330.mkv, match2.G299.mkv.
set -euo pipefail
cd "$(dirname "$0")"
base=https://mevadata-public-01.s3.amazonaws.com/drops-123-r13/2018-03-12
case "${1:-2}" in
  1) name=match1;   parts="10/2018-03-12.10-15-00.10-20-00 10/2018-03-12.10-20-00.10-25-00 10/2018-03-12.10-25-00.10-30-00" ;;
  2) name=match2;   parts="11/2018-03-12.10-55-00.11-00-00 11/2018-03-12.11-00-00.11-05-00 11/2018-03-12.11-05-00.11-10-00" ;;
  razminki) name=razminki; parts="10/2018-03-12.10-10-00.10-15-00 10/2018-03-12.10-50-00.10-55-00" ;;
  *) echo "Что качать: 1, 2 или razminki" >&2; exit 2 ;;
esac
mkdir -p zapisi
for cam in G330 G299; do
  list=zapisi/$name.$cam.txt; : > "$list"
  for p in $parts; do
    f=$(basename "$p").school.$cam.r13.avi
    if [ ! -s "zapisi/$f" ]; then
      echo "качаю $f"
      curl -fsS --retry 4 -C - -o "zapisi/$f.part" "$base/$p.school.$cam.r13.avi"
      mv "zapisi/$f.part" "zapisi/$f"
    fi
    echo "file '$f'" >> "$list"
  done
  # в исходных AVI нет меток времени, без genpts склейка падает
  ffmpeg -v error -y -fflags +genpts -f concat -safe 0 -i "$list" -c copy "$name.$cam.mkv"
  echo "готово $name.$cam.mkv"
done
