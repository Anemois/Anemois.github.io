#!/bin/sh
# Builds the Deadlock office's own small Godot web engine (10.9 MB, 2.4 zipped; the stock one is 39.5 and 10.1) and
# leaves its two files in <work folder>/out: copy them to deadlock/engine/ and run dev/deadlock/pack.mjs.
# About 20 minutes on 4 cores the first time, 4 after a change in trim.py.
#
#   dev/deadlock/engine/build.sh <work folder>
#
# What is left out: whole modules (office.build.py), single classes (office.classes.json) and what no option turns
# off (trim.py). If the room begins to use one of them, the browser's console names it. After a build, compare
# ONLY=pictures (godot.mjs) with the last engine's: every point must be the same.
#
# The compiler comes from conda-forge. Its binaryen (117) is too old for Emscripten 4, so wasm-opt and
# wasm-metadce are binaryen's own release 123. target and optimize must stand on the command line: the web
# platform's own defaults win over the build file. esbuild (in the folder PACK_DIR, as for pack.mjs) makes the
# script small, Python's zopfli the engine: 4% less than gzip -9.
set -e
VERSION=4.7.2-stable
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1/tools" "$1/binaryen/bin" "$1/out"
work=$(cd "$1" && pwd)
export MAMBA_ROOT_PREFIX="$work/mamba"
cd "$work"

if [ ! -d "godot-$VERSION" ]; then
    mkdir -p fresh
    curl -sSL "https://github.com/godotengine/godot/releases/download/$VERSION/godot-$VERSION.tar.xz" | tar xJ -C fresh
    python3 "$here/trim.py" "$work/fresh/godot-$VERSION"
    mv "fresh/godot-$VERSION" .
fi
[ -x tools/bin/micromamba ] || curl -sS https://conda.anaconda.org/conda-forge/linux-64/micromamba-2.3.3-0.tar.bz2 | tar xj -C tools
[ -d mamba/envs/em ] || tools/bin/micromamba create -y -q -n em -c conda-forge emscripten=4.0.9 scons python=3.12
[ -d binaryen-version_123 ] || curl -sSL https://github.com/WebAssembly/binaryen/releases/download/version_123/binaryen-version_123-x86_64-linux.tar.gz | tar xz

for tool in mamba/envs/em/bin/wasm-*; do ln -sf "$work/$tool" binaryen/bin/; done
for tool in wasm-opt wasm-metadce; do ln -sf "$work/binaryen-version_123/bin/$tool" binaryen/bin/; done

cd "godot-$VERSION"
EM_BINARYEN_ROOT="$work/binaryen" "$work/tools/bin/micromamba" run -n em scons profile="$here/office.build.py" build_profile="$here/office.classes.json" \
    target=template_release optimize=size lto=none scu_build=yes progress=no cxxflags=-fno-rtti -j"$(nproc)"
unzip -qo bin/godot.web.template_release.wasm32.nothreads.zip godot.js godot.wasm -d "$work/out"
cd "$work/out"
"${PACK_DIR:-$work}/node_modules/.bin/esbuild" godot.js --minify --outfile=index.js
# a phone has three points where the eye sees two: the room is drawn with two at most, which is less than half the work
sed -i 's/&&window\.devicePixelRatio||1}/\&\&Math.min(2,window.devicePixelRatio)||1}/' index.js
grep -q 'Math.min(2,window.devicePixelRatio)' index.js
python3 -c 'import sys, zopfli.gzip as z; sys.stdout.buffer.write(z.compress(open("godot.wasm", "rb").read(), numiterations=5))' > index.wasm.gz
rm godot.js godot.wasm
ls -l
