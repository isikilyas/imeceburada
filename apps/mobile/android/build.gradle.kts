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
subprojects {
    project.evaluationDependsOn(":app")
}

// Flutter plugins (e.g. file_picker) carry their own Android Gradle module
// and compile against whatever compileSdk the bundled Flutter SDK defaults
// to, independent of app/build.gradle.kts's own compileSdk. When a plugin's
// AAR metadata requires a newer API level than that default, the build fails
// even though the app module itself is already pinned high enough. Force
// every subproject (plugin modules included) to compile against the same
// API level as the app module.
subprojects {
    afterEvaluate {
        extensions.findByName("android")?.let { ext ->
            if (ext is com.android.build.gradle.BaseExtension) {
                ext.compileSdkVersion(36)
            }
        }
    }
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
