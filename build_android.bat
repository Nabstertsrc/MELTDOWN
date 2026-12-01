@echo off
setlocal

:: Use Android Studio's bundled JBR (Java 21)
set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
set "PATH=%JAVA_HOME%\bin;%PATH%"

echo ============================================
echo  MELTDOWN - Android Build
echo  JAVA_HOME = %JAVA_HOME%
echo ============================================

cd /d "%~dp0android"

echo.
echo [1/2] Running Gradle sync + assembleDebug...
call gradlew.bat assembleDebug --stacktrace 2>&1

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Build failed! Check output above.
    exit /b %ERRORLEVEL%
)

echo.
echo ============================================
echo  BUILD SUCCESS!
echo  APK location:
echo  android\app\build\outputs\apk\debug\app-debug.apk
echo ============================================

:: Open the output folder
start "" "explorer.exe" "%~dp0android\app\build\outputs\apk\debug"

endlocal
