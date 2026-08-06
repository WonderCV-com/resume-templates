#!/usr/bin/env bash

set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
manifest="${1:-$root/releases/2026-08-featured.txt}"
output="${2:-$root/dist/wondercv-word-resume-templates-2026-08-featured.zip}"

if [[ ! -f "$manifest" ]]; then
  echo "Manifest not found: $manifest" >&2
  exit 1
fi

mkdir -p "$(dirname "$output")"
files=()
while IFS= read -r file; do
  [[ -z "$file" || "$file" == \#* ]] && continue
  if [[ ! -f "$root/$file" ]]; then
    echo "Template not found: $root/$file" >&2
    exit 1
  fi
  files+=("$file")
done < "$manifest"

if [[ ${#files[@]} -eq 0 ]]; then
  echo "Manifest is empty: $manifest" >&2
  exit 1
fi

rm -f "$output"
(cd "$root" && bsdtar --format zip -cf "$output" README.md LICENSE WORD_TEMPLATE_INDEX.md "${files[@]}")
unzip -tq "$output"
echo "$output"
