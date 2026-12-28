#!/bin/sh
# Builds the Deadlock office's own small Godot web engine (21.7 MB, 5.1 MB gzipped; the stock one is 39.5 and
# 10.1). About 20 minutes on 4 cores, most of it wasm-opt at the end. Written down from the build made by hand on
# Dec 28, 2026, step by step; the script as a whole hasn't been run yet.
#
#   dev/deadlock/engine/build.sh <work folder>     leaves godot.js and godot.wasm.gz in <work folder>/out
#
# The compiler comes from conda-forge. Its binaryen (117) is too old for Emscripten 4, so wasm-opt and
# wasm-metadce come from npm's binaryen 123. target and optimize must stand on the command line: the web
# platform's own defaults win over the build file.
set -e
VERSION=4.7.2-stable
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1/tools" "$1/npm" "$1/binaryen/bin" "$1/out"
work=$(cd "$1" && pwd)
export MAMBA_ROOT_PREFIX="$work/mamba"
cd "$work"

[ -d "godot-$VERSION" ] || curl -sSL "https://github.com/godotengine/godot/releases/download/$VERSION/godot-$VERSION.tar.xz" | tar xJ
[ -x tools/bin/micromamba ] || curl -sS https://conda.anaconda.org/conda-forge/linux-64/micromamba-2.3.3-0.tar.bz2 | tar xj -C tools
[ -d mamba/envs/em ] || tools/bin/micromamba create -y -q -n em -c conda-forge emscripten=4.0.9 scons python=3.12
[ -d npm/node_modules/binaryen ] || npm install --prefix npm binaryen@123

for tool in mamba/envs/em/bin/wasm-*; do ln -sf "$work/$tool" binaryen/bin/; done
for tool in wasm-opt wasm-metadce; do
    rm -f "binaryen/bin/$tool"
    printf '#!/bin/sh\nexec node --max-old-space-size=8000 "%s" "$@"\n' "$work/npm/node_modules/binaryen/bin/$tool" > "binaryen/bin/$tool"
    chmod +x "binaryen/bin/$tool"
done

cd "godot-$VERSION"
EM_BINARYEN_ROOT="$work/binaryen" "$work/tools/bin/micromamba" run -n em scons profile="$here/office.build.py" \
    target=template_release optimize=size lto=none scu_build=yes progress=no -j"$(nproc)"
unzip -qo bin/godot.web.template_release.wasm32.nothreads.zip godot.js godot.wasm -d "$work/out"
gzip -9 -f "$work/out/godot.wasm"
ls -l "$work/out"
