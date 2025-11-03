#!/bin/bash

# 🚀 Quick Push Script to GitHub
# Usage: ./push.sh

echo "╔════════════════════════════════════════════════════════╗"
echo "║  🚀 Push to GitHub: fangda123/Challenge              ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Check if we're in the right directory
if [ ! -d ".git" ]; then
    echo "❌ Error: Not in a git repository!"
    echo "   Run this script from /Users/js/Desktop/interview"
    exit 1
fi

# Check if we have commits
if ! git rev-parse HEAD >/dev/null 2>&1; then
    echo "❌ Error: No commits found!"
    echo "   Run: git add . && git commit -m 'Initial commit'"
    exit 1
fi

echo "📋 Current Status:"
echo "   Repository: $(git remote get-url origin 2>/dev/null || echo 'No remote set')"
echo "   Branch: $(git branch --show-current)"
echo "   Commits: $(git rev-list --count HEAD)"
echo "   Files: $(git ls-files | wc -l | xargs)"
echo ""

# Check if already pushed
if git ls-remote origin main >/dev/null 2>&1; then
    echo "✅ Repository already pushed to GitHub!"
    echo "   Visit: https://github.com/fangda123/Challenge"
    echo ""
    read -p "Do you want to push new changes? (y/N): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Cancelled."
        exit 0
    fi
fi

echo "🔐 Authentication Required"
echo ""
echo "Option 1: Personal Access Token (Recommended)"
echo "  1. Go to: https://github.com/settings/tokens/new"
echo "  2. Create token with 'repo' scope"
echo "  3. Copy the token"
echo ""
echo "Option 2: SSH Key"
echo "  1. Already setup? Just push!"
echo "  2. Not setup? See: https://docs.github.com/en/authentication/connecting-to-github-with-ssh"
echo ""

read -p "Ready to push? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Cancelled."
    echo ""
    echo "💡 When ready, run:"
    echo "   ./push.sh"
    exit 0
fi

echo ""
echo "🚀 Pushing to GitHub..."
echo ""

# Try to push
if git push -u origin main; then
    echo ""
    echo "╔════════════════════════════════════════════════════════╗"
    echo "║  ✅ Successfully Pushed to GitHub!                    ║"
    echo "╚════════════════════════════════════════════════════════╝"
    echo ""
    echo "🎉 Your project is now live at:"
    echo "   https://github.com/fangda123/Challenge"
    echo ""
    echo "📊 Next steps:"
    echo "   1. Visit your repository"
    echo "   2. Add a nice README badge"
    echo "   3. Share with interviewers!"
    echo ""
else
    echo ""
    echo "❌ Push failed!"
    echo ""
    echo "Common solutions:"
    echo ""
    echo "1. If authentication failed:"
    echo "   - Make sure you're using a Personal Access Token (not password)"
    echo "   - Create one at: https://github.com/settings/tokens/new"
    echo "   - Use token as password when prompted"
    echo ""
    echo "2. If using SSH:"
    echo "   - Test: ssh -T git@github.com"
    echo "   - Setup: https://docs.github.com/en/authentication/connecting-to-github-with-ssh"
    echo ""
    echo "3. Try again:"
    echo "   ./push.sh"
    echo ""
    exit 1
fi

