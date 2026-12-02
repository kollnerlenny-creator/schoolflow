plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val schoolyAppUrl: String = (project.findProperty("schoolyAppUrl") as String?)
    ?.trim()
    ?.trimEnd('/')
    ?.takeIf { it.startsWith("https://") }
    ?: "https://schooly26.vercel.app"

val schoolyVersionCode: Int = (
    (project.findProperty("schoolyVersionCode") as String?)
        ?: System.getenv("SCHOOLY_VERSION_CODE")
)?.trim()?.toIntOrNull()?.takeIf { it > 0 } ?: 6

val schoolyVersionName: String = (
    (project.findProperty("schoolyVersionName") as String?)
        ?: System.getenv("SCHOOLY_VERSION_NAME")
)?.trim()?.takeIf { it.isNotEmpty() } ?: "1.0.5"

val schoolyKeystorePath: String? = (
    (project.findProperty("schoolyKeystoreFile") as String?)
        ?: System.getenv("SCHOOLY_KEYSTORE_FILE")
)?.trim()?.takeIf { it.isNotEmpty() }

val schoolyKeystorePassword: String = (
    (project.findProperty("schoolyKeystorePassword") as String?)
        ?: System.getenv("SCHOOLY_KEYSTORE_PASSWORD")
)?.takeIf { it.isNotEmpty() } ?: "android"

val schoolyKeyAlias: String = (
    (project.findProperty("schoolyKeyAlias") as String?)
        ?: System.getenv("SCHOOLY_KEY_ALIAS")
)?.trim()?.takeIf { it.isNotEmpty() } ?: "androiddebugkey"

val schoolyKeyPassword: String = (
    (project.findProperty("schoolyKeyPassword") as String?)
        ?: System.getenv("SCHOOLY_KEY_PASSWORD")
)?.takeIf { it.isNotEmpty() } ?: "android"

android {
    namespace = "app.schooly.android"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.schooly.android"
        minSdk = 26
        targetSdk = 35
        versionCode = schoolyVersionCode
        versionName = schoolyVersionName

        buildConfigField("String", "SCHOOLY_APP_URL", "\"$schoolyAppUrl\"")
    }

    signingConfigs {
        getByName("debug") {
            if (schoolyKeystorePath != null && file(schoolyKeystorePath).exists()) {
                storeFile = file(schoolyKeystorePath)
                storePassword = schoolyKeystorePassword
                keyAlias = schoolyKeyAlias
                keyPassword = schoolyKeyPassword
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.work:work-runtime-ktx:2.10.0")
}
