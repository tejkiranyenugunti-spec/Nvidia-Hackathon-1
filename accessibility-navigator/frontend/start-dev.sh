#!/usr/bin/env bash
cd "$(dirname "$0")"
export PATH="$PWD/node_modules/.bin:$PATH"
exec npm run dev
