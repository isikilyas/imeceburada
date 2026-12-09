allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

val newBuildDir: Directory =
    rootProject.layout.buildDirectory
        .dir("../../build")
        .get()
rootProject.layout.buildDirectory.value(newBuildDir)

subprojects {
    val newSubprojectBuildDir: Directory = newBuildDir.dir(project.name)
    project.layout.buildDirectory.value(newSubprojectBuildDir)
}

// Flutter plugins (e.g. file_picker) carry their own Android Gradle module
// and compile against whatever compileSdk the bundled Flutter SDK defaults
// to, independent of app/build.gradle.kts's own compileSdk. When a plugin's
// AAR metadata requires a newer API level than that default, the build fails
// even though the app module itself is already pinned high enough. Force
// every subproject (plugin modules included) to compile against the same
// API level as the app module. This must be registered before
// evaluationDependsOn below, which otherwise forces ":app" to evaluate
// immediately and makes afterEvaluate throw ("project already evaluated").
subprojects {
    afterEvaluate {
        extensions.findByName("android")?.let { ext ->
            if (ext is com.android.build.gradle.BaseExtension) {
                ext.compileSdkVersion(36)
            }
        }
    }
}

subprojects {
    project.evaluationDependsOn(":app")
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
