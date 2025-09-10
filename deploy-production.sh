#!/bin/bash

# SLA Dashboard Production Deployment Script
# This script helps deploy the dashboard to various production environments

set -e

echo "🚀 SLA Dashboard Production Deployment"
echo "======================================"

# Function to display usage
show_usage() {
    echo "Usage: $0 [OPTION]"
    echo ""
    echo "Options:"
    echo "  --s3 BUCKET_NAME          Deploy to AWS S3 static website"
    echo "  --server USER@HOST:PATH   Deploy to remote server via SCP"
    echo "  --docker                  Build and run Docker container"
    echo "  --github                  Prepare for GitHub Pages deployment"
    echo "  --local                   Start local development server"
    echo "  --help                    Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 --s3 my-team-sla-dashboard"
    echo "  $0 --server user@myserver.com:/var/www/html/sla-dashboard"
    echo "  $0 --docker"
    echo "  $0 --local"
}

# Function to deploy to S3
deploy_s3() {
    local bucket_name=$1
    
    echo "📦 Deploying to S3 bucket: $bucket_name"
    
    # Check if AWS CLI is installed
    if ! command -v aws &> /dev/null; then
        echo "❌ AWS CLI is not installed. Please install it first."
        echo "   Visit: https://aws.amazon.com/cli/"
        exit 1
    fi
    
    # Create bucket if it doesn't exist
    echo "🔧 Creating S3 bucket (if it doesn't exist)..."
    aws s3 mb s3://$bucket_name 2>/dev/null || echo "Bucket already exists or creation failed"
    
    # Sync files to S3
    echo "📤 Uploading files to S3..."
    aws s3 sync . s3://$bucket_name/ --exclude "*.sh" --exclude "*.md" --exclude ".git/*" --exclude "node_modules/*"
    
    # Enable static website hosting
    echo "🌐 Enabling static website hosting..."
    aws s3 website s3://$bucket_name --index-document index.html --error-document index.html
    
    # Get website URL
    region=$(aws configure get region)
    website_url="http://$bucket_name.s3-website-$region.amazonaws.com"
    
    echo "✅ Deployment complete!"
    echo "🔗 Website URL: $website_url"
    echo ""
    echo "📝 Next steps:"
    echo "   1. Test the dashboard at the URL above"
    echo "   2. Configure your team to use this URL"
    echo "   3. Set up regular CSV uploads from SIM"
}

