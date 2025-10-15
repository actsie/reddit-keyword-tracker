#!/bin/bash

# Reddit Keyword Tracker Startup Script

echo "🚀 Starting Reddit Keyword Tracker..."
echo ""

# Check if node_modules exist
if [ ! -d "backend/node_modules" ] || [ ! -d "frontend/node_modules" ]; then
    echo "📦 Installing dependencies..."
    echo ""

    if [ ! -d "backend/node_modules" ]; then
        echo "Installing backend dependencies..."
        cd backend && npm install && cd ..
    fi

    if [ ! -d "frontend/node_modules" ]; then
        echo "Installing frontend dependencies..."
        cd frontend && npm install && cd ..
    fi

    echo ""
    echo "✅ Dependencies installed!"
    echo ""
fi

# Check for Reddit API credentials
if ! grep -q "^REDDIT_CLIENT_ID=.*[^demo_client_id]" backend/.env 2>/dev/null; then
    echo "⚠️  Warning: Reddit API credentials not configured!"
    echo ""
    echo "To use real Reddit data, you need to:"
    echo "1. Go to https://www.reddit.com/prefs/apps"
    echo "2. Create a new app (select 'script' type)"
    echo "3. Copy your client ID and secret"
    echo "4. Update backend/.env with your credentials"
    echo ""
    echo "The app will start with demo credentials (limited functionality)"
    echo ""
fi

# Start backend server in background
echo "🔧 Starting backend server on port 3001..."
cd backend && npm run dev > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# Wait for backend to be ready
echo "⏳ Waiting for backend to be ready..."
sleep 3

# Check if backend started successfully
if ! kill -0 $BACKEND_PID 2>/dev/null; then
    echo "❌ Backend failed to start. Check backend.log for errors."
    exit 1
fi

# Start frontend server
echo "🎨 Starting frontend server on port 5173..."
cd frontend && npm run dev

# Cleanup on exit
trap "kill $BACKEND_PID 2>/dev/null" EXIT
