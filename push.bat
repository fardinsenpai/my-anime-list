@echo off
setlocal
cd /d "E:\text"
if errorlevel 1 (
  echo ERROR: Could not open E:\text.
  pause
  exit /b 1
)

git rev-parse --show-toplevel >nul 2>&1
if errorlevel 1 (
  echo ERROR: E:\text is not a Git repository.
  pause
  exit /b 1
)

for /f "delims=" %%R in ('git remote get-url origin 2^>nul') do set "ORIGIN_URL=%%R"
if not defined ORIGIN_URL (
  echo ERROR: No origin remote is configured.
  echo Set it with: git remote add origin https://github.com/fardinsenpai/REPOSITORY.git
  pause
  exit /b 1
)
echo %ORIGIN_URL% | findstr /i /c:"github.com/fardinsenpai/" /c:"github.com:fardinsenpai/" >nul
if errorlevel 1 (
  echo ERROR: origin does not appear to point to a fardinsenpai GitHub repository:
  echo %ORIGIN_URL%
  echo Update it with: git remote set-url origin https://github.com/fardinsenpai/REPOSITORY.git
  pause
  exit /b 1
)

git add .
if errorlevel 1 (
  echo ERROR: Could not stage project changes.
  pause
  exit /b 1
)

git diff --cached --quiet
if errorlevel 2 (
  echo ERROR: Could not check staged changes.
  pause
  exit /b 1
)
if errorlevel 1 goto commit_changes

echo No changes to commit.
goto push_changes

:commit_changes
for /f "delims=" %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm-ss"') do set "STAMP=%%I"
if not defined STAMP (
  echo ERROR: Could not create a commit timestamp.
  pause
  exit /b 1
)
git commit -m "Update %STAMP%"
if errorlevel 1 (
  echo ERROR: Commit failed.
  pause
  exit /b 1
)

:push_changes
git push
if errorlevel 1 (
  echo ERROR: Push failed. Check your GitHub sign-in and remote access.
  pause
  exit /b 1
)

echo Push completed successfully.
pause
exit /b 0
