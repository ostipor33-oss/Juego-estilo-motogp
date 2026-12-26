#!/usr/bin/env bash
# Arma cazautos.apk sin Gradle.
# Uso: SDK_BUILD_TOOLS=... ANDROID_JAR=... CLAVES=cazautos.keystore ./armar.sh salida.apk
set -euo pipefail
cd "$(dirname "$0")"
SALIDA=$(realpath -m "${1:-cazautos.apk}")
CLAVES=$(realpath -m "${CLAVES:-cazautos.keystore}")
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets" "$T/clases" "$T/dex"
cp ia.js "$T/assets/"
sed '0,/^<script>$/s//<script src="ia.js"><\/script>\n<script>/' ../index.html > "$T/assets/index.html"
grep -q 'src="ia.js"' "$T/assets/index.html"
# Las tipografías van adentro del APK para que se vea igual sin internet.
sed -i -e '/fonts.googleapis.com/{r fuentes.css' -e 'd}' "$T/assets/index.html"
"$SDK_BUILD_TOOLS/aapt2" compile --dir res -o "$T/res.zip"
"$SDK_BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A "$T/assets" "$T/res.zip" -o "$T/base.apk"
javac --release 11 -classpath "$ANDROID_JAR" -d "$T/clases" java/app/cazautos/*.java
"$SDK_BUILD_TOOLS/d8" --release --min-api 29 --lib "$ANDROID_JAR" --output "$T/dex" $(find "$T/clases" -name '*.class')
(cd "$T/dex" && zip -q "$T/base.apk" classes.dex)
"$SDK_BUILD_TOOLS/zipalign" -f -p 4 "$T/base.apk" "$T/alineado.apk"
[ -f "$CLAVES" ] || keytool -genkeypair -keystore "$CLAVES" -storepass cazautos -keypass cazautos -alias cazautos -keyalg RSA -keysize 2048 -validity 10000 -dname CN=Cazautos
"$SDK_BUILD_TOOLS/apksigner" sign --ks "$CLAVES" --ks-pass pass:cazautos --out "$SALIDA" "$T/alineado.apk"
rm -f "$SALIDA.idsig"
echo "Listo: $SALIDA"
