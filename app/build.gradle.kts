plugins { id("com.android.application") }

android {
    namespace = "earth.padiahorizon.horizon"
    compileSdk = 36
    buildToolsVersion = "36.1.0"
    defaultConfig { applicationId = "earth.padiahorizon.padia"; minSdk = 24; targetSdk = 36; versionCode = 101; versionName = "0.17" }
    buildTypes {
        release {
            isMinifyEnabled = true; isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName("debug")   // test key; a real key is needed for the Play Store
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}

// No libraries: only Kotlin and what every Android phone already has. That keeps the app small and quick.
dependencies { testImplementation("junit:junit:4.13.2") }
