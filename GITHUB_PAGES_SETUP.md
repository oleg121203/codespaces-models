# GitHub Pages Setup Instructions

## How to Enable GitHub Pages for Documentation Deployment

The documentation deployment to GitHub Pages is currently disabled in the workflow. To enable it:

### Step 1: Enable GitHub Pages in Repository Settings

1. Go to your repository on GitHub
2. Click on **Settings** tab
3. Scroll down to **Pages** section in the left sidebar
4. Under **Source**, select **GitHub Actions**
5. Click **Save**

### Step 2: Enable the Workflow

1. Open `.github/workflows/deploy-production.yml`
2. Find the `deploy-to-github-pages` job
3. Change the line:
   ```yaml
   if: false  # Temporarily disabled - enable GitHub Pages in repository settings first
   ```
   to:
   ```yaml
   if: github.ref == 'refs/heads/main'
   ```

### Step 3: Test the Deployment

1. Push changes to the `main` branch
2. Check the Actions tab to see if the workflow runs successfully
3. Once deployed, your documentation will be available at:
   `https://oleg121203.github.io/codespaces-models/`

## Troubleshooting

### Common Issues:

1. **"Pages not enabled" error**: Make sure you've completed Step 1 above

2. **Permission errors**: The workflow already includes the necessary permissions:
   ```yaml
   permissions:
     contents: read
     pages: write
     id-token: write
   ```

3. **Build errors**: Check that the documentation builds correctly locally:
   ```bash
   cd models-mcp-server/docs
   npm install
   npm run build
   ```

### Manual Pages Setup (Alternative)

If you prefer to deploy from a branch instead of GitHub Actions:

1. In Repository Settings > Pages
2. Select **Deploy from a branch**
3. Choose `main` branch and `/docs` folder
4. Your static files should be in the `/docs` folder at the repository root

## Documentation Structure

The current documentation structure:
```
models-mcp-server/docs/
├── index.html          # Main documentation page
├── package.json        # Build configuration
├── api/               # API documentation
└── deployment/        # Deployment guides
```

The build process copies all files to a `dist/` folder which is then deployed to GitHub Pages.
