#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const os = require('os');

// ANSI color codes for better output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function showHelp() {
  console.log(`
${colors.bold}Visual Builder CLI${colors.reset}

${colors.cyan}Usage:${colors.reset}
  visual-builder set <config-file-path>   Set the location of your configs.json file
  visual-builder csr use <config-name>    Switch to a specific config
  visual-builder csr list                 List all available configs
  visual-builder csr current              Show current active config
  visual-builder --help                   Show this help message

${colors.cyan}Examples:${colors.reset}
  visual-builder set "data/configs.json"
  visual-builder set "/absolute/path/to/configs.json"
  visual-builder csr use "manual testing"
  visual-builder csr list
  visual-builder csr current

${colors.yellow}Note:${colors.reset} You must set the config file location before using other commands.
`);
}

function getSettingsPath() {
  const homeDir = os.homedir();
  const settingsDir = path.join(homeDir, '.visual-builder-cli');

  // Create directory if it doesn't exist
  if (!fs.existsSync(settingsDir)) {
    fs.mkdirSync(settingsDir, { recursive: true });
  }

  return path.join(settingsDir, 'settings.json');
}

function loadSettings() {
  try {
    const settingsPath = getSettingsPath();
    if (!fs.existsSync(settingsPath)) {
      return {};
    }
    const settingsContent = fs.readFileSync(settingsPath, 'utf8');
    return JSON.parse(settingsContent);
  } catch (error) {
    console.error(`${colors.red}Error loading settings:${colors.reset}`, error.message);
    return {};
  }
}

function saveSettings(settings) {
  try {
    const settingsPath = getSettingsPath();
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error(`${colors.red}Error saving settings:${colors.reset}`, error.message);
    return false;
  }
}

function getConfigFilePath() {
  const settings = loadSettings();
  return settings.configFilePath || null;
}

function setConfigFilePath(configPath) {
  // Convert to absolute path if relative
  const absolutePath = path.isAbsolute(configPath) ? configPath : path.resolve(process.cwd(), configPath);

  // Check if file exists
  if (!fs.existsSync(absolutePath)) {
    console.error(`${colors.red}Error:${colors.reset} Config file not found at: ${absolutePath}`);
    process.exit(1);
  }

  // Try to parse the JSON to validate it
  try {
    const configContent = fs.readFileSync(absolutePath, 'utf8');
    const parsedConfig = JSON.parse(configContent);

    if (!parsedConfig.configs || typeof parsedConfig.configs !== 'object') {
      console.error(`${colors.red}Error:${colors.reset} Invalid config file format. Expected a JSON file with a "configs" object.`);
      process.exit(1);
    }
  } catch (error) {
    console.error(`${colors.red}Error:${colors.reset} Invalid JSON in config file: ${error.message}`);
    process.exit(1);
  }

  const settings = loadSettings();
  settings.configFilePath = absolutePath;

  if (saveSettings(settings)) {
    console.log(`${colors.green}✓${colors.reset} Config file location set to: ${colors.bold}${absolutePath}${colors.reset}`);
    const configContent = fs.readFileSync(absolutePath, 'utf8');
    const parsedConfig = JSON.parse(configContent);
    const configCount = Object.keys(parsedConfig.configs).length;
    console.log(`${colors.blue}→${colors.reset} Found ${configCount} configuration(s)`);
  } else {
    process.exit(1);
  }
}

function requireConfigPath() {
  const configPath = getConfigFilePath();
  if (!configPath) {
    console.error(`${colors.red}Error:${colors.reset} No config file location set.`);
    console.log(`${colors.cyan}First, set your config file location:${colors.reset}`);
    console.log(`  visual-builder set "path/to/your/configs.json"`);
    console.log(`\nRun ${colors.cyan}visual-builder --help${colors.reset} for more information.`);
    process.exit(1);
  }

  if (!fs.existsSync(configPath)) {
    console.error(`${colors.red}Error:${colors.reset} Config file not found at: ${configPath}`);
    console.log(`${colors.cyan}Please update the config file location:${colors.reset}`);
    console.log(`  visual-builder set "path/to/your/configs.json"`);
    process.exit(1);
  }

  return configPath;
}

function loadConfigs() {
  try {
    const configsPath = requireConfigPath();
    const configsContent = fs.readFileSync(configsPath, 'utf8');
    return JSON.parse(configsContent);
  } catch (error) {
    console.error(`${colors.red}Error loading configs:${colors.reset}`, error.message);
    process.exit(1);
  }
}

function getCurrentConfig() {
  try {
    const configPath = path.join(process.cwd(), 'test-resources', 'csr', 'src', 'config.ts');
    const configContent = fs.readFileSync(configPath, 'utf8');

    // Extract the export default object
    const match = configContent.match(/export default\s*(\{[\s\S]*?\});?$/m);
    if (!match) {
      return null;
    }

    // Parse the object content
    const objectContent = match[1];

    // Try to find which config this matches
    const configs = loadConfigs();
    const currentValues = {};

    // Extract values from the current config
    const lines = objectContent.split('\n');
    for (const line of lines) {
      const keyMatch = line.match(/"([A-Z_]+)":\s*"([^"]+)"/);
      if (keyMatch) {
        currentValues[keyMatch[1]] = keyMatch[2];
      }
    }

    // Find matching config
    for (const [name, config] of Object.entries(configs.configs)) {
      let matches = true;
      for (const [key, value] of Object.entries(config)) {
        if (currentValues[key] !== value) {
          matches = false;
          break;
        }
      }
      if (matches) {
        return name;
      }
    }

    return 'unknown';
  } catch (error) {
    console.error(`${colors.red}Error reading current config:${colors.reset}`, error.message);
    return null;
  }
}