# Function to deploy to remote server
deploy_server() {
    local server_path=$1
    
    echo "🖥️  Deploying to remote server: $server_path"
    
    # Check if scp is available
    if ! command -v scp &> /dev/null; then
        echo "❌ SCP is not available. Please install OpenSSH client."
        exit 1
    fi
    
    # Create temporary directory with only necessary files
    temp_dir=$(mktemp -d)
    echo "📦 Preparing files for deployment..."
    
    # Copy necessary files
    cp index.html "$temp_dir/"
    cp -r assets/ "$temp_dir/"
    cp -r src/ "$temp_dir/"
    
    # Upload files
    echo "📤 Uploading files to server..."
    scp -r "$temp_dir"/* "$server_path/"
    
    # Cleanup
    rm -rf "$temp_dir"
    
    echo "✅ Deployment complete!"
    echo "🔗 Access your dashboard at your server's URL"
    echo ""
    echo "📝 Next steps:"
    echo "   1. Configure your web server (Apache/Nginx)"
    echo "   2. Test the dashboard"
    echo "   3. Set up team access and training"
}

# Function to build and run Docker container
deploy_docker() {
    echo "🐳 Building and running Docker container..."
    
    # Check if Docker is installed
    if ! command -v docker &> /dev/null; then
        echo "❌ Docker is not installed. Please install Docker first."
        echo "   Visit: https://docs.docker.com/get-docker/"
        exit 1
    fi
    
    # Create Dockerfile if it doesn't exist
    if [ ! -f "Dockerfile" ]; then
        echo "📝 Creating Dockerfile..."
        cat > Dockerfile << 'EOF'
FROM nginx:alpine

# Copy dashboard files to nginx html directory
COPY index.html /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
COPY src/ /usr/share/nginx/html/src/

# Expose port 80
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
EOF
    fi
    
    # Build Docker image
    echo "🔨 Building Docker image..."
    docker build -t sla-dashboard .
    
    # Stop existing container if running
    docker stop sla-dashboard-container 2>/dev/null || true
    docker rm sla-dashboard-container 2>/dev/null || true
    
    # Run new container
    echo "🚀 Starting Docker container..."
    docker run -d -p 8080:80 --name sla-dashboard-container sla-dashboard
    
    echo "✅ Docker deployment complete!"
    echo "🔗 Dashboard URL: http://localhost:8080"
    echo ""
    echo "📝 Docker commands:"
    echo "   Stop:    docker stop sla-dashboard-container"
    echo "   Start:   docker start sla-dashboard-container"
    echo "   Logs:    docker logs sla-dashboard-container"
}

# Function to prepare for GitHub Pages
deploy_github() {
    echo "📚 Preparing for GitHub Pages deployment..."
    
    # Check if git is installed
    if ! command -v git &> /dev/null; then
        echo "❌ Git is not installed. Please install Git first."
        exit 1
    fi
    
    # Initialize git repo if not already
    if [ ! -d ".git" ]; then
        echo "🔧 Initializing Git repository..."
        git init
        git add .
        git commit -m "Initial commit: SLA Dashboard"
    fi
    
    echo "✅ Repository prepared for GitHub Pages!"
    echo ""
    echo "📝 Next steps:"
    echo "   1. Create a repository on GitHub"
    echo "   2. Add remote: git remote add origin https://github.com/username/repo.git"
    echo "   3. Push code: git push -u origin main"
    echo "   4. Enable GitHub Pages in repository settings"
    echo "   5. Your dashboard will be available at: https://username.github.io/repo"
}

# Function to start local development server
deploy_local() {
    echo "💻 Starting local development server..."
    
    # Try different methods to start a local server
    if command -v python3 &> /dev/null; then
        echo "🐍 Using Python 3 HTTP server..."
        echo "🔗 Dashboard URL: http://localhost:8000"
        echo "Press Ctrl+C to stop the server"
        python3 -m http.server 8000
    elif command -v python &> /dev/null; then
        echo "🐍 Using Python HTTP server..."
        echo "🔗 Dashboard URL: http://localhost:8000"
        echo "Press Ctrl+C to stop the server"
        python -m SimpleHTTPServer 8000
    elif command -v npx &> /dev/null; then
        echo "📦 Using Node.js http-server..."
        echo "🔗 Dashboard URL: http://localhost:8080"
        echo "Press Ctrl+C to stop the server"
        npx http-server -p 8080
    else
        echo "❌ No suitable HTTP server found."
        echo "Please install Python 3 or Node.js to run a local server."
        echo "Alternatively, open index.html directly in your browser."
        exit 1
    fi
}

# Main script logic
case "$1" in
    --s3)
        if [ -z "$2" ]; then
            echo "❌ Error: S3 bucket name is required"
            echo "Usage: $0 --s3 BUCKET_NAME"
            exit 1
        fi
        deploy_s3 "$2"
        ;;
    --server)
        if [ -z "$2" ]; then
            echo "❌ Error: Server path is required"
            echo "Usage: $0 --server USER@HOST:PATH"
            exit 1
        fi
        deploy_server "$2"
        ;;
    --docker)
        deploy_docker
        ;;
    --github)
        deploy_github
        ;;
    --local)
        deploy_local
        ;;
    --help)
        show_usage
        ;;
    *)
        echo "❌ Error: Invalid option or no option provided"
        echo ""
        show_usage
        exit 1
        ;;
esac
