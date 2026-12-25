param([string]$BuildTools = '36.0.0')
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-Location $PSScriptRoot
$bt = "$env:ANDROID_HOME\build-tools\$BuildTools"
$jar = "$env:ANDROID_HOME\platforms\android-36\android.jar"
New-Item -Force -ItemType Directory build,build/classes | Out-Null
& "$bt\aapt2.exe" link -I $jar --manifest AndroidManifest.xml -A assets -o build/base.apk
javac -encoding UTF-8 --release 8 -classpath $jar -d build/classes MainActivity.java
jar cf build/classes.jar -C build/classes .
& "$bt\d8.bat" --lib $jar --min-api 26 --output build build/classes.jar
Push-Location build
try {
  jar uf base.apk classes.dex
  & "$bt\zipalign.exe" -f 4 base.apk aligned.apk
  if (!(Test-Path debug.jks)) {
    keytool -genkeypair -keystore debug.jks -storepass android -keypass android -alias debug -keyalg RSA -validity 3650 -dname "CN=Roam Demo"
  }
  & "$bt\apksigner.bat" sign --ks debug.jks --ks-pass pass:android --out ../Roam.apk aligned.apk
  & "$bt\apksigner.bat" verify ../Roam.apk
} finally { Pop-Location }
