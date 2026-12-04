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

# Normally deploys happen automatically on push to main (.github/workflows/deploy.yml).
# This script runs the same cloudbuild.yaml by hand, e.g. if GitHub Actions is unavailable.
echo -e "${GREEN}[1/2] Building and deploying via Cloud Build...${NC}"
gcloud builds submit \
  --project "$PROJECT_ID" \
  --config cloudbuild.yaml \
  --substitutions "_GIT_SHA=${GIT_SHA}"

echo -e "${GREEN}[2/2] Getting service URL...${NC}"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --project "$PROJECT_ID" --region "$REGION" --format 'value(status.url)')

echo ""
echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}Deployment Successful!${NC}"
echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}Your application is now available at:${NC}"
echo -e "${YELLOW}$SERVICE_URL${NC}"
echo ""
