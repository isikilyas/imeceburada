import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("key.properties")
val hasReleaseKeystore = keystorePropertiesFile.exists()
if (hasReleaseKeystore) {
    keystoreProperties.load(keystorePropertiesFile.inputStream())
}

android {
    namespace = "com.imeceburada.imeceburada"
    // file_picker (and its flutter_plugin_android_lifecycle dependency) now
    // requires compiling against API 36 or later; Flutter's own default
    // (flutter.compileSdkVersion) still lags behind that.
    compileSdk = 36
    ndkVersion = flutter.ndkVersion

    lint {
        // Android's lint-vital-release check duplicates what `flutter analyze`
        // already covers in CI, and its JVM-based static analysis is heavy
        // enough to OOM release builds on memory-constrained dev machines.
        checkReleaseBuilds = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "imeceburada.com"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        // firebase_messaging requires minSdk 23+ — Flutter's own default (21)
        // is lower, so it's pinned explicitly rather than inherited.
        minSdk = 23
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (hasReleaseKeystore) {
            create("release") {
                keyAlias = keystoreProperties["keyAlias"] as String
                keyPassword = keystoreProperties["keyPassword"] as String
                storeFile = file(keystoreProperties["storeFile"] as String)
                storePassword = keystoreProperties["storePassword"] as String
            }
        }
    }

    buildTypes {
        release {
            // Uses the real release keystore once android/key.properties exists
            // (see android/key.properties.example); falls back to the debug key
            // so `flutter run --release` keeps working before that's set up.
            // Play Store submissions MUST use the real keystore.
            signingConfig = if (hasReleaseKeystore) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
            // R8 minification is memory-hungry enough to hang/OOM release
            // builds on memory-constrained dev machines (this one has 4GB
            // total RAM). Play Store doesn't require it — it's an app-size
            // optimization, not a submission requirement — so it's disabled
            // here rather than blocking local release builds. Re-enable once
            // building on a properly-resourced machine or CI.
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

// Firebase projesi henüz kurulmadıysa (google-services.json yok) bu eklenti
// bilerek uygulanmaz — varlığı olmadan uygulansaydı Gradle yapılandırma
// adımında hata verirdi. Dosya eklenince bir sonraki build'de otomatik
// devreye girer, başka hiçbir değişiklik gerekmez.
if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
}
