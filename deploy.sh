#!/bin/bash

# SLA Dashboard Deployment Script
# This script helps deploy the SLA Dashboard to various environments

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DASHBOARD_NAME="SLA Tracking Dashboard"
VERSION="1.0.0"
BUILD_DIR="dist"
BACKUP_DIR="backup"

# Functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

show_help() {
    echo "SLA Dashboard Deployment Script"
    echo ""
    echo "Usage: $0 [OPTION]"
    echo ""
    echo "Options:"
    echo "  -h, --help          Show this help message"
    echo "  -v, --version       Show version information"
    echo "  -b, --build         Build the dashboard for production"
    echo "  -s, --serve         Start a local development server"
    echo "  -d, --docker        Build and run Docker container"
    echo "  -c, --check         Check system requirements"
    echo "  -t, --test          Run basic functionality tests"
    echo "  --backup            Create a backup of current deployment"
    echo "  --restore           Restore from backup"
    echo ""
    echo "Examples:"
    echo "  $0 --build          # Build for production"
    echo "  $0 --serve          # Start development server"
    echo "  $0 --docker         # Deploy with Docker"
}

check_requirements() {
    log_info "Checking system requirements..."
    
    # Check if we're in the right directory
    if [ ! -f "index.html" ]; then
        log_error "index.html not found. Please run this script from the sla-dashboard directory."
        exit 1
    fi
    
    # Check for required files
    required_files=("index.html" "assets/styles.css" "src/dashboard.js" "src/sla-calculator.js" "src/chart-utils.js")
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            log_error "Required file missing: $file"
            exit 1
        fi
    done
    
    log_success "All required files found"
    
    # Check for optional tools
    if command -v python3 &> /dev/null; then
        log_success "Python 3 found - can use built-in HTTP server"
    elif command -v python &> /dev/null; then
        log_success "Python found - can use built-in HTTP server"
    else
        log_warning "Python not found - local server option unavailable"
    fi
    
    if command -v node &> /dev/null; then
        log_success "Node.js found"
    else
        log_warning "Node.js not found - some features may be unavailable"
    fi
    
    if command -v docker &> /dev/null; then
        log_success "Docker found"
    else
        log_warning "Docker not found - containerized deployment unavailable"
    fi
}

build_dashboard() {
    log_info "Building dashboard for production..."
    
    # Create build directory
    mkdir -p "$BUILD_DIR"
    
    # Copy files
    cp index.html "$BUILD_DIR/"
    cp -r assets "$BUILD_DIR/"
    cp -r src "$BUILD_DIR/"
    cp -r config "$BUILD_DIR/"
    cp README.md "$BUILD_DIR/"
    
    # Create production configuration
    log_info "Creating production configuration..."
    
    # Minify CSS (basic minification)
    if command -v sed &> /dev/null; then
        sed 's/\/\*.*\*\///g' assets/styles.css | tr -d '\n' | sed 's/  */ /g' > "$BUILD_DIR/assets/styles.min.css"
        log_success "CSS minified"
    fi
    
    # Create deployment info
    cat > "$BUILD_DIR/deployment-info.json" << EOF
{
  "name": "$DASHBOARD_NAME",
  "version": "$VERSION",
  "buildDate": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "buildBy": "$(whoami)",
  "environment": "production"
}
EOF
    
    log_success "Dashboard built successfully in $BUILD_DIR/"
}

serve_dashboard() {
    log_info "Starting local development server..."
    
    PORT=${PORT:-8000}
    
    if command -v python3 &> /dev/null; then
        log_info "Starting Python 3 HTTP server on port $PORT"
        log_info "Dashboard available at: http://localhost:$PORT"
        python3 -m http.server $PORT
    elif command -v python &> /dev/null; then
        log_info "Starting Python HTTP server on port $PORT"
        log_info "Dashboard available at: http://localhost:$PORT"
        python -m SimpleHTTPServer $PORT
    else
        log_error "Python not found. Cannot start local server."
        log_info "Alternative: Open index.html directly in your browser"
        exit 1
    fi
}

