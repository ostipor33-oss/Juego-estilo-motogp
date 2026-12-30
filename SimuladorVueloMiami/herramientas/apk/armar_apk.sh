#!/usr/bin/env bash
# Arma el APK sin Gradle.
# Uso: armar_apk.sh <build-tools> <android.jar> <carpeta de three 0.160> <clave.jks> <salida.apk> <versionCode>
# La contraseña de la clave va en la variable CLAVE_APK. Para actualizar sin desinstalar hay que firmar siempre con la misma clave.
set -euo pipefail
BT=$1 JAR=$2 THREE=$3 KS=$4 OUT=$5 VC=$6; AQUI=$(cd "$(dirname "$0")" && pwd); JUEGO=$AQUI/../..; T=$(mktemp -d)
mkdir -p "$T/assets/juego/js" "$T/clases" "$T/dex"
cp "$JUEGO/index.html" "$T/assets/juego/"; cp "$JUEGO"/js/*.js "$T/assets/juego/js/"; cp -r "$JUEGO/mapa" "$T/assets/juego/"
cp "$THREE/build/three.module.js" "$T/assets/juego/js/"; cp "$THREE/LICENSE" "$T/assets/juego/js/LICENCIA_three.txt"
sed -i 's#https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js#./js/three.module.js#' "$T/assets/juego/index.html"
! grep -q cdn.jsdelivr "$T/assets/juego/index.html"
"$BT/aapt2" compile --dir "$AQUI/res" -o "$T/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest "$AQUI/AndroidManifest.xml" --min-sdk-version 28 --target-sdk-version 34 --version-code "$VC" --version-name "1.$VC" -A "$T/assets" -o "$T/base.apk" "$T/res.zip"
# -parameters: sin esto d8 34 falla con las clases internas de Java 21
javac -parameters -nowarn -source 8 -target 8 -classpath "$JAR" -d "$T/clases" $(find "$AQUI/java" -name '*.java') 2>&1 | grep -v -i "warning\|JAVA_TOOL" || true
"$BT/d8" --release --min-api 28 --lib "$JAR" --output "$T/dex" $(find "$T/clases" -name '*.class')
(cd "$T/dex" && python3 -c "import zipfile;zipfile.ZipFile('$T/base.apk','a',zipfile.ZIP_DEFLATED).write('classes.dex')")
"$BT/zipalign" -f -p 4 "$T/base.apk" "$T/al.apk"
"$BT/apksigner" sign --ks "$KS" --ks-pass env:CLAVE_APK --out "$OUT" "$T/al.apk"
"$BT/apksigner" verify --print-certs "$OUT" | head -1
rm -r "$T"
