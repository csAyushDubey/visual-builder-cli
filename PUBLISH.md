# Publishing to NPM

## Prerequisites

1. Create an npm account at https://www.npmjs.com/
2. Login to npm in your terminal:
   ```bash
   npm login
   ```

## Steps to Publish

### 1. Test the package locally (optional)
```bash
# Create a test package
npm pack

# This creates a .tgz file you can inspect
```

### 2. Publish to npm
```bash
# For first time publishing
npm publish --access public

# For scoped packages (@contentstack/visual-builder-cli)
npm publish --access public
```

### 3. Test the published package
```bash
# Install globally to test
npm install -g @contentstack/visual-builder-cli

# Test the commands
visual-builder --help
```

## Updating the Package

### 1. Update version in package.json
```bash
# Patch version (1.0.0 -> 1.0.1)
npm version patch

# Minor version (1.0.0 -> 1.1.0)  
npm version minor

# Major version (1.0.0 -> 2.0.0)
npm version major
```

### 2. Publish the update
```bash
npm publish
```

## Alternative: Publishing to Private Registry

If you want to publish to Contentstack's private npm registry:

```bash
# Set registry
npm config set registry https://your-private-registry.com

# Publish
npm publish

# Reset to public registry
npm config set registry https://registry.npmjs.org
```

## Package Information

- **Package name**: `@contentstack/visual-builder-cli`
- **Current version**: `1.0.0`
- **License**: MIT
- **Main executable**: `visual-builder`

## After Publishing

Once published, anyone can install and use it:

```bash
# Global installation
npm install -g @contentstack/visual-builder-cli

# Usage from any directory
visual-builder csr list
visual-builder csr use "config-name"
```

## Verification

After publishing, verify your package:
1. Visit https://www.npmjs.com/package/@contentstack/visual-builder-cli
2. Check that all files are included correctly
3. Test installation on a different machine
