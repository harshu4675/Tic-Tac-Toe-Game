const { withEntitlementsPlist } = require('@expo/config-plugins');

function withScrollBlockIOS(config) {
  return withEntitlementsPlist(config, (modConfig) => {
    modConfig.modResults['com.apple.developer.family-controls'] = true;
    modConfig.modResults['com.apple.security.application-groups'] = [
      'group.com.scrollblock.ai.shared'
    ];
    return modConfig;
  });
}

module.exports = withScrollBlockIOS;
