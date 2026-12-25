#!/bin/sh
# Cloudflare 빌드: 홈피에 필요한 파일만 dist/ 폴더로 모아요.
#   SQL 파일(supabase/) · CLAUDE.md · 안내.md · 이 스크립트 같은 건 사이트 주소로 열리지 않게 빼요.
#   Cloudflare 설정: Build command = sh build-site.sh , 올릴 폴더(dist)는 wrangler.jsonc 에 적혀 있어요
# 홈피에 새 파일(그림·스크립트 등)을 더하면 아래 목록에도 꼭 더해요. 빠지면 사이트에서 안 보여요.
set -eu

rm -rf dist
mkdir dist

cp index.html html-block.html config.js store.js script.js style.css _headers dist/
cp ticker-top.txt ticker-bottom.txt dist/
cp -R vendor dist/vendor

echo "dist 에 담은 파일:"
find dist -type f | sort
