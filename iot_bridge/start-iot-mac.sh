#!/bin/bash
# DT Edu — IoT Bridge Server Startup (macOS / Linux)
echo ""
echo "============================================"
echo "  DT Edu Digital Twin — IoT Bridge Server"
echo "============================================"
echo ""
echo "Starting bridge on http://localhost:5000 ..."
cd "$(dirname "$0")"
python3 iot_server.py