docker_deploy() {
    log_info "Building Docker container..."
    
    # Create Dockerfile if it doesn't exist
    if [ ! -f "Dockerfile" ]; then
        log_info "Creating Dockerfile..."
        cat > Dockerfile << 'EOF'
FROM nginx:alpine

# Copy dashboard files
COPY . /usr/share/nginx/html

# Copy custom nginx config if needed
# COPY nginx.conf /etc/nginx/nginx.conf

# Expose port 80
EXPOSE 80

# Add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
EOF
        log_success "Dockerfile created"
    fi
    
    # Build Docker image
    IMAGE_NAME="sla-dashboard:$VERSION"
    log_info "Building Docker image: $IMAGE_NAME"
    docker build -t "$IMAGE_NAME" .
    
    # Run container
    CONTAINER_NAME="sla-dashboard-container"
    PORT=${PORT:-8080}
    
    # Stop existing container if running
    if docker ps -q -f name="$CONTAINER_NAME" | grep -q .; then
        log_info "Stopping existing container..."
        docker stop "$CONTAINER_NAME"
        docker rm "$CONTAINER_NAME"
    fi
    
    log_info "Starting Docker container on port $PORT"
    docker run -d --name "$CONTAINER_NAME" -p "$PORT:80" "$IMAGE_NAME"
    
    log_success "Docker container started successfully"
    log_info "Dashboard available at: http://localhost:$PORT"
}

run_tests() {
    log_info "Running basic functionality tests..."
    
    # Test 1: Check if all files exist
    log_info "Test 1: Checking file structure..."
    check_requirements
    
    # Test 2: Validate JSON configuration
    log_info "Test 2: Validating JSON configuration..."
    if command -v python3 &> /dev/null; then
        python3 -c "import json; json.load(open('config/sla-config.json'))" 2>/dev/null
        if [ $? -eq 0 ]; then
            log_success "JSON configuration is valid"
        else
            log_error "JSON configuration is invalid"
            exit 1
        fi
    else
        log_warning "Python not available - skipping JSON validation"
    fi
    
    # Test 3: Check HTML syntax (basic)
    log_info "Test 3: Basic HTML syntax check..."
    if grep -q "<!DOCTYPE html>" index.html && grep -q "</html>" index.html; then
        log_success "HTML structure looks good"
    else
        log_error "HTML structure issues detected"
        exit 1
    fi
    
    # Test 4: Check JavaScript syntax (basic)
    log_info "Test 4: Basic JavaScript syntax check..."
    if command -v node &> /dev/null; then
        for js_file in src/*.js; do
            node -c "$js_file" 2>/dev/null
            if [ $? -eq 0 ]; then
                log_success "JavaScript syntax OK: $js_file"
            else
                log_error "JavaScript syntax error in: $js_file"
                exit 1
            fi
        done
    else
        log_warning "Node.js not available - skipping JavaScript syntax check"
    fi
    
    log_success "All tests passed!"
}

create_backup() {
    log_info "Creating backup..."
    
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    BACKUP_FILE="$BACKUP_DIR/sla-dashboard-backup-$TIMESTAMP.tar.gz"
    
    mkdir -p "$BACKUP_DIR"
    
    tar -czf "$BACKUP_FILE" --exclude="$BACKUP_DIR" --exclude="$BUILD_DIR" .
    
    log_success "Backup created: $BACKUP_FILE"
}

restore_backup() {
    log_info "Available backups:"
    ls -la "$BACKUP_DIR"/*.tar.gz 2>/dev/null || {
        log_error "No backups found in $BACKUP_DIR"
        exit 1
    }
    
    echo ""
    read -p "Enter backup filename to restore: " backup_file
    
    if [ -f "$BACKUP_DIR/$backup_file" ]; then
        log_warning "This will overwrite current files. Continue? (y/N)"
        read -r response
        if [[ "$response" =~ ^[Yy]$ ]]; then
            tar -xzf "$BACKUP_DIR/$backup_file"
            log_success "Backup restored successfully"
        else
            log_info "Restore cancelled"
        fi
    else
        log_error "Backup file not found: $BACKUP_DIR/$backup_file"
        exit 1
    fi
}

# Main script logic
case "${1:-}" in
    -h|--help)
        show_help
        ;;
    -v|--version)
        echo "$DASHBOARD_NAME v$VERSION"
        ;;
    -b|--build)
        check_requirements
        build_dashboard
        ;;
    -s|--serve)
        check_requirements
        serve_dashboard
        ;;
    -d|--docker)
        check_requirements
        docker_deploy
        ;;
    -c|--check)
        check_requirements
        ;;
    -t|--test)
        run_tests
        ;;
    --backup)
        create_backup
        ;;
    --restore)
        restore_backup
        ;;
    "")
        log_info "SLA Dashboard Deployment Script"
        log_info "Use --help for usage information"
        ;;
    *)
        log_error "Unknown option: $1"
        log_info "Use --help for usage information"
        exit 1
        ;;
esac
