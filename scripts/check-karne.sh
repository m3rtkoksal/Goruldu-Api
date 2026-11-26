#!/usr/bin/env bash
# Referans uygulamanın örnek dosyalar için hâlâ kayıtlı çıktıyı verdiğini doğrular.
set -euo pipefail
cd "$(dirname "$0")/../karne/fixtures"
status=0
for file in *.txt; do
  expected="${file%.txt}.expected.json"
  if python3 ../reference/report.py "$file" | cmp -s - "$expected"; then
    echo "ok   $file"
  else
    echo "FARK $file"
    status=1
  fi
done
exit "$status"
