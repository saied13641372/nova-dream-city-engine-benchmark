plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val repositoryRoot = rootProject.projectDir.parentFile
val generatedAssets = layout.buildDirectory.dir("generated/gameAssets")

val stageIndependentGameAssets by tasks.registering(Sync::class) {
    from(repositoryRoot.resolve("game")) { into("game") }
    from(repositoryRoot.resolve("service-worker.js")) { into("") }
    from(repositoryRoot.resolve("shared-assets/scene.json")) { into("shared-assets") }
    from(repositoryRoot.resolve("engines/babylon/vendor/babylon.js")) { into("engines/babylon/vendor") }
    from(repositoryRoot.resolve("engines/babylon/vendor/LICENSE")) { into("engines/babylon/vendor") }
    from(repositoryRoot.resolve("engines/playcanvas/vendor/playcanvas.min.js")) { into("engines/playcanvas/vendor") }
    from(repositoryRoot.resolve("engines/playcanvas/vendor/LICENSE")) { into("engines/playcanvas/vendor") }
    into(generatedAssets)
}

android {
    namespace = "com.novadreamcity.shell"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.novadreamcity.shell"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0-dev"
    }

    sourceSets.getByName("main").assets.srcDir(generatedAssets)
    packaging { resources.excludes += setOf("META-INF/AL2.0", "META-INF/LGPL2.1") }
}

tasks.named("preBuild").configure { dependsOn(stageIndependentGameAssets) }

dependencies {
    implementation("androidx.activity:activity-ktx:1.10.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
