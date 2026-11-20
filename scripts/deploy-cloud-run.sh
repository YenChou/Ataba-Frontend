#!/bin/bash

# Cloud Run Deployment Script for Ataba Frontend
# This script builds and deploys the Next.js app to Google Cloud Run

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration (modify these values)
PROJECT_ID="${PROJECT_ID:-your-gcp-project-id}"
REGION="asia-east1"  # Taiwan region
SERVICE_NAME="ataba-frontend"
IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"

echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}Ataba Frontend - Cloud Run Deployment${NC}"
echo -e "${GREEN}=====================================${NC}"

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo -e "${RED}Error: gcloud CLI is not installed${NC}"
    echo "Please install it from: https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Prompt for Project ID if not set
if [ "$PROJECT_ID" = "your-gcp-project-id" ]; then
    echo -e "${YELLOW}Please enter your GCP Project ID:${NC}"
    read -r PROJECT_ID
    IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"
fi

RUNTIME_SA="ataba-web@${PROJECT_ID}.iam.gserviceaccount.com"

# Only deploy committed code, so every revision maps to a git commit.
# (Untracked files such as public/Product/ are still uploaded.)
cd "$(git rev-parse --show-toplevel)"
if ! git diff --quiet || ! git diff --cached --quiet; then
    echo -e "${RED}Error: uncommitted changes to tracked files. Commit or stash them first.${NC}"
    git status --short --untracked-files=no
    exit 1
fi
GIT_SHA="$(git rev-parse --short HEAD)"
IMAGE_TAG="${IMAGE_NAME}:${GIT_SHA}"

echo -e "${YELLOW}Configuration:${NC}"
echo "  Project ID: $PROJECT_ID"
echo "  Region: $REGION"
echo "  Service Name: $SERVICE_NAME"
echo "  Image: $IMAGE_TAG ($(git log -1 --format=%s))"
echo "  Runtime SA: $RUNTIME_SA"
echo ""

# Set the project
echo -e "${GREEN}[1/5] Setting GCP project...${NC}"
gcloud config set project "$PROJECT_ID"

# Enable required APIs
echo -e "${GREEN}[2/5] Enabling required APIs...${NC}"
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com

# Build the container image
echo -e "${GREEN}[3/5] Building container image...${NC}"
gcloud builds submit --tag "$IMAGE_TAG"

# Deploy to Cloud Run
echo -e "${GREEN}[4/5] Deploying to Cloud Run...${NC}"
gcloud run deploy "$SERVICE_NAME" \
  --image "$IMAGE_TAG" \
  --service-account "$RUNTIME_SA" \
  --labels "git-sha=${GIT_SHA}" \
  --platform managed \
  --region "$REGION" \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10

# Get the service URL
echo -e "${GREEN}[5/5] Getting service URL...${NC}"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --platform managed --region "$REGION" --format 'value(status.url)')

echo ""
echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}Deployment Successful!${NC}"
echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}Your application is now available at:${NC}"
echo -e "${YELLOW}$SERVICE_URL${NC}"
echo ""
