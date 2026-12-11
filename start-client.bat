@echo off
cd /d "%~dp0"
if not exist client.config.json node setup.js
start http://localhost:8080
node client/agent.js
