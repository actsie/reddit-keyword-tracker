#!/bin/bash

echo "🚀 Starting Reddit Keyword Tracker (Next.js)..."
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Check for environment variables
if [ ! -f ".env.local" ]; then
    echo "⚠️  .env.local file not found!"
    echo "Creating a template .env.local file..."
    cat > .env.local << 'EOF'
# Reddit API Credentials
# Get these from https://www.reddit.com/prefs/apps
REDDIT_CLIENT_ID=your_client_id_here
REDDIT_CLIENT_SECRET=your_client_secret_here
REDDIT_USER_AGENT=RedditKeywordTracker:v1.0.0 (by /u/yourusername)

# Optional: Rate limit configuration
RATE_LIMIT_REQUESTS_PER_MINUTE=30
EOF
    echo "✅ Created .env.local - please configure with your Reddit API credentials"
    echo ""
fi

# Build the application
echo "🔨 Building application..."
npm run build

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Build successful!"
    echo ""
    echo "🌐 Starting development server..."
    npm run dev
else
    echo ""
    echo "❌ Build failed. Please check the errors above."
    exit 1
fi
