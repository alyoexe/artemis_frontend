#!/bin/bash

# -----------------------------------------------------------------------------
# Industrial Data Portal - Deployment Automation Utility
# -----------------------------------------------------------------------------

echo "----------------------------------------------------"
echo "Initializing Industrial Portal Production Deployment"
echo "----------------------------------------------------"

# 1. Clean previous build artifacts
echo "Step [1/4]: Cleaning workspace..."
rm -rf dist/

# 2. Build production containers
echo "Step [2/4]: Building production Docker images..."
docker-compose build --no-cache

# 3. Startup containers
echo "Step [3/4]: Initializing secure containers..."
docker-compose up -d

# 4. Status Check
echo "Step [4/4]: Verifying node status..."
docker ps | grep data-ingestion-portal

echo "----------------------------------------------------"
echo "SYSTEM DEPLOYED: Node active at http://localhost:5173"
echo "----------------------------------------------------"