function generateConfigFile(configName) {
  const configs = loadConfigs();
  const selectedConfig = configs.configs[configName.toLowerCase()];

  if (!selectedConfig) {
    console.error(`${colors.red}Error:${colors.reset} Config "${configName}" not found.`);
    console.log(`\n${colors.cyan}Available configs:${colors.reset}`);
    Object.keys(configs.configs).forEach(name => {
      console.log(`  - ${name}`);
    });
    process.exit(1);
  }

  // Generate the config.ts content
  const configContent = `
// Auto-generated config.ts file
export default ${JSON.stringify(selectedConfig, null, 2)};
`;

  // Write the config.ts file
  const configFilePath = path.join(process.cwd(), 'test-resources', 'csr', 'src', 'config.ts');

  try {
    fs.writeFileSync(configFilePath, configContent, 'utf8');
    console.log(`${colors.green}✓${colors.reset} Successfully switched to config: ${colors.bold}${configName}${colors.reset}`);
    console.log(`${colors.blue}→${colors.reset} Stack: ${selectedConfig.STACK_NAME}`);
    console.log(`${colors.blue}→${colors.reset} Environment: ${selectedConfig.ENVIRONMENT}`);
    console.log(`${colors.blue}→${colors.reset} API Host: ${selectedConfig.API_HOST}`);
  } catch (error) {
    console.error(`${colors.red}Error writing config file:${colors.reset}`, error.message);
    process.exit(1);
  }
}

function listConfigs() {
  const configs = loadConfigs();
  const currentConfig = getCurrentConfig();

  console.log(`\n${colors.bold}Available Configurations:${colors.reset}\n`);

  Object.entries(configs.configs).forEach(([name, config]) => {
    const isCurrent = currentConfig === name;
    const marker = isCurrent ? `${colors.green}●${colors.reset}` : `${colors.yellow}○${colors.reset}`;
    const nameColor = isCurrent ? colors.green + colors.bold : colors.cyan;

    console.log(`${marker} ${nameColor}${name}${colors.reset}`);
    console.log(`    Stack: ${config.STACK_NAME}`);
    console.log(`    Environment: ${config.ENVIRONMENT}`);
    console.log(`    API Host: ${config.API_HOST}`);
    console.log('');
  });

  if (currentConfig) {
    console.log(`${colors.blue}Current active config:${colors.reset} ${colors.green + colors.bold}${currentConfig}${colors.reset}`);
  }
}

function showCurrentConfig() {
  const currentConfig = getCurrentConfig();

  if (currentConfig === null) {
    console.error(`${colors.red}Error:${colors.reset} Could not determine current config.`);
    process.exit(1);
  }

  if (currentConfig === 'unknown') {
    console.log(`${colors.yellow}Current config does not match any known configuration.${colors.reset}`);
    return;
  }

  const configs = loadConfigs();
  const config = configs.configs[currentConfig];

  console.log(`\n${colors.bold}Current Configuration:${colors.reset} ${colors.green + colors.bold}${currentConfig}${colors.reset}\n`);

  Object.entries(config).forEach(([key, value]) => {
    console.log(`${colors.cyan}${key}:${colors.reset} ${value}`);
  });
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
  showHelp();
  process.exit(0);
}

// Handle 'set' command
if (args[0] === 'set') {
  if (args.length < 2) {
    console.error(`${colors.red}Error:${colors.reset} Config file path is required.`);
    console.log(`${colors.cyan}Usage:${colors.reset} visual-builder set <config-file-path>`);
    process.exit(1);
  }
  setConfigFilePath(args[1]);
  process.exit(0);
}

if (args[0] !== 'csr') {
  console.error(`${colors.red}Error:${colors.reset} Unknown command "${args[0]}". Use "set" to configure or "csr" for CSR-related commands.`);
  console.log(`Run ${colors.cyan}visual-builder --help${colors.reset} for usage information.`);
  process.exit(1);
}

const command = args[1];

switch (command) {
  case 'use':
    if (args.length < 3) {
      console.error(`${colors.red}Error:${colors.reset} Config name is required.`);
      console.log(`${colors.cyan}Usage:${colors.reset} visual-builder csr use <config-name>`);
      process.exit(1);
    }
    generateConfigFile(args[2]);
    break;

  case 'list':
    listConfigs();
    break;

  case 'current':
    showCurrentConfig();
    break;

  default:
    console.error(`${colors.red}Error:${colors.reset} Unknown command "csr ${command}".`);
    console.log(`Run ${colors.cyan}visual-builder --help${colors.reset} for usage information.`);
    process.exit(1);
}
