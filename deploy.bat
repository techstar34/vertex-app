@echo off
chcp 65001 >nul
echo ==========================================
echo   VERTEX DEPLOYMENT SETUP
echo ==========================================
echo.

REM Check for git
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Git not found!
    echo Please install Git first: https://git-scm.com/download/win
    echo.
    echo After installing Git, run this script again.
    pause
    exit /b 1
)

echo ✅ Git found
echo.

REM Initialize git if not already
git rev-parse --git-dir >nul 2>nul
if %errorlevel% neq 0 (
    echo 📁 Initializing Git repository...
    git init
    git add .
    git commit -m "Initial commit - Vertex app"
    echo ✅ Git repository initialized
echo.
) else (
    echo ✅ Git repository already initialized
echo.
)

REM Check for remote
for /f "tokens=*" %%a in ('git remote 2^>nul') do set HAS_REMOTE=%%a
if "!HAS_REMOTE!"=="" (
    echo.
    echo ==========================================
    echo   GITHUB SETUP REQUIRED
echo ==========================================
    echo.
    echo Step 1: Create a new repository on GitHub
    echo         https://github.com/new
    echo.
    echo Step 2: Enter your GitHub username:
    set /p GITHUB_USER="GitHub Username: "
    echo.
    echo Step 3: Enter repository name (default: vertex-app):
    set /p REPO_NAME="Repo Name [vertex-app]: "
    if "!REPO_NAME!"=="" set REPO_NAME=vertex-app
    echo.
    
    git branch -M main 2>nul
    git remote add origin https://github.com/!GITHUB_USER!/!REPO_NAME!.git
    
    echo 📤 Pushing to GitHub...
    git push -u origin main
    
    if %errorlevel% neq 0 (
        echo.
        echo ⚠️ Push failed. You may need to:
        echo    1. Create the repo on GitHub first
        echo    2. Or use a Personal Access Token
        echo.
        echo Try running these commands manually:
        echo    git remote remove origin 2^>nul
        echo    git remote add origin https://github.com/YOUR_USER/REPO.git
        echo    git push -u origin main
    ) else (
        echo ✅ Code pushed to GitHub!
        echo.
        echo ==========================================
        echo   NEXT STEP: DEPLOY TO RENDER
        echo ==========================================
        echo.
        echo 1. Go to https://render.com
        echo 2. Sign up with GitHub (click "Get Started for Free")
        echo 3. Click "New +" → "Web Service"
        echo 4. Select your repository: !GITHUB_USER!/!REPO_NAME!
        echo 5. Render will auto-detect settings from render.yaml
        echo 6. Click "Create Web Service"
        echo.
        echo ⏳ Wait 2-3 minutes for deployment...
        echo 🌐 Your app will be live at: https://!REPO_NAME!.onrender.com
        echo.
    )
) else (
    echo ✅ Remote already configured
    echo 📤 Pushing latest changes...
    git add .
    git commit -m "Update - %date% %time%" 2>nul
    git push
    echo ✅ Done!
    echo.
    echo Your app should auto-deploy on Render.
    echo Check: https://dashboard.render.com
)

echo.
echo ==========================================
echo   ADMIN LOGIN CREDENTIALS
echo ==========================================
echo.
echo Rohit Yadav     : rohityadav13915@gmail.com / admin123
echo Sandipto Pal    : sandipto.pal@vertex.com / admin123
echo Arunava Pradhan : arunava.pradhan@vertex.com / admin123
echo.
pause

