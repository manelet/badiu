const { AndroidConfig, withAndroidColors, withAndroidColorsNight, withAndroidStyles } = require("expo/config-plugins");

const { assignColorValue } = AndroidConfig.Colors;
const { assignStylesValue, getAppThemeGroup } = AndroidConfig.Styles;

/** System dialogs and text handles on Android use the green of badiu, not the default teal. */
module.exports = function withAndroidAccent(config, { light, dark }) {
  config = withAndroidColors(config, (result) => {
    result.modResults = assignColorValue(result.modResults, { name: "colorAccent", value: light });
    return result;
  });
  config = withAndroidColorsNight(config, (result) => {
    result.modResults = assignColorValue(result.modResults, { name: "colorAccent", value: dark });
    return result;
  });
  return withAndroidStyles(config, (result) => {
    result.modResults = assignStylesValue(result.modResults, {
      add: true,
      parent: getAppThemeGroup(),
      name: "colorAccent",
      value: "@color/colorAccent",
    });
    return result;
  });
};
