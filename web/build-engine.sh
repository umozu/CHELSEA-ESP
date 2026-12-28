#!/usr/bin/env bash
# Build in an empty, disposable Ubuntu 24.04 x86_64 directory. No sudo.
set -eo pipefail
R="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$(realpath -m "${1:?Provide an output directory outside the checkout}")"
B="$(mktemp -d)"
echo "Building in $B"
cd "$B"
get() {
  local url="$1" dest="$2" hash="$3"
  curl -fLsS --retry 3 "$url" -o "$dest.tgz"
  echo "$hash  $dest.tgz" | sha256sum -c -
  mkdir "$dest"
  tar -xzf "$dest.tgz" -C "$dest" --strip-components=1
}
get https://codeload.github.com/rdkit/rdkit/tar.gz/refs/tags/Release_2026_09_1 rdkit 86711e340759a3a0678a2e62f54f26f7ff564c3a02de0460f60b1ce89ac1bfe9
get https://codeload.github.com/emscripten-core/emsdk/tar.gz/refs/tags/7.0.5 sdk 919b7bfd409fcf53f1f438c94b6247b3331c33c0e92e51f8000d1bbe9441795f
get https://codeload.github.com/catchorg/Catch2/tar.gz/refs/tags/v3.4.0 catch 122928b814b75717316c71af69bd2b43387643ba076a6ec16e7882bfb2dfacbb
get https://codeload.github.com/aantron/better-enums/tar.gz/c35576bed0295689540b39873126129adfa0b4c8 better 9b78dcef7f88d1345b6f25335bfbcba5f024b08990c7d6dc605b833f4128b8dd
apt-get download libboost1.83-dev libeigen3-dev rapidjson-dev nlohmann-json3-dev ninja-build
mkdir deps
for f in *.deb; do dpkg-deb -x "$f" deps; done
(cd sdk && ./emsdk install 7.0.5 && ./emsdk activate 7.0.5)
source sdk/emsdk_env.sh
export PATH="$B/deps/usr/bin:$PATH"
embuilder build zlib
# RDKit embeds source paths in diagnostics. Keep the machine's temporary
# directory and the checkout location out of the published WebAssembly.
MAP="-ffile-prefix-map=$B=/build"
emcmake cmake -S rdkit -B build -G Ninja -DCMAKE_BUILD_TYPE=Release \
    -DBoost_DIR="$B/deps/usr/lib/x86_64-linux-gnu/cmake/Boost-1.83.0" \
    -Dboost_headers_DIR="$B/deps/usr/lib/x86_64-linux-gnu/cmake/boost_headers-1.83.0" \
    -DEigen3_DIR="$B/deps/usr/share/eigen3/cmake" \
    -DCMAKE_CXX_FLAGS="-fwasm-exceptions $MAP -I$B/deps/usr/include" \
    -DCMAKE_C_FLAGS="-fwasm-exceptions $MAP -DCOMPILE_ANSI_ONLY" \
    -DFETCHCONTENT_SOURCE_DIR_CATCH2="$B/catch" -DFETCHCONTENT_SOURCE_DIR_BETTER_ENUMS="$B/better" \
    -DRDK_BUILD_PYTHON_WRAPPERS=OFF -DRDK_BUILD_CPP_TESTS=OFF -DRDK_BUILD_SWIG_WRAPPERS=OFF \
    -DRDK_BUILD_BOOST_PYTHON_WRAPPERS=OFF -DRDK_BUILD_THREADSAFE_SSS=OFF -DRDK_BUILD_MAEPARSER_SUPPORT=OFF \
    -DRDK_BUILD_COORDGEN_SUPPORT=OFF -DRDK_BUILD_SLN_SUPPORT=OFF -DRDK_BUILD_FREETYPE_SUPPORT=OFF \
    -DRDK_BUILD_CHEMDRAW_SUPPORT=OFF -DRDK_BUILD_DESCRIPTORS3D=OFF -DRDK_TEST_MULTITHREADED=OFF \
    -DRDK_BUILD_PUBCHEMSHAPE_SUPPORT=OFF -DRDK_BUILD_MOLINTERCHANGE_SUPPORT=OFF \
    -DRDK_USE_BOOST_IOSTREAMS=OFF -DRDK_USE_BOOST_SERIALIZATION=OFF -DRDK_OPTIMIZE_POPCNT=OFF
cmake --build build -j "${JOBS:-8}" --target DistGeomHelpers Fingerprints Depictor Descriptors MolDraw2D
em++ -std=c++20 -O3 -fwasm-exceptions -msimd128 -ffp-contract=off -DNDEBUG \
  "$MAP" "-ffile-prefix-map=$R=." \
  -DBOOST_DISABLE_THREADS -DRDK_32BIT_BUILD -DRDK_HAS_EIGEN3 -DRDK_USE_STRICT_ROTOR_DEFINITION \
  -Irdkit/Code -Irdkit/External/RingFamilies/RingDecomposerLib/src/RingDecomposerLib \
  -isystem deps/usr/include -isystem deps/usr/include/eigen3 \
  "$R/web/chemistry.cpp" build/lib/*.a -sUSE_ZLIB=1 --no-entry \
  -sSTACK_SIZE=4MB -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=32MB \
  -sENVIRONMENT=worker,node -sMODULARIZE=1 -sEXPORT_NAME=initCHELSEA \
  -sEXPORTED_RUNTIME_METHODS=cwrap,HEAPU8 -sEXPORTED_FUNCTIONS=_malloc,_free \
  -o engine.js
{
  echo 'CHELSEA browser runtime. Full app, model and data credits are in THIRD_PARTY_NOTICES.md.'
  echo 'RDKit 2026.09.1 https://github.com/rdkit/rdkit/tree/Release_2026_09_1'
  echo 'RingDecomposerLib 1.1.3_rdkit https://github.com/rareylab/RingDecomposerLib'
  echo 'Eigen headers are unmodified. Source https://gitlab.com/libeigen/eigen/-/tree/3.4.0'
  echo 'Boost 1.83 https://www.boost.org/LICENSE_1_0.txt'
  echo 'nlohmann/json 3.11.3, better-enums 0.11.3, RapidJSON 1.1.0'
  echo 'Emscripten 7.0.5 https://github.com/emscripten-core/emscripten/tree/7.0.5'
  echo 'LLVM compiler-rt, libc++, libc++abi, musl and zlib 1.4'
  for f in rdkit/license.txt rdkit/External/RingFamilies/RingDecomposerLib/LICENSE \
      better/LICENSE.md deps/usr/share/doc/{nlohmann-json3-dev,rapidjson-dev,libeigen3-dev}/copyright \
      /usr/share/common-licenses/MPL-2.0 sdk/upstream/emscripten/LICENSE \
      sdk/upstream/emscripten/system/lib/{libcxx,libcxxabi,compiler-rt}/LICENSE.TXT \
      sdk/upstream/emscripten/system/lib/libc/musl/COPYRIGHT sdk/upstream/emscripten/cache/ports/zlib/*/LICENSE; do
    printf '\n----- %s -----\n' "$f"; cat "$f"
  done
  echo; echo '----- Boost -----'
  sed -n '/^ Boost Software License - Version 1.0/,/^$/p' deps/usr/share/doc/libboost1.83-dev/copyright
} > RUNTIME-LICENSES.txt
mkdir -p "$OUT"
cp engine.wasm engine.js RUNTIME-LICENSES.txt "$OUT/"
