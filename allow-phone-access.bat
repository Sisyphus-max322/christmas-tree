@echo off
:: 放行圣诞树服务器的局域网端口（5173 HTTP / 5174 HTTPS）
:: 需要管理员权限：右键本文件 →「以管理员身份运行」
net session >nul 2>nul
if %errorlevel% neq 0 (
  echo 请右键本文件，选择「以管理员身份运行」。
  pause
  exit /b 1
)
netsh advfirewall firewall delete rule name="Christmas Tree HTTP 5173" >nul 2>nul
netsh advfirewall firewall delete rule name="Christmas Tree HTTPS 5174" >nul 2>nul
netsh advfirewall firewall add rule name="Christmas Tree HTTP 5173" dir=in action=allow protocol=TCP localport=5173
netsh advfirewall firewall add rule name="Christmas Tree HTTPS 5174" dir=in action=allow protocol=TCP localport=5174
echo.
echo 已放行端口 5173 / 5174，手机现在可以访问了。
pause
