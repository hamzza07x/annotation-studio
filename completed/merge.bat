@echo off
cd /d "%~dp0"
echo.
echo  Merging the two annotator exports...
echo.
python tools\merge.py
echo.
echo  Final CSVs are in: %~dp0submission
echo.
pause
